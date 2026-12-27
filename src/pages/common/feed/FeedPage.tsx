import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button, Group, Paper, SegmentedControl, Stack, Text, Title } from '@mantine/core'
import { SocialFeedLayout } from '@/components/social/SocialFeedLayout'
import { SocialLeftSidebar } from '@/components/social/SocialLeftSidebar'
import { SocialRightSidebar } from '@/components/social/SocialRightSidebar'
import { CreatePostBox } from '@/components/social/CreatePostBox'
import { PostCard } from '@/components/social/PostCard'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import {
  ActivityFeedEntry,
  ActivityPost,
} from '@/components/social/ActivityFeedEntry'
import { LoadMore } from '@/components/social/LoadMore'
import { useSocialFeed } from '@/hooks/useSocialFeed'
import {
  useInfiniteActivityFeedQuery,
  useInfinitePostsFeedQuery,
  useNewFeedCountQuery,
} from '@/queries/usePostsQuery'
import { queryKeys } from '@/lib/query-keys'
import type { ActivityFeedItemDto, PostResponseDto } from '@/types'

const LazyCreatePostModal = lazy(() =>
  import('@/components/social/CreatePostModal').then((m) => ({
    default: m.CreatePostModal,
  }))
)

function dedupePosts(
  posts: PostResponseDto[],
  excludedPostIds: Set<number | undefined>
) {
  const seenPostIds = new Set(excludedPostIds)
  return posts.filter((post) => {
    if (post.post_id === undefined) return true
    if (seenPostIds.has(post.post_id)) return false
    seenPostIds.add(post.post_id)
    return true
  })
}

function dedupeActivityEvents(
  events: ActivityFeedItemDto[],
  excludedPostIds: Set<number | undefined>
) {
  const seenFeedIds = new Set<number>()
  const seenPostIds = new Set(excludedPostIds)
  return events.filter((item) => {
    if (item.feed_id !== undefined) {
      if (seenFeedIds.has(item.feed_id)) return false
      seenFeedIds.add(item.feed_id)
    }
    if (item.target_type === 'POST' && item.target_id !== undefined) {
      if (seenPostIds.has(item.target_id)) return false
      seenPostIds.add(item.target_id)
    }
    return true
  })
}

export default function FeedPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'ALL'
  const [creating, setCreating] = useState(false)
  const [since, setSince] = useState(() => String(Date.now()))
  const { currentUser, subjects, friends, createPost } = useSocialFeed()
  const activity = useInfiniteActivityFeedQuery(10, tab !== 'MINE')
  const mine = useInfinitePostsFeedQuery(10, tab === 'MINE')
  const query = tab === 'MINE' ? mine : activity
  const counter = useNewFeedCountQuery(since, tab !== 'MINE')
  const recent = useQuery<PostResponseDto[]>({
    queryKey: queryKeys.posts.recentlyCreated(),
    queryFn: () => [],
    initialData: [],
    staleTime: Infinity,
    enabled: false,
  })

  const posts = useMemo(
    () => mine.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [mine.data?.pages]
  )
  const events = useMemo(
    () => activity.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [activity.data?.pages]
  )
  const recentPosts = recent.data
  const recentIds = useMemo(
    () => new Set(recentPosts.map((post) => post.post_id)),
    [recentPosts]
  )
  const visiblePosts = useMemo(() => dedupePosts(posts, recentIds), [posts, recentIds])
  const visibleEvents = useMemo(
    () => dedupeActivityEvents(events, recentIds),
    [events, recentIds]
  )
  const openCreateModal = useCallback(() => setCreating(true), [])
  const closeCreateModal = useCallback(() => setCreating(false), [])
  const visibleFeedCount =
    tab === 'MINE' ? visiblePosts.length : visibleEvents.length
  const showEmptyFeed =
    query.isSuccess && visibleFeedCount === 0 && recentPosts.length === 0

  async function refresh() {
    const nextSince = String(Date.now())
    const result = await query.refetch()
    if (!result.isError) setSince(nextSince)
  }

  const centerFeed = (
    <Stack component="section" gap="sm">
      <Group justify="space-between" align="center" gap="xs" wrap="wrap">
        <Title order={1} size="h4" fw={700}>
          {t('feed.title')}
        </Title>
        <SegmentedControl
          size="xs"
          aria-label={t('social.feedFilters')}
          value={tab === 'MINE' ? 'MINE' : 'ALL'}
          onChange={(nextTab) => {
            if (nextTab === 'MINE') {
              setParams({ tab: 'MINE' })
            } else {
              setParams({})
            }
          }}
          data={[
            { value: 'ALL', label: t('social.feedTabs.ALL') },
            { value: 'MINE', label: t('social.feedTabs.MINE') },
          ]}
        />
      </Group>

      <CreatePostBox
        user={currentUser}
        onOpenCreateModal={openCreateModal}
      />

      {(counter.data?.new_count ?? 0) > 0 ? (
        <Button
          variant="light"
          color="brand"
          fullWidth
          loading={query.isRefetching}
          onClick={() => {
            void refresh()
          }}
        >
          {t('feed.newPostsAvailable', { count: counter.data?.new_count })}
        </Button>
      ) : null}

      {query.isPending || (query.isError && !query.data) ? (
        <QueryFeedback
          pending={query.isPending}
          error={query.error}
          onRetry={query.refetch}
        />
      ) : null}

      {recentPosts.map((post) =>
        post.post_id ? (
          <ActivityPost
            key={post.post_id}
            postId={post.post_id}
            currentUser={currentUser}
            eager
          />
        ) : null
      )}

      {tab === 'MINE'
        ? visiblePosts.map((post) => <PostCard key={post.post_id} post={post} />)
        : visibleEvents.map((item, idx) => (
            <ActivityFeedEntry
              key={item.feed_id}
              item={item}
              currentUser={currentUser}
              eager={idx < 3}
            />
          ))}

      {showEmptyFeed ? (
        <Paper withBorder p="lg">
          <Text size="sm" c="dimmed" ta="center">
            {t('social.emptyFeed')}
          </Text>
        </Paper>
      ) : null}

      <LoadMore query={query} autoLoad />

      {creating ? (
        <Suspense fallback={null}>
          <LazyCreatePostModal
            isOpen
            onClose={closeCreateModal}
            onSubmit={createPost}
            subjects={subjects}
            authorRole={currentUser?.role}
          />
        </Suspense>
      ) : null}
    </Stack>
  )

  return (
    <SocialFeedLayout
      leftSidebar={<SocialLeftSidebar user={currentUser} />}
      centerFeed={centerFeed}
      rightSidebar={<SocialRightSidebar friends={friends} subjects={subjects} />}
    />
  )
}
