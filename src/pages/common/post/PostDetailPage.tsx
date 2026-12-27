import { useCallback } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Container,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconAlertCircle,
  IconArrowLeft,
  IconFileUnknown,
} from '@tabler/icons-react'
import { CommentContextBanner } from '@/components/social/CommentContextBanner'
import { PostCard } from '@/components/social/PostCard'
import { positiveId } from '@/types/academic.types'
import {
  usePostDetailQuery,
  useToggleReactionMutation,
} from '@/queries/usePostsQuery'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const postId = Number(id)
  const commentId = positiveId(searchParams.get('commentId'))
  const { t } = useTranslation()
  const currentUser = useAuthStore(
    useShallow((s) => ({
      avatar_url: s.user?.avatar_url,
      fullName: s.user?.fullName,
    }))
  )

  const { data: post, isLoading, isError, error } = usePostDetailQuery(postId)
  const { mutateAsync: toggleReactAsync } = useToggleReactionMutation()

  function handleDismissContext() {
    const next = new URLSearchParams(searchParams)
    next.delete('commentId')
    setSearchParams(next, { replace: true })
  }

  const handleToggleReact = useCallback(
    (targetPostId: number) =>
      toggleReactAsync({
        target_type: 'POST',
        target_id: targetPostId,
        reaction_type: 'LIKE',
      }),
    [toggleReactAsync]
  )

  if (isLoading) {
    return (
      <Container size="md" py="lg">
        <Stack gap="md">
          <Button
            component={Link}
            to="/feed"
            variant="subtle"
            color="neutral"
            w="fit-content"
            leftSection={<IconArrowLeft size={16} />}
          >
            {t('common.back')}
          </Button>
          <Paper withBorder shadow="sm" p="xl">
            <Stack align="center" gap="sm">
              <Loader size="sm" color="brand" />
              <Text size="sm" c="dimmed">
                {t('post.loadingDetail')}
              </Text>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    )
  }

  if (isError || !post || !post.post_id) {
    const isForbidden =
      (error as { response?: { status?: number } })?.response?.status === 403
    return (
      <Container size="md" py="lg">
        <Stack gap="md">
          <Button
            component={Link}
            to="/feed"
            variant="subtle"
            color="neutral"
            w="fit-content"
            leftSection={<IconArrowLeft size={16} />}
          >
            {t('common.back')}
          </Button>
          <Paper withBorder shadow="sm" p="xl">
            <Stack align="center" gap="md">
              <ThemeIcon size={56} variant="light" color="danger">
                {isForbidden ? (
                  <IconAlertCircle size={28} />
                ) : (
                  <IconFileUnknown size={28} />
                )}
              </ThemeIcon>
              <Title order={2} size="h3" ta="center">
                {isForbidden
                  ? t('post.errorForbiddenTitle')
                  : t('post.errorNotFoundTitle')}
              </Title>
              <Text size="sm" c="dimmed" ta="center" maw={420}>
                {isForbidden
                  ? t('post.errorForbiddenDesc')
                  : t('post.errorNotFoundDesc')}
              </Text>
              <Button component={Link} to="/feed" color="brand" mt="xs">
                {t('common.backToFeed')}
              </Button>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    )
  }

  return (
    <Container size="sm" py="sm">
      <Stack gap="md">
        <Group
          component="nav"
          aria-label={t('common.backToFeed')}
          justify="space-between"
        >
          <Button
            component={Link}
            to="/feed"
            variant="subtle"
            color="neutral"
            leftSection={<IconArrowLeft size={16} />}
          >
            {t('common.backToFeed')}
          </Button>
          <Text size="xs" c="dimmed">
            {t('post.postIdLabel')}: #{post.post_id}
          </Text>
        </Group>

        <PostCard
          post={post}
          currentUserAvatar={currentUser?.avatar_url || undefined}
          currentUserName={currentUser?.fullName || t('social.you', 'Bạn')}
          onToggleReact={handleToggleReact}
        />

        {commentId !== undefined ? (
          <CommentContextBanner
            commentId={commentId}
            onDismiss={handleDismissContext}
          />
        ) : null}
      </Stack>
    </Container>
  )
}
