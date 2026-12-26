import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { aiService, type AiRefineStreamEvent } from '@/services/ai.service'
import { queryKeys } from '@/lib/query-keys'
import type { AiApplyRequest, AiRefineRequest } from '@/types/utility.types'

export function useAiRefineQuestionMutation() {
  return useMutation({
    mutationFn: ({ questionId, payload }: { questionId: number; payload: AiRefineRequest }) =>
      aiService.refineQuestion(questionId, payload),
  })
}

export function useAiApplyRefinementMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ questionId, payload }: { questionId: number; payload: AiApplyRequest }) =>
      aiService.applyAiRefinement(questionId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.questions.detail(variables.questionId),
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all })
    },
  })
}

export function useAiRefineStream() {
  const [streaming, setStreaming] = useState(false)
  const [chunks, setChunks] = useState<AiRefineStreamEvent[]>([])
  const [error, setError] = useState<Error | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const abort = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
  }, [])

  useEffect(() => () => abortRef.current?.abort(), [])

  const start = useCallback(
    async (questionId: number, payload: AiRefineRequest) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setStreaming(true)
      setChunks([])
      setError(null)
      try {
        await aiService.streamQuestionRefinement(questionId, payload, {
          signal: controller.signal,
          onEvent: (event) => {
            setChunks((prev) => [...prev, event])
          },
        })
      } catch (err) {
        if (!controller.signal.aborted) {
          const normalized = err instanceof Error ? err : new Error(String(err))
          setError(normalized)
          throw normalized
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          setStreaming(false)
        }
      }
    },
    []
  )

  return {
    streaming,
    chunks,
    error,
    start,
    abort,
  }
}
