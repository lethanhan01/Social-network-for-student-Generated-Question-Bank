import api, { requestData, type GlobalResponse } from './api'
import type {
  ProfileResponse,
  UpdateProfileRequest,
  AccountDeletionResponse,
} from '@/types/user.types'
import type {
  PushSettingsResponseDto,
  UpdatePushSettingsRequestDto,
} from '@/types/notification.types'

export const userService = {
  async getMyProfile(options?: { signal?: AbortSignal }): Promise<ProfileResponse> {
    return requestData<ProfileResponse>(
      api.get<GlobalResponse<ProfileResponse>>('/users/me', {
        signal: options?.signal,
      })
    )
  },

  async updateMyProfile(payload: UpdateProfileRequest): Promise<ProfileResponse> {
    return requestData<ProfileResponse>(
      api.put<GlobalResponse<ProfileResponse>>('/users/me', payload)
    )
  },

  async deleteMyProfile(): Promise<AccountDeletionResponse> {
    return requestData<AccountDeletionResponse>(
      api.delete<GlobalResponse<AccountDeletionResponse>>('/users/me')
    )
  },

  async getAccountDeletionStatus(options?: {
    signal?: AbortSignal
  }): Promise<AccountDeletionResponse> {
    return requestData<AccountDeletionResponse>(
      api.get<GlobalResponse<AccountDeletionResponse>>('/users/me/deletion', {
        signal: options?.signal,
      })
    )
  },

  async cancelAccountDeletion(): Promise<AccountDeletionResponse> {
    return requestData<AccountDeletionResponse>(
      api.delete<GlobalResponse<AccountDeletionResponse>>('/users/me/deletion')
    )
  },

  async getUserProfile(userId: number, options?: { signal?: AbortSignal }): Promise<ProfileResponse> {
    return requestData<ProfileResponse>(
      api.get<GlobalResponse<ProfileResponse>>(`/users/${userId}`, {
        signal: options?.signal,
      })
    )
  },

  async getPushSettings(options?: { signal?: AbortSignal }): Promise<PushSettingsResponseDto> {
    return requestData<PushSettingsResponseDto>(
      api.get<GlobalResponse<PushSettingsResponseDto>>('/settings/push', {
        signal: options?.signal,
      })
    )
  },

  async updatePushSettings(payload: UpdatePushSettingsRequestDto): Promise<PushSettingsResponseDto> {
    return requestData<PushSettingsResponseDto>(
      api.put<GlobalResponse<PushSettingsResponseDto>>('/settings/push', payload)
    )
  },
}
