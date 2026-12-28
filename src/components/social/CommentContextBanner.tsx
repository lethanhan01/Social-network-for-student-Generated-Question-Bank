import { useTranslation } from 'react-i18next'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconMessageCircle, IconX } from '@tabler/icons-react'
import { useCommentContextQuery } from '@/queries/useCommentsQuery'
import { getApiError } from '@/lib/api-error'
import { formatDateTime } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'

export interface CommentContextBannerProps {
  commentId: number
  onDismiss: () => void
}

export function CommentContextBanner({
  commentId,
  onDismiss,
}: Readonly<CommentContextBannerProps>) {
  const { t } = useTranslation()
  const { data, isLoading, isError, error, refetch } =
    useCommentContextQuery(commentId)
  const items = data ?? []

  return (
    <Paper
      component="section"
      withBorder
      p="md"
      aria-label={t('comment.context.title')}
    >
      <Stack gap="sm">
        <Group justify="space-between" align="center" gap="sm">
          <Group gap="xs" wrap="nowrap">
            <IconMessageCircle size={16} aria-hidden="true" />
            <Title order={2} size="h5">
              {t('comment.context.title')}
            </Title>
          </Group>

          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            leftSection={<IconX size={14} aria-hidden="true" />}
            onClick={onDismiss}
          >
            {t('comment.context.dismiss')}
          </Button>
        </Group>

        {isLoading ? (
          <Group component="output" gap="xs">
            <Loader size="xs" color="brand" aria-hidden="true" />
            <Text size="sm" c="dimmed">
              {t('comment.context.loading')}
            </Text>
          </Group>
        ) : null}

        {isError ? (
          <Alert
            color="danger"
            variant="light"
            role="alert"
            icon={<IconAlertCircle size={16} aria-hidden="true" />}
          >
            <Stack gap="xs">
              <Text size="sm">{getApiError(error, t('error.loadFailed'))}</Text>
              <Button
                variant="light"
                color="danger"
                size="xs"
                w="fit-content"
                onClick={() => void refetch()}
              >
                {t('button.retry')}
              </Button>
            </Stack>
          </Alert>
        ) : null}

        {!isLoading && !isError && items.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t('comment.context.notFound')}
          </Text>
        ) : null}

        {!isLoading && !isError && items.length > 0 ? (
          <Stack gap="xs">
            {items.map((item, index) => {
              const isTarget = item.comment_id === commentId
              const authorName = item.author?.full_name?.trim() || t('social.member')
              return (
                <Paper
                  key={item.comment_id ?? index}
                  component="article"
                  p="sm"
                  withBorder={isTarget}
                  className={isTarget ? surfaces.subtleSurface : undefined}
                  mod={isTarget ? { highlighted: true } : undefined}
                >
                  <Group align="flex-start" wrap="nowrap" gap="sm">
                    <Avatar
                      src={item.author?.avatar_url?.trim() || undefined}
                      alt={authorName}
                      size="sm"
                      color="brand"
                    >
                      {authorName.charAt(0).toUpperCase()}
                    </Avatar>
                    <Stack gap={4} flex={1} miw={0}>
                      <Group
                        justify="space-between"
                        align="center"
                        gap="xs"
                        wrap="wrap"
                      >
                        <Group gap="xs" wrap="wrap">
                          <Text size="sm" fw={600}>
                            {authorName}
                          </Text>
                          {isTarget ? (
                            <Badge variant="light" color="brand" size="xs">
                              {t('comment.context.highlightedBadge')}
                            </Badge>
                          ) : null}
                        </Group>
                        {item.created_at ? (
                          <Text size="xs" c="dimmed">
                            {formatDateTime(item.created_at)}
                          </Text>
                        ) : null}
                      </Group>
                      <Text size="sm" className={typography.preWrap}>
                        {item.deleted
                          ? t('social.commentDeleted')
                          : item.content}
                      </Text>
                    </Stack>
                  </Group>
                </Paper>
              )
            })}
          </Stack>
        ) : null}
      </Stack>
    </Paper>
  )
}
