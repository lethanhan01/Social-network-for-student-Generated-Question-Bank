import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { gamificationService } from '@/services/gamification.service'
import { useSubjectsQuery } from '@/queries/useCourseQuery'
import { queryKeys } from '@/lib/query-keys'
import type {
  Game1PredictionRequest,
  Game2PredictionRequest,
  Game4PredictionRequest,
  Game5ReportStatus,
  Game6SubmitRequest,
  ReviewErrorRequest,
} from '@/types'

export type LeaderboardPeriod = 'WEEKLY' | 'MONTHLY' | 'ALL_TIME'

export function useCheckInStatusQuery() {
  return useQuery({
    queryKey: queryKeys.gamification.checkIn(),
    queryFn: ({ signal }) => gamificationService.getCheckInStatus({ signal }),
  })
}

export function useCheckInMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => gamificationService.checkInDaily(),
    onSuccess: () => {
      // Điểm danh làm thay đổi streak, điểm xếp hạng và số dư xu trong cửa hàng
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.checkIn() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.leaderboardPrefix() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.myBadges() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.cosmetics.shopPrefix() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.profile('me') })
    },
  })
}

export interface UseLeaderboardQueryOptions {
  limit?: number
  enabled?: boolean
}

export function useLeaderboardQuery(
  type: LeaderboardPeriod,
  options?: UseLeaderboardQueryOptions
) {
  const limit = options?.limit ?? 50
  const enabled = options?.enabled ?? true
  const keyParams = limit === 50 ? { type } : { type, limit }

  return useQuery({
    queryKey: queryKeys.gamification.leaderboard(keyParams),
    queryFn: ({ signal }) => gamificationService.getLeaderboard({ type, limit }, { signal }),
    enabled,
  })
}

export function useMyPredictionsQuery() {
  return useQuery({
    queryKey: queryKeys.gamification.myPredictions(),
    queryFn: ({ signal }) => gamificationService.getMyPredictions({ limit: 20 }, { signal }),
  })
}

export function useGame1ClassesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.game1Classes(),
    queryFn: ({ signal }) => gamificationService.getClassesForGame1({ signal }),
    enabled,
  })
}

export function useSubjectListQuery(enabled = true) {
  return useSubjectsQuery(enabled)
}

export function useGame6ActiveSessionQuery() {
  return useQuery({
    queryKey: queryKeys.gamification.activeSession(),
    queryFn: ({ signal }) => gamificationService.getActiveGameSession({ signal }),
    // Ngoài Thứ Bảy backend trả lỗi "không có phiên" — không cần retry
    retry: false,
  })
}

export function usePredictGame1Mutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Game1PredictionRequest) => gamificationService.predictGame1(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.myPredictions() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.game1Classes() })
    },
  })
}

export function usePredictGame4Mutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Game4PredictionRequest) => gamificationService.predictGame4(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.myPredictions() })
    },
  })
}

export function useSubmitGame6Mutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Game6SubmitRequest) => gamificationService.submitGame6(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.myPredictions() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.activeSession() })
    },
  })
}

export function useUserBadgesQuery(userId?: number) {
  const isMe = !userId || userId === 0
  return useQuery({
    queryKey: isMe ? queryKeys.gamification.myBadges() : queryKeys.gamification.userBadges(userId),
    queryFn: ({ signal }) =>
      isMe
        ? gamificationService.getMyBadges({ signal })
        : gamificationService.getUserBadges(userId, { signal }),
  })
}

export function useAllBadgesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.badges(),
    queryFn: ({ signal }) => gamificationService.getAllBadges({ signal }),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
}

export function useBadgeDetailQuery(badgeId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.badgeDetail(badgeId ?? 0),
    queryFn: ({ signal }) => gamificationService.getBadgeById(badgeId!, { signal }),
    enabled: enabled && badgeId != null && Number.isFinite(badgeId) && badgeId > 0,
  })
}

export function useLeaderboardSearchQuery(
  params: { q: string; period?: LeaderboardPeriod; subject_id?: number; after?: string },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.gamification.leaderboardSearch(params),
    queryFn: ({ signal }) => gamificationService.searchLeaderboard(params, { signal }),
    enabled: enabled && Boolean(params.q.trim()),
  })
}

export function usePredictGame2Mutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Game2PredictionRequest) => gamificationService.predictGame2(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.myPredictions() })
    },
  })
}

export function useErrorReportGroupsQuery(
  params?: { status?: Game5ReportStatus; class_id?: number; q?: string; page?: number },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.gamification.errorReports(params),
    queryFn: ({ signal }) => gamificationService.getErrorReportGroups(params, { signal }),
    enabled,
  })
}

export function useErrorReportDetailQuery(questionId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.errorReportDetail(questionId ?? 0),
    queryFn: ({ signal }) => gamificationService.getErrorReportDetail(questionId!, { signal }),
    enabled: enabled && questionId != null && Number.isFinite(questionId) && questionId > 0,
  })
}

export function useReviewErrorReportMutation(questionId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ReviewErrorRequest) =>
      gamificationService.reviewErrorReport(questionId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.errorReports() })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.gamification.errorReportDetail(questionId),
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification.errorReportCounts() })
    },
  })
}

export function useMyErrorReportsQuery(params?: { page?: number }, enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.myErrorReports(params),
    queryFn: ({ signal }) => gamificationService.getMyErrorReports(params, { signal }),
    enabled,
  })
}

export function useErrorReportCountsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gamification.errorReportCounts(),
    queryFn: ({ signal }) => gamificationService.getErrorReportCounts({ signal }),
    enabled,
  })
}
