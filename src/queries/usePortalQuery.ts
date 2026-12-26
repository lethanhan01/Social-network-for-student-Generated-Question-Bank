import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { chatService } from '@/services/chat.service'
import { notificationService } from '@/services/notification.service'
import { deviceService } from '@/services/device.service'
import { authService } from '@/services/auth.service'
import type {
  ChangePasswordRequest,
  ConfirmEmailVerificationRequest,
  NotificationListResponseDto,
  UpdatePushSettingsRequestDto,
} from '@/types'

export function useInboxQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.conversations.inbox(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ signal, pageParam }) => chatService.getConversations({ cursor: pageParam, limit: 30 }, { signal }),
    getNextPageParam: (page) =>
      page.pagination?.has_next && page.pagination.after != null ? String(page.pagination.after) : undefined,
  })
}
export function useMessagesQuery(id: number) {
  return useInfiniteQuery({
    queryKey: queryKeys.conversations.messages(id),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ signal, pageParam }) => chatService.getMessages(id, { cursor: pageParam, limit: 40 }, { signal }),
    getNextPageParam: (page) =>
      page.pagination?.has_next && page.pagination.after != null ? String(page.pagination.after) : undefined,
    enabled: id > 0,
  })
}
export function useGroupMembersQuery(id: number) {
  return useQuery({
    queryKey: queryKeys.conversations.members(id),
    queryFn: ({ signal }) => chatService.getGroupMembers(id, { signal }),
    enabled: id > 0,
  })
}
export function usePortalMutation<T, R>(
  mutationFn: (payload: T) => Promise<R>,
  domain: 'conversations' | 'notifications' | 'auth' = 'conversations'
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys[domain].all })
    },
  })
}
export const TOPBAR_NOTIFICATION_LIMIT = 8

export function useTopbarNotificationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.list({ limit: TOPBAR_NOTIFICATION_LIMIT }),
    queryFn: ({ signal }) =>
      notificationService.getNotifications(
        { limit: TOPBAR_NOTIFICATION_LIMIT },
        { signal }
      ),
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
}

export function useMarkNotificationReadMutation() {
  const client = useQueryClient()
  const topbarKey = queryKeys.notifications.list({
    limit: TOPBAR_NOTIFICATION_LIMIT,
  })

  return useMutation({
    mutationFn: (id: number) => notificationService.markAsRead(id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: topbarKey })
      const previous = client.getQueryData<NotificationListResponseDto>(topbarKey)

      if (previous) {
        const nowIso = new Date().toISOString()
        let decremented = false
        const items = previous.items?.map((item) => {
          if (item.notification_id === id && !item.read_at) {
            decremented = true
            return { ...item, read_at: nowIso }
          }
          return item
        })
        const unreadDelta = decremented ? 1 : 0
        const unreadCount =
          typeof previous.unread_count === 'number'
            ? Math.max(0, previous.unread_count - unreadDelta)
            : previous.unread_count

        client.setQueryData<NotificationListResponseDto>(topbarKey, {
          ...previous,
          items,
          unread_count: unreadCount,
        })
      }

      return { previous }
    },
    onError: (_error, _id, context) => {
      if (context?.previous) {
        client.setQueryData(topbarKey, context.previous)
      }
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useMarkAllNotificationsReadMutation() {
  const client = useQueryClient()
  const topbarKey = queryKeys.notifications.list({
    limit: TOPBAR_NOTIFICATION_LIMIT,
  })

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: topbarKey })
      const previous = client.getQueryData<NotificationListResponseDto>(topbarKey)

      if (previous) {
        const nowIso = new Date().toISOString()
        client.setQueryData<NotificationListResponseDto>(topbarKey, {
          ...previous,
          items: previous.items?.map((item) =>
            item.read_at ? item : { ...item, read_at: nowIso }
          ),
          unread_count: 0,
        })
      }

      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        client.setQueryData(topbarKey, context.previous)
      }
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useNotificationsQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.list(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ signal, pageParam }) =>
      notificationService.getNotifications({ cursor: pageParam, limit: 30 }, { signal }),
    getNextPageParam: (page) =>
      page.pagination?.has_next && page.pagination.after != null ? String(page.pagination.after) : undefined,
  })
}
export function usePushSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.notifications.pushSettings(),
    queryFn: ({ signal }) => notificationService.getPushSettings({ signal }),
  })
}
export function useUpdatePushMutation() {
  return usePortalMutation(
    (payload: UpdatePushSettingsRequestDto) => notificationService.updatePushSettings(payload),
    'notifications'
  )
}
export function useDevicesQuery() {
  return useQuery({
    queryKey: queryKeys.auth.devices(),
    queryFn: ({ signal }) => deviceService.getMyDevices({ signal }),
  })
}
export function useRevokeDeviceMutation() {
  return usePortalMutation((id: string) => deviceService.revokeDevice(id), 'auth')
}
export function useDeleteDeviceMutation() {
  return usePortalMutation((id: string) => deviceService.deleteDevice(id), 'auth')
}
export function useNotificationDetailQuery(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.detail(id),
    queryFn: ({ signal }) => notificationService.getNotificationDetail(id, { signal }),
    enabled: enabled && Number.isFinite(id) && id > 0,
  })
}
export function usePasswordMutation() {
  return useMutation({ mutationFn: (payload: ChangePasswordRequest) => authService.changePassword(payload) })
}
export function useRequestEmailVerificationMutation() {
  return useMutation({ mutationFn: () => authService.requestEmailVerification() })
}
export function useConfirmEmailVerificationMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: ConfirmEmailVerificationRequest) =>
      authService.confirmEmailVerification(payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.users.profile('me') })
    },
  })
}
