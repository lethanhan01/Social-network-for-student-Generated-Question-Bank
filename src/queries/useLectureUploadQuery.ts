import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  lectureUploadService,
  type LectureVideoUploadProgress,
} from '@/services/lecture-upload.service'
import { queryKeys } from '@/lib/query-keys'
import type { LectureUploadStartRequest, MediaItem } from '@/types/utility.types'

export function useLectureUploadStatusQuery(uploadId?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.lectureUploadStatus(uploadId ?? ''),
    queryFn: ({ signal }) => lectureUploadService.getUploadStatus(uploadId!, { signal }),
    enabled: enabled && Boolean(uploadId),
  })
}

export function useStartLectureUploadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      uploadId,
      payload,
    }: {
      uploadId: string
      payload: LectureUploadStartRequest
    }) => lectureUploadService.startOrResumeUpload(uploadId, payload),
    onSuccess: (status, variables) => {
      queryClient.setQueryData(queryKeys.courses.lectureUploadStatus(variables.uploadId), status)
    },
  })
}

export function useCancelLectureUploadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (uploadId: string) => lectureUploadService.cancelUpload(uploadId),
    onSuccess: (_, uploadId) => {
      queryClient.removeQueries({ queryKey: queryKeys.courses.lectureUploadStatus(uploadId) })
    },
  })
}

export function useCompleteLectureUploadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (uploadId: string) => lectureUploadService.completeUpload(uploadId),
    onSuccess: (_, uploadId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lectureUploadStatus(uploadId),
      })
    },
  })
}

export function useLectureVideoUpload() {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<LectureVideoUploadProgress | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const abort = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setUploading(false)
  }, [])

  useEffect(() => () => abortRef.current?.abort(), [])

  const upload = useCallback(
    async (file: File, uploadId?: string): Promise<MediaItem> => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setUploading(true)
      setProgress(null)
      setError(null)
      try {
        return await lectureUploadService.uploadLectureVideo(file, {
          uploadId,
          signal: controller.signal,
          onProgress: setProgress,
        })
      } catch (err) {
        const normalized = err instanceof Error ? err : new Error(String(err))
        if (!controller.signal.aborted) {
          setError(normalized)
        }
        throw normalized
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          setUploading(false)
        }
      }
    },
    []
  )

  return {
    uploading,
    progress,
    error,
    upload,
    abort,
  }
}
