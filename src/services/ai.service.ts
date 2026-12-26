import api, { requestData, resolveApiBaseUrl, type GlobalResponse } from './api'
import { useAuthStore } from '@/stores/authStore'
import { getDeviceId } from '@/utils/device'
import type {
  AiRefineRequest,
  AiRefineResponse,
  AiApplyRequest,
  AiApplyResponse,
} from '@/types/utility.types'

export interface AiRefineStreamEvent {
  event: string
  data: string
}

export interface StreamRefinementOptions {
  signal?: AbortSignal
  onEvent: (event: AiRefineStreamEvent) => void
}

function parseSseBlock(block: string): AiRefineStreamEvent | null {
  const lines = block.split(/\r?\n/)
  let event = 'message'
  const dataLines: string[] = []
  for (const line of lines) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) {
      event = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      const value = line.slice(5)
      dataLines.push(value.startsWith(' ') ? value.slice(1) : value)
    }
  }
  if (dataLines.length === 0) return null
  return { event, data: dataLines.join('\n') }
}

async function openRefineStream(
  questionId: number,
  payload: AiRefineRequest,
  token: string | null,
  signal?: AbortSignal
): Promise<Response> {
  const baseUrl = resolveApiBaseUrl(import.meta.env.VITE_API_URL)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
    'X-Device-Id': getDeviceId(),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return fetch(`${baseUrl}/questions/${questionId}/ai-refine/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    credentials: 'include',
    signal,
  })
}

export const aiService = {
  async refineQuestion(
    questionId: number,
    payload: AiRefineRequest
  ): Promise<AiRefineResponse> {
    return requestData<AiRefineResponse>(
      api.post<GlobalResponse<AiRefineResponse>>(`/questions/${questionId}/ai-refine`, payload)
    )
  },

  async applyAiRefinement(
    questionId: number,
    payload: AiApplyRequest
  ): Promise<AiApplyResponse> {
    return requestData<AiApplyResponse>(
      api.post<GlobalResponse<AiApplyResponse>>(`/questions/${questionId}/ai-apply`, payload)
    )
  },

  async streamQuestionRefinement(
    questionId: number,
    payload: AiRefineRequest,
    options: StreamRefinementOptions
  ): Promise<void> {
    let response = await openRefineStream(
      questionId,
      payload,
      useAuthStore.getState().token,
      options.signal
    )

    // fetch() bypasses Axios interceptors; retry once after refreshing token on 401.
    if (response.status === 401) {
      const refreshToken = useAuthStore.getState().refreshToken
      if (refreshToken) {
        const refreshed = await requestData<{ access_token: string }>(
          api.post<GlobalResponse<{ access_token: string }>>('/auth/refresh', {
            refresh_token: refreshToken,
          })
        )
        useAuthStore.getState().setToken(refreshed.access_token)
        response = await openRefineStream(
          questionId,
          payload,
          refreshed.access_token,
          options.signal
        )
      }
    }

    if (!response.ok) {
      throw new Error(`AI refine stream failed with status ${response.status}`)
    }
    if (!response.body) {
      throw new Error('AI refine stream response has no readable body')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      let reading = true
      while (reading) {
        const { value, done } = await reader.read()
        if (done) {
          reading = false
          break
        }
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.split(/\r?\n\r?\n/)
        buffer = blocks.pop() ?? ''
        for (const block of blocks) {
          const parsed = parseSseBlock(block)
          if (parsed) options.onEvent(parsed)
        }
      }
      buffer += decoder.decode()
      if (buffer.trim()) {
        const parsed = parseSseBlock(buffer)
        if (parsed) options.onEvent(parsed)
      }
    } finally {
      reader.releaseLock()
    }
  },
}
