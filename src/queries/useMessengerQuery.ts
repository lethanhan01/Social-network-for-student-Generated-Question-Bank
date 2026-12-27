import { useCallback } from 'react'
import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { chatService } from '@/services/chat.service'
import { websocketService } from '@/services/websocket.service'
import { getNextCursor } from '@/lib/pagination'
import { queryKeys } from '@/lib/query-keys'
import type { ConversationDto, ConversationListResponseDto } from '@/types'

export function useInfiniteConversationsQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.conversations.infiniteList(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      chatService.getConversations({ cursor: pageParam, limit: 20 }, { signal }),
    getNextPageParam: (last) => getNextCursor(last.pagination),
    refetchInterval: () => (websocketService.connected ? false : 30_000),
  })
}

export function useConversationSummary(conversationId?: number) {
  const selectConversation = useCallback(
    (data: InfiniteData<ConversationListResponseDto>): ConversationDto | undefined => {
      if (conversationId == null) return undefined
      for (const page of data.pages) {
        const match = page.items?.find((c) => c.conversation_id === conversationId)
        if (match) return match
      }
      return undefined
    },
    [conversationId]
  )

  return useInfiniteQuery({
    queryKey: queryKeys.conversations.infiniteList(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      chatService.getConversations({ cursor: pageParam, limit: 20 }, { signal }),
    getNextPageParam: (last) => getNextCursor(last.pagination),
    refetchInterval: () => (websocketService.connected ? false : 30_000),
    select: selectConversation,
    enabled: conversationId != null && conversationId > 0,
  })
}

export function useDirectConversationIds(enabled = true) {
  const selectDirectIds = useCallback(
    (data: InfiniteData<ConversationListResponseDto>): number[] => {
      const ids: number[] = []
      for (const page of data.pages) {
        for (const conv of page.items ?? []) {
          if (conv.type === 'DIRECT' && conv.conversation_id != null) {
            ids.push(conv.conversation_id)
          }
        }
      }
      ids.sort((a, b) => a - b)
      return ids
    },
    []
  )

  return useInfiniteQuery({
    queryKey: queryKeys.conversations.infiniteList(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      chatService.getConversations({ cursor: pageParam, limit: 20 }, { signal }),
    getNextPageParam: (last) => getNextCursor(last.pagination),
    refetchInterval: () => (websocketService.connected ? false : 30_000),
    select: selectDirectIds,
    enabled,
  })
}
