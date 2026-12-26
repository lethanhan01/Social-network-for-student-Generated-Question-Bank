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

async function readRefineSseStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: AiRefineStreamEvent) => void
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    let chunk = await reader.read()
    while (!chunk.done) {
      buffer += decoder.decode(chunk.value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() ?? ''
      for (const block of blocks) {
        const parsed = parseSseBlock(block)
        if (parsed) onEvent(parsed)
      }
      chunk = await reader.read()
    }
    buffer += decoder.decode()
    if (buffer.trim()) {
      const parsed = parseSseBlock(buffer)
      if (parsed) onEvent(parsed)
    }
  } finally {
    reader.releaseLock()
  }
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

    await readRefineSseStream(response.body, options.onEvent)
  },
}
