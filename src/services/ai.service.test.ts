import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import api from './api'
import { aiService, type AiRefineStreamEvent } from './ai.service'
import { useAuthStore } from '@/stores/authStore'

vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api')
  return {
    ...actual,
    default: {
      post: vi.fn(),
    },
  }
})

function makeSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })
}

describe('aiService', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: 'tok-initial', refreshToken: 'ref-1' })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('parses chunked SSE events including custom event names and multiline data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        makeSseStream([
          'event: delta\ndata: Xin ',
          'chao\n\ndata: line1\ndata: line2\n\n',
        ]),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
      )
    )
    globalThis.fetch = fetchMock

    const events: AiRefineStreamEvent[] = []
    await aiService.streamQuestionRefinement(42, { prompt: 'Rút gọn' }, {
      onEvent: (event) => events.push(event),
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/questions/42/ai-refine/stream')
    expect(events).toEqual([
      { event: 'delta', data: 'Xin chao' },
      { event: 'message', data: 'line1\nline2' },
    ])
  })

  it('refreshes token once and retries SSE stream on 401', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { code: '1000', message: 'ok', data: { access_token: 'tok-new' } },
    })

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(makeSseStream(['data: done\n\n']), { status: 200 })
      )
    globalThis.fetch = fetchMock

    const events: AiRefineStreamEvent[] = []
    await aiService.streamQuestionRefinement(99, { prompt: 'Kiểm tra' }, {
      onEvent: (event) => events.push(event),
    })

    expect(api.post).toHaveBeenCalledWith('/auth/refresh', { refresh_token: 'ref-1' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(events).toEqual([{ event: 'message', data: 'done' }])
  })

  it('throws on non-OK HTTP status', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 500 }))
    await expect(
      aiService.streamQuestionRefinement(10, { prompt: 'Kiểm tra' }, { onEvent: vi.fn() })
    ).rejects.toThrow('status 500')
  })
})
