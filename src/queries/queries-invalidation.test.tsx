import { describe, it, expect, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor, act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { queryKeys } from '@/lib/query-keys'
import { gamificationService } from '@/services/gamification.service'
import { practiceService } from '@/services/practice.service'
import { chatService } from '@/services/chat.service'
import { reviewService } from '@/services/review.service'
import { postService } from '@/services/post.service'
import {
  useAllBadgesQuery,
  useErrorReportGroupsQuery,
  useReviewErrorReportMutation,
  useUserBadgesQuery,
} from './useGamificationQuery'
import { useRateQuestionMutation, useReportQuestionMutation } from './useAcademicQuery'
import {
  useDeclineGroupInvitationMutation,
  useGroupInvitationsQuery,
  useRecallMessageMutation,
} from './useChatQuery'
import { useResolveBankConflictMutation, useSessionReviewDetailQuery } from './useReviewQuery'
import { useCreatePostMutation } from './usePostsQuery'

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('Wave 0 query keys and cache invalidations', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps myBadges and allBadges caches isolated without overwriting each other', async () => {
    vi.spyOn(gamificationService, 'getMyBadges').mockResolvedValue([
      { badge_id: 1, name: 'Earned Badge', earned_at: '2026-01-01T00:00:00Z' },
    ])
    vi.spyOn(gamificationService, 'getAllBadges').mockResolvedValue([
      { badge_id: 1, name: 'Earned Badge', total_earned_users: 10 },
      { badge_id: 2, name: 'Locked Badge', total_earned_users: 5 },
    ])

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = createWrapper(client)

    const { result: myResult } = renderHook(() => useUserBadgesQuery(), { wrapper })
    const { result: allResult } = renderHook(() => useAllBadgesQuery(true), { wrapper })

    await waitFor(() => {
      expect(myResult.current.isSuccess).toBe(true)
      expect(allResult.current.isSuccess).toBe(true)
    })

    expect(myResult.current.data).toHaveLength(1)
    expect(allResult.current.data).toHaveLength(2)
    expect(client.getQueryData(queryKeys.gamification.myBadges())).toHaveLength(1)
    expect(client.getQueryData(queryKeys.gamification.badges())).toHaveLength(2)
  })

  it('invalidates parameterized errorReports queries when reviewErrorReport succeeds', async () => {
    const groupsSpy = vi
      .spyOn(gamificationService, 'getErrorReportGroups')
      .mockResolvedValue({ items: [], has_more: false })
    vi.spyOn(gamificationService, 'reviewErrorReport').mockResolvedValue('ok')

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = createWrapper(client)

    const { result: listHook } = renderHook(
      () => useErrorReportGroupsQuery({ status: 'PENDING', page: 0 }),
      { wrapper }
    )
    await waitFor(() => expect(listHook.current.isSuccess).toBe(true))
    expect(groupsSpy).toHaveBeenCalledTimes(1)

    const { result: reviewHook } = renderHook(() => useReviewErrorReportMutation(11), { wrapper })
    await act(async () => {
      await reviewHook.current.mutateAsync({ report_key: 'rk-1', confirmed: true })
    })

    await waitFor(() => expect(groupsSpy).toHaveBeenCalledTimes(2))
  })

  it('invalidates parameterized myErrorReports when reporting or rating with is_error=true', async () => {
    vi.spyOn(practiceService, 'reportQuestion').mockResolvedValue(undefined)
    vi.spyOn(practiceService, 'rateQuestion').mockResolvedValue({})

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const wrapper = createWrapper(client)

    const { result: reportHook } = renderHook(() => useReportQuestionMutation(22), { wrapper })
    await act(async () => {
      await reportHook.current.mutateAsync({ description: 'Wrong answer key' })
    })

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['gamification', 'errorReports', 'mine'],
    })

    invalidateSpy.mockClear()
    const { result: rateHook } = renderHook(() => useRateQuestionMutation(22), { wrapper })
    await act(async () => {
      await rateHook.current.mutateAsync({
        rating: 0,
        is_error: true,
        comment: 'Option B is duplicated',
      })
    })

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['gamification', 'errorReports', 'mine'],
    })
  })

  it('invalidates parameterized groupInvitations when declining an invitation', async () => {
    const invitesSpy = vi
      .spyOn(chatService, 'getGroupInvitations')
      .mockResolvedValue({ items: [], pagination: { has_next: false } })
    vi.spyOn(chatService, 'declineGroupInvitation').mockResolvedValue(undefined)

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = createWrapper(client)

    const { result: listHook } = renderHook(() => useGroupInvitationsQuery({ limit: 20 }), {
      wrapper,
    })
    await waitFor(() => expect(listHook.current.isSuccess).toBe(true))
    expect(invitesSpy).toHaveBeenCalledTimes(1)

    const { result: declineHook } = renderHook(() => useDeclineGroupInvitationMutation(), {
      wrapper,
    })
    await act(async () => {
      await declineHook.current.mutateAsync(77)
    })

    await waitFor(() => expect(invitesSpy).toHaveBeenCalledTimes(2))
  })

  it('separates session reviewDetail key and invalidates exams on WITHDRAW conflict resolution', async () => {
    vi.spyOn(reviewService, 'getSessionDetailForReview').mockResolvedValue({
      session_status: 'PENDING',
      items: [],
    })
    vi.spyOn(reviewService, 'resolveBankConflict').mockResolvedValue(undefined)

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const wrapper = createWrapper(client)

    const { result: detailHook } = renderHook(() => useSessionReviewDetailQuery(9), { wrapper })
    await waitFor(() => expect(detailHook.current.isSuccess).toBe(true))

    expect(client.getQueryData(queryKeys.sessions.reviewDetail(9))).toBeDefined()
    expect(client.getQueryData(queryKeys.sessions.detail(9))).toBeUndefined()

    const { result: resolveHook } = renderHook(() => useResolveBankConflictMutation(9, 100), {
      wrapper,
    })
    await act(async () => {
      await resolveHook.current.mutateAsync({
        matchId: 200,
        payload: { action: 'WITHDRAW', reason: 'Outdated answer' },
      })
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.sessions.reviewDetail(9) })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.exams.bankSummaryPrefix() })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.exams.listPrefix() })
  })

  it('invalidates feed, activity, and profile post queries when createPost succeeds', async () => {
    vi.spyOn(postService, 'createPost').mockResolvedValue({
      post_id: 501,
      content: 'New student post',
      visibility: 'PUBLIC',
      post_type: 'SOCIAL_POST',
    })

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const wrapper = createWrapper(client)

    const { result } = renderHook(() => useCreatePostMutation(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({
        content: 'New student post',
        visibility: 'PUBLIC',
        post_type: 'SOCIAL_POST',
      })
    })

    expect(client.getQueryData(queryKeys.posts.detail(501))).toMatchObject({ post_id: 501 })
    expect(client.getQueryData(queryKeys.posts.recentlyCreated())).toHaveLength(1)
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['posts', 'infiniteFeed'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['posts', 'infiniteUserPosts'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['posts', 'user'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['feed', 'infiniteActivity'] })
  })

  it('surgically invalidates only the recalled conversation thread and list when conversationId is provided', async () => {
    vi.spyOn(chatService, 'recallMessage').mockResolvedValue({})

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const wrapper = createWrapper(client)

    const { result } = renderHook(() => useRecallMessageMutation(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ messageId: 88, mode: 'EVERYONE', conversationId: 12 })
    })

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.conversations.infiniteMessages(12),
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.conversations.infiniteList(),
    })
    expect(invalidateSpy).not.toHaveBeenCalledWith({
      queryKey: queryKeys.conversations.all,
    })
  })
})
