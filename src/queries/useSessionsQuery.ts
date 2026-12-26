import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getNextCursor } from '@/lib/pagination'
import { sessionService } from '@/services/session.service'
import { queryKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/stores/authStore'
import type { ProposeSessionRequest, UpdateSubmissionSessionRequest } from '@/types'

export function useMySubmissionsQuery(params?: { cursor?: string; limit?: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.sessions.mySubmissions(params),
    queryFn: ({ signal }) => sessionService.getMySubmissions(params, { signal }),
  })
}

export function useMySubmissionDetailQuery(sessionId: number) {
  return useQuery({
    queryKey: queryKeys.sessions.detail(sessionId),
    queryFn: ({ signal }) => sessionService.getMySubmissionDetail(sessionId, { signal }),
    enabled: Number.isFinite(sessionId) && sessionId > 0,
  })
}

export function useEnrolledSubjectsQuery() {
  const isAuthReady = useAuthStore((s) => s.isAuthenticated && Boolean(s.token))
  return useQuery({
    queryKey: queryKeys.sessions.enrolledSubjects(),
    queryFn: ({ signal }) => sessionService.getMyEnrolledSubjects({ signal }),
    enabled: isAuthReady,
    staleTime: 10 * 60 * 1000,
  })
}

export function useEnrolledCourseClassesQuery() {
  return useQuery({
    queryKey: queryKeys.sessions.enrolledClasses(),
    queryFn: ({ signal }) => sessionService.getMyEnrolledCourseClasses({ signal }),
    staleTime: 5 * 60 * 1000,
  })
}

export function useProposeSessionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ProposeSessionRequest) => sessionService.proposeSession(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all })
    },
  })
}

export function useUpdateSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, payload }: { sessionId: number; payload: UpdateSubmissionSessionRequest }) =>
      sessionService.updateMySubmissionSession(sessionId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions.mySubmissions() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(variables.sessionId) })
    },
  })
}

export function useDeleteSubmissionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: number) => sessionService.deleteMySubmissionSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions.mySubmissions() })
    },
  })
}

export function usePracticeCatalogQuery(
  params?: { subject_id?: number; q?: string; cursor?: string; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.sessions.practiceCatalog(params),
    queryFn: ({ signal }) => sessionService.getPracticeCatalog(params, { signal }),
    enabled,
  })
}

export function useInfinitePracticeCatalogQuery(
  params?: { subject_id?: number; q?: string; limit?: number },
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: queryKeys.sessions.practiceCatalog({ ...params, infinite: true }),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      sessionService.getPracticeCatalog(
        {
          subject_id: params?.subject_id,
          q: params?.q,
          limit: params?.limit ?? 20,
          cursor: pageParam,
        },
        { signal }
      ),
    getNextPageParam: (lastPage) => getNextCursor(lastPage.pagination),
    enabled,
  })
}
