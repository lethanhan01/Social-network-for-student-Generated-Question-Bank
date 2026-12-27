import api, { requestData, type GlobalResponse } from './api'
import { normalizeSearchQuery } from '@/utils/vietnamese-search'
import { afterParams } from '@/lib/pagination'
import type {
  ConversationListResponseDto,
  ConversationDetailDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  UpdateGroupInfoDto,
  ConversationMemberDto,
  AddGroupMembersRequestDto,
  AddGroupMembersResponseDto,
  LeaveGroupResponseDto,
  LeaveGroupRequestDto,
  UpdateMemberRoleRequestDto,
  MessageListResponseDto,
  DeleteMessageResponseDto,
  CursorResponseGroupCandidateDto,
  CursorResponseGroupInvitationDto,
  ChatPresenceDto,
  UnlockHiddenChatDto,
  HiddenChatUnlockDto,
  SetHiddenChatPinDto,
} from '@/types'

export const chatService = {
  async getConversations(
    params?: { after?: number; cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<ConversationListResponseDto> {
    return requestData<ConversationListResponseDto>(
      api.get<GlobalResponse<ConversationListResponseDto>>('/conversations', {
        params: afterParams(params),
        signal: options?.signal,
      })
    )
  },

  async createDirectConversation(payload: CreateDirectConversationDto): Promise<ConversationDetailDto> {
    return requestData<ConversationDetailDto>(
      api.post<GlobalResponse<ConversationDetailDto>>('/conversations/direct', payload)
    )
  },

  async createGroupConversation(payload: CreateGroupConversationDto): Promise<ConversationDetailDto> {
    return requestData<ConversationDetailDto>(
      api.post<GlobalResponse<ConversationDetailDto>>('/conversations/group', payload)
    )
  },

  async updateGroupInfo(id: number, payload: UpdateGroupInfoDto): Promise<ConversationDetailDto> {
    return requestData<ConversationDetailDto>(
      api.put<GlobalResponse<ConversationDetailDto>>(`/conversations/${id}`, payload)
    )
  },

  async getGroupMembers(
    id: number,
    options?: { signal?: AbortSignal }
  ): Promise<ConversationMemberDto[]> {
    return requestData<ConversationMemberDto[]>(
      api.get<GlobalResponse<ConversationMemberDto[]>>(`/conversations/${id}/members`, {
        signal: options?.signal,
      })
    )
  },

  async addGroupMembers(id: number, payload: AddGroupMembersRequestDto): Promise<AddGroupMembersResponseDto> {
    return requestData<AddGroupMembersResponseDto>(
      api.post<GlobalResponse<AddGroupMembersResponseDto>>(`/conversations/${id}/members`, payload)
    )
  },

  async removeGroupMember(id: number, userId: number): Promise<void> {
    await api.delete<GlobalResponse<void>>(`/conversations/${id}/members/${userId}`)
  },

  async updateMemberRole(id: number, userId: number, payload: UpdateMemberRoleRequestDto): Promise<void> {
    await api.put<GlobalResponse<void>>(`/conversations/${id}/members/${userId}/role`, payload)
  },

  async leaveGroup(id: number, payload?: LeaveGroupRequestDto): Promise<LeaveGroupResponseDto> {
    return requestData<LeaveGroupResponseDto>(
      api.post<GlobalResponse<LeaveGroupResponseDto>>(`/conversations/${id}/leave`, payload)
    )
  },

  async getMessages(
    id: number,
    params?: { after?: number; cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<MessageListResponseDto> {
    try {
      return await requestData<MessageListResponseDto>(
        api.get<GlobalResponse<MessageListResponseDto>>(`/conversations/${id}/messages`, {
          params: afterParams(params),
          signal: options?.signal,
        })
      )
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status
      const isClientError = status != null && status >= 400 && status < 500
      if (
        !isClientError &&
        params?.after == null &&
        params?.cursor == null &&
        !options?.signal?.aborted
      ) {
        const fallback = await this.recoverMessagesFallback(id, params?.limit ?? 20, options?.signal)
        if (fallback) return fallback
      }
      throw error
    }
  },

  async recoverMessagesFallback(
    id: number,
    limit: number,
    signal?: AbortSignal
  ): Promise<MessageListResponseDto | null> {
    try {
      const convsRes = await api.get<GlobalResponse<ConversationListResponseDto>>('/conversations', {
        params: { limit: 50 },
        signal,
      })
      const conv = convsRes.data.data?.items?.find((c) => c.conversation_id === id)
      const lastMsg = conv?.last_message

      if (!lastMsg?.message_id) {
        return {
          conversation_id: id,
          conversation_type: conv?.type,
          messages: [],
          pagination: { has_next: false },
        }
      }

      // Cấp 1: Probe after = lastMsg.message_id + 1 (Lấy toàn bộ tin nhắn kể cả lastMsg từ DB)
      try {
        const probeRes = await api.get<GlobalResponse<MessageListResponseDto>>(
          `/conversations/${id}/messages`,
          {
            params: { after: lastMsg.message_id + 1, limit },
            signal,
          }
        )
        const msgs = probeRes.data?.data?.messages
        if (msgs?.some((m) => m.message_id === lastMsg.message_id)) {
          return probeRes.data.data
        }
      } catch {
        // Tiếp tục dự phòng cấp 2 nếu server từ chối id + 1
      }

      // Cấp 2: Probe after = lastMsg.message_id và ghép lastMsg
      try {
        const probeRes = await api.get<GlobalResponse<MessageListResponseDto>>(
          `/conversations/${id}/messages`,
          {
            params: { after: lastMsg.message_id, limit },
            signal,
          }
        )
        if (probeRes.data?.data?.messages) {
          const data = probeRes.data.data
          const exists = data.messages?.some((m) => m.message_id === lastMsg.message_id)
          if (!exists && lastMsg.content) {
            const lastMsgMeta = lastMsg as typeof lastMsg & {
              sender_id?: number
              sender_name?: string
              avatar_url?: string
            }
            data.messages = [
              {
                message_id: lastMsg.message_id,
                content: lastMsg.content,
                message_type: lastMsg.message_type as 'TEXT' | 'IMAGE' | 'VIDEO' | 'GIF',
                created_at: lastMsg.created_at,
                sender_id: lastMsgMeta.sender_id,
                sender_name: lastMsgMeta.sender_name || conv?.display_name || 'Tin nhắn mới',
                avatar_url: lastMsgMeta.avatar_url || conv?.display_avatar_url || undefined,
              },
              ...(data.messages || []),
            ]
          }
          return data
        }
      } catch {
        // Bỏ qua nếu lỗi mạng toàn phần
      }
    } catch {
      // Bỏ qua nếu không lấy được danh sách hội thoại
    }
    return null
  },

  async recallMessage(id: number, params?: { mode?: 'ME' | 'EVERYONE' }): Promise<DeleteMessageResponseDto> {
    return requestData<DeleteMessageResponseDto>(
      api.delete<GlobalResponse<DeleteMessageResponseDto>>(`/messages/${id}`, {
        data: { scope: params?.mode ?? 'ME' },
      })
    )
  },

  async getGroupCandidates(
    params?: { conversation_id?: number; search?: string; after?: number; cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<CursorResponseGroupCandidateDto> {
    const search = params?.search ? normalizeSearchQuery(params.search) : ''
    return requestData<CursorResponseGroupCandidateDto>(
      api.get<GlobalResponse<CursorResponseGroupCandidateDto>>('/conversations/group/candidates', {
        params: {
          ...afterParams(params),
          ...(params?.conversation_id != null ? { conversation_id: params.conversation_id } : {}),
          ...(search ? { search } : {}),
        },
        signal: options?.signal,
      })
    )
  },

  async getGroupInvitations(
    params?: { after?: number; cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<CursorResponseGroupInvitationDto> {
    return requestData<CursorResponseGroupInvitationDto>(
      api.get<GlobalResponse<CursorResponseGroupInvitationDto>>(
        '/conversations/group/invitations',
        {
          params: afterParams(params),
          signal: options?.signal,
        }
      )
    )
  },

  async acceptGroupInvitation(invitationId: number): Promise<number> {
    return requestData<number>(
      api.post<GlobalResponse<number>>(`/conversations/group/invitations/${invitationId}/accept`)
    )
  },

  async declineGroupInvitation(invitationId: number): Promise<void> {
    await api.delete<GlobalResponse<void>>(`/conversations/group/invitations/${invitationId}`)
  },

  async getConversationsPresence(
    conversationIds: number[],
    options?: { signal?: AbortSignal }
  ): Promise<ChatPresenceDto[]> {
    if (conversationIds.length === 0) return []
    return requestData<ChatPresenceDto[]>(
      api.get<GlobalResponse<ChatPresenceDto[]>>('/conversations/presence', {
        params: { conversation_ids: conversationIds.join(',') },
        signal: options?.signal,
      })
    )
  },

  async getHiddenConversations(
    params?: { after?: number; cursor?: string; limit?: number },
    options?: { signal?: AbortSignal }
  ): Promise<ConversationListResponseDto> {
    return requestData<ConversationListResponseDto>(
      api.get<GlobalResponse<ConversationListResponseDto>>('/conversations/hidden', {
        params: afterParams(params),
        signal: options?.signal,
      })
    )
  },

  async unlockHiddenChat(payload: UnlockHiddenChatDto): Promise<HiddenChatUnlockDto> {
    return requestData<HiddenChatUnlockDto>(
      api.post<GlobalResponse<HiddenChatUnlockDto>>('/conversations/hidden/unlock', payload)
    )
  },

  async lockHiddenChat(): Promise<void> {
    await api.post<GlobalResponse<void>>('/conversations/hidden/lock')
  },

  async hideConversation(id: number): Promise<void> {
    await api.patch<GlobalResponse<void>>(`/conversations/${id}/hide`)
  },

  async unhideConversation(id: number): Promise<void> {
    await api.patch<GlobalResponse<void>>(`/conversations/${id}/unhide`)
  },

  async setHiddenChatPin(payload: SetHiddenChatPinDto): Promise<void> {
    await api.post<GlobalResponse<void>>('/users/me/hidden-chat-pin', payload)
  },
}
