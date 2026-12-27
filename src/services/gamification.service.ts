import api, { requestData, type GlobalResponse } from './api'
import { normalizeSearchQuery } from '@/utils/vietnamese-search'
import type {
  CheckInStatusResponse,
  CheckInResponse,
  LeaderboardResponse,
  GamePredictionResponse,
  Game1PredictionRequest,
  Game2PredictionRequest,
  Game4PredictionRequest,
  Game6SubmitRequest,
  Game6ActiveSessionResponse,
  MyPredictionsResponse,
  MyCourseClassPredictionDto,
  ReviewErrorRequest,
  BadgeResponseDto,
  UserBadgeResponseDto,
  LeaderboardSearchResponse,
  Game5ReportStatus,
  Game5PageGroup,
  Game5Detail,
  Game5PageSubmission,
  Game5Counts,
} from '@/types'

export const gamificationService = {
  async getCheckInStatus(options?: { signal?: AbortSignal }): Promise<CheckInStatusResponse> {
    return requestData<CheckInStatusResponse>(
      api.get<GlobalResponse<CheckInStatusResponse>>('/games/check-in', {
        signal: options?.signal,
      })
    )
  },

  async checkInDaily(): Promise<CheckInResponse> {
    return requestData<CheckInResponse>(
      api.post<GlobalResponse<CheckInResponse>>('/games/check-in')
    )
  },

  async getLeaderboard(
    params?: { cursor?: string; limit?: number; type?: 'WEEKLY' | 'MONTHLY' | 'ALL_TIME' },
    options?: { signal?: AbortSignal }
  ): Promise<LeaderboardResponse> {
    return requestData<LeaderboardResponse>(
      api.get<GlobalResponse<LeaderboardResponse>>('/games/leaderboard', {
        params,
        signal: options?.signal,
      })
    )
  },

  async getActiveGameSession(options?: { signal?: AbortSignal }): Promise<Game6ActiveSessionResponse> {
    return requestData<Game6ActiveSessionResponse>(
      api.get<GlobalResponse<Game6ActiveSessionResponse>>('/games/prediction/active-session', {
        signal: options?.signal,
      })
    )
  },

  async getClassesForGame1(options?: { signal?: AbortSignal }): Promise<MyCourseClassPredictionDto[]> {
    return requestData<MyCourseClassPredictionDto[]>(
      api.get<GlobalResponse<MyCourseClassPredictionDto[]>>('/games/prediction/game-1/classes', {
        signal: options?.signal,
      })
    )
  },

  async predictGame1(payload: Game1PredictionRequest): Promise<GamePredictionResponse> {
    return requestData<GamePredictionResponse>(
      api.post<GlobalResponse<GamePredictionResponse>>('/games/prediction/participants', payload)
    )
  },

  async predictGame2(payload: Game2PredictionRequest): Promise<GamePredictionResponse> {
    return requestData<GamePredictionResponse>(
      api.post<GlobalResponse<GamePredictionResponse>>('/games/prediction/approved-questions', payload)
    )
  },

  async predictGame4(payload: Game4PredictionRequest): Promise<GamePredictionResponse> {
    return requestData<GamePredictionResponse>(
      api.post<GlobalResponse<GamePredictionResponse>>('/games/prediction/bank-size', payload)
    )
  },

  async submitGame6(payload: Game6SubmitRequest): Promise<GamePredictionResponse> {
    return requestData<GamePredictionResponse>(
      api.post<GlobalResponse<GamePredictionResponse>>('/games/prediction/submit', payload)
    )
  },

  async getMyPredictions(
    params?: { cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<MyPredictionsResponse> {
    return requestData<MyPredictionsResponse>(
      api.get<GlobalResponse<MyPredictionsResponse>>('/games/my-predictions', {
        params,
        signal: options?.signal,
      })
    )
  },

  async searchLeaderboard(
    params: {
      q: string
      period?: 'WEEKLY' | 'MONTHLY' | 'ALL_TIME'
      subject_id?: number
      after?: string
    },
    options?: { signal?: AbortSignal }
  ): Promise<LeaderboardSearchResponse> {
    return requestData<LeaderboardSearchResponse>(
      api.get<GlobalResponse<LeaderboardSearchResponse>>('/games/leaderboard/search', {
        params: {
          ...params,
          q: normalizeSearchQuery(params.q),
        },
        signal: options?.signal,
      })
    )
  },

  async getErrorReportGroups(
    params?: { status?: Game5ReportStatus; class_id?: number; q?: string; page?: number },
    options?: { signal?: AbortSignal }
  ): Promise<Game5PageGroup> {
    const q = params?.q ? normalizeSearchQuery(params.q) : undefined
    return requestData<Game5PageGroup>(
      api.get<GlobalResponse<Game5PageGroup>>('/games/error-reports', {
        params: params ? { ...params, q: q || undefined } : params,
        signal: options?.signal,
      })
    )
  },

  async getErrorReportDetail(
    questionId: number,
    options?: { signal?: AbortSignal }
  ): Promise<Game5Detail> {
    return requestData<Game5Detail>(
      api.get<GlobalResponse<Game5Detail>>(`/games/error-reports/${questionId}`, {
        signal: options?.signal,
      })
    )
  },

  async reviewErrorReport(questionId: number, payload: ReviewErrorRequest): Promise<string> {
    return requestData<string>(
      api.post<GlobalResponse<string>>(`/games/error-reports/${questionId}/review`, payload)
    )
  },

  async getMyErrorReports(
    params?: { page?: number },
    options?: { signal?: AbortSignal }
  ): Promise<Game5PageSubmission> {
    return requestData<Game5PageSubmission>(
      api.get<GlobalResponse<Game5PageSubmission>>('/games/error-reports/mine', {
        params,
        signal: options?.signal,
      })
    )
  },

  async getErrorReportCounts(options?: { signal?: AbortSignal }): Promise<Game5Counts> {
    return requestData<Game5Counts>(
      api.get<GlobalResponse<Game5Counts>>('/games/error-reports/counts', {
        signal: options?.signal,
      })
    )
  },

  async getAllBadges(options?: { signal?: AbortSignal }): Promise<BadgeResponseDto[]> {
    return requestData<BadgeResponseDto[]>(
      api.get<GlobalResponse<BadgeResponseDto[]>>('/badges', {
        signal: options?.signal,
      })
    )
  },

  async getBadgeById(badgeId: number, options?: { signal?: AbortSignal }): Promise<BadgeResponseDto> {
    return requestData<BadgeResponseDto>(
      api.get<GlobalResponse<BadgeResponseDto>>(`/badges/${badgeId}`, {
        signal: options?.signal,
      })
    )
  },

  async getMyBadges(options?: { signal?: AbortSignal }): Promise<UserBadgeResponseDto[]> {
    return requestData<UserBadgeResponseDto[]>(
      api.get<GlobalResponse<UserBadgeResponseDto[]>>('/badges/me', {
        signal: options?.signal,
      })
    )
  },

  async getUserBadges(userId: number, options?: { signal?: AbortSignal }): Promise<UserBadgeResponseDto[]> {
    return requestData<UserBadgeResponseDto[]>(
      api.get<GlobalResponse<UserBadgeResponseDto[]>>(`/badges/users/${userId}`, {
        signal: options?.signal,
      })
    )
  },
}
