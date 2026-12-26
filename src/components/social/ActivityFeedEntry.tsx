import { memo, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Box, Button, Group, Paper, Skeleton, Stack, Text } from '@mantine/core'
import { usePostDetailQuery } from '@/hooks/queries/usePostsQuery'
import { QueryFeedback } from './QueryFeedback'
import { PostCard } from './PostCard'
import { formatDateTime } from '@/utils/date'
import classes from './social.module.css'
import type { ActivityFeedItemDto, ProfileResponse } from '@/types'

export const ActivityPost = memo(function ActivityPost({
  postId,
  currentUser,
  subjectId,
  subjectIds,
  lecturers,
  eager = false,
}: Readonly<{
  postId: number
  currentUser?: ProfileResponse
  subjectId?: number
  subjectIds?: number[]
  lecturers?: boolean
  eager?: boolean
}>) {
  const { t } = useTranslation()
  const shouldFetchImmediately = eager || Boolean(subjectId || subjectIds || lecturers)
  const [inView, setInView] = useState(
    () => shouldFetchImmediately || typeof IntersectionObserver === 'undefined'
  )
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (inView || shouldFetchImmediately) return
    const el = containerRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: '350px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [inView, shouldFetchImmediately])

  const query = usePostDetailQuery(postId, inView)
  const status = (query.error as { response?: { status?: number } })?.response?.status
  // Feed previews can be stale; only the detail endpoint authorizes displaying a post.
  if (status === 403 || status === 404) return null
  if (!inView || query.isPending)
    return (
      <Box component="section" ref={containerRef}>
        <Paper
          component="article"
          aria-label={t('zone2.loading')}
          withBorder
          radius="md"
          p="sm"
          className={classes.postCard}
        >
          <Stack gap="xs">
            <Group gap="xs" wrap="nowrap">
              <Skeleton circle height={36} />
              <Stack gap={4} flex={1}>
                <Skeleton height={12} width="35%" />
                <Skeleton height={10} width="22%" />
              </Stack>
            </Group>
            <Skeleton height={12} />
            <Skeleton height={12} width="75%" />
          </Stack>
        </Paper>
      </Box>
    )
  if (query.isError) return <QueryFeedback error={query.error} onRetry={query.refetch} />
  if (
    !query.data ||
    (subjectId && query.data.subject_id !== subjectId) ||
    (subjectIds && !subjectIds.includes(query.data.subject_id ?? 0)) ||
    (lecturers && !query.data.lecturer_note)
  )
    return null
  return (
    <PostCard
      post={query.data}
      currentUserAvatar={currentUser?.avatar_url ?? undefined}
      currentUserName={currentUser?.full_name}
    />
  )
})

export const ActivityFeedEntry = memo(function ActivityFeedEntry({
  item,
  currentUser,
  subjectId,
  subjectIds,
  lecturers,
  eager = false,
}: Readonly<{
  item: ActivityFeedItemDto
  currentUser?: ProfileResponse
  subjectId?: number
  subjectIds?: number[]
  lecturers?: boolean
  eager?: boolean
}>) {
  const { t } = useTranslation()
  if (item.target_type === 'POST' && item.target_id)
    return (
      <ActivityPost
        postId={item.target_id}
        currentUser={currentUser}
        subjectId={subjectId}
        subjectIds={subjectIds}
        lecturers={lecturers}
        eager={eager}
      />
    )
  if (subjectId || subjectIds || lecturers) return null
  const destination =
    item.target_type === 'SESSION'
      ? `/practice/${item.target_id}`
      : item.target_type === 'QUESTION'
        ? `/questions/${item.target_id}/analytics`
        : `/profile/${item.actor?.user_id ?? 'me'}`
  return (
    <Paper
      component="article"
      withBorder
      radius="md"
      p="sm"
      className={classes.postCard}
    >
      <Stack gap="xs">
        <Group component="header" justify="space-between" gap="xs">
          <Button
            component={Link}
            variant="subtle"
            color="neutral"
            size="compact-xs"
            to={`/profile/${item.actor?.user_id ?? 'me'}`}
          >
            {item.actor?.full_name ?? t('social.member')}
          </Button>
          <Text component="time" size="xs" c="dimmed">
            {formatDateTime(item.created_at)}
          </Text>
        </Group>
        <Text size="sm" lh={1.45}>
          {t(`social.activity.${item.action_type ?? 'REACHED_MILESTONE'}`)}
        </Text>
        <Button
          component={Link}
          to={destination}
          variant="light"
          color="brand"
          size="xs"
          w="fit-content"
        >
          {t('social.view')}
        </Button>
      </Stack>
    </Paper>
  )
})
