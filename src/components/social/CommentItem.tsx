import { lazy, memo, Suspense, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IconChevronDown, IconChevronUp, IconDots } from '@tabler/icons-react'
import {
  ActionIcon,
  Anchor,
  Avatar,
  Button,
  Group,
  Image,
  Menu,
  Modal,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core'
import { useInfinitePostCommentsQuery } from '@/queries/useCommentsQuery'
import { formatDateTime } from '@/utils/date'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { CommentForm } from './CommentForm'
import { LoadMore } from './LoadMore'
import { QueryFeedback } from './QueryFeedback'
import classes from './social.module.css'
import type { CommentResponseDto } from '@/types'

const LazyReportModal = lazy(() =>
  import('./ReportPostModal').then((m) => ({ default: m.ReportModal }))
)

interface CommentItemProps {
  comment: CommentResponseDto
  postId: number
  currentUserId?: number
  currentUserAvatar?: string
  currentUserName?: string
  isStaff?: boolean
  depth?: number
  onReply: (parentId: number, text: string, media?: string) => Promise<unknown>
  onUpdate: (commentId: number, text: string, media?: string) => Promise<unknown>
  onDelete: (commentId: number) => Promise<unknown>
}

export const CommentItem = memo(function CommentItem({
  comment,
  postId,
  currentUserId,
  currentUserAvatar,
  currentUserName,
  isStaff,
  onReply,
  onUpdate,
  onDelete,
  depth = 0,
}: Readonly<CommentItemProps>) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'view' | 'reply' | 'edit' | 'delete' | 'report'>('view')
  const [expanded, setExpanded] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const replies = useInfinitePostCommentsQuery(
    postId,
    comment.comment_id,
    expanded && Boolean(comment.comment_id)
  )
  const children = useMemo(
    () => (expanded ? (replies.data?.pages.flatMap((page) => page.items ?? []) ?? []) : []),
    [expanded, replies.data?.pages]
  )
  const owner = Boolean(currentUserId && currentUserId === comment.author?.user_id)
  const author = comment.author?.full_name?.trim() || t('social.member')
  const replyCount = comment.reply_count ?? comment.replies?.length ?? 0

  async function remove() {
    if (!comment.comment_id || deleting) return
    setDeleting(true)
    try {
      await onDelete(comment.comment_id)
      setMode('view')
    } catch (error) {
      toast.error(getApiError(error, t('zone2.actionError')))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Group component="article" align="flex-start" gap="sm" py={4} wrap="nowrap">
      <UnstyledButton
        component={Link}
        to={`/profile/${comment.author?.user_id ?? 'me'}`}
        className={classes.avatarLink}
      >
        <Avatar
          src={comment.author?.avatar_url?.trim() || undefined}
          alt={author}
          size="md"
          color="brand"
        >
          {author.charAt(0).toUpperCase()}
        </Avatar>
      </UnstyledButton>

      <Stack gap={4} flex={1} miw={0}>
        <Group component="header" gap={6} wrap="nowrap">
          <Anchor
            component={Link}
            to={`/profile/${comment.author?.user_id ?? 'me'}`}
            size="sm"
            fw={600}
            c="inherit"
            truncate="end"
          >
            {author}
          </Anchor>
          <Text component="time" size="xs" c="dimmed" mr="auto">
            · {formatDateTime(comment.created_at)}
          </Text>
          {!comment.deleted ? (
            <Menu position="bottom-end" shadow="md">
              <Menu.Target>
                <ActionIcon
                  variant="subtle"
                  color="neutral"
                  size="sm"
                  aria-label={t('social.commentOptions')}
                >
                  <IconDots size={16} aria-hidden="true" />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                {owner ? (
                  <Menu.Item onClick={() => setMode('edit')}>{t('social.commentEdit')}</Menu.Item>
                ) : null}
                {owner || isStaff ? (
                  <Menu.Item color="danger" onClick={() => setMode('delete')}>
                    {t('social.deleteComment')}
                  </Menu.Item>
                ) : null}
                <Menu.Item onClick={() => setMode('report')}>{t('report.submit')}</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          ) : null}
        </Group>

        {comment.deleted ? (
          <Text size="sm" fs="italic" c="dimmed">
            {t('social.commentDeleted')}
          </Text>
        ) : mode === 'edit' ? (
          <CommentForm
            initial={comment.content ?? ''}
            label={t('social.commentEdit')}
            onCancel={() => setMode('view')}
            onSend={async (text, media) => {
              await onUpdate(comment.comment_id!, text, media)
              setMode('view')
            }}
          />
        ) : (
          <Text size="sm" className={classes.postCopy}>
            {comment.content}
          </Text>
        )}

        {!comment.deleted && comment.media_url ? (
          <Image
            src={comment.media_url}
            alt={t('social.attachment')}
            loading="lazy"
            decoding="async"
            className={classes.commentMediaImage}
          />
        ) : null}

        <Stack component="footer" align="flex-start" gap={2}>
          {!comment.deleted ? (
            <Button
              variant="subtle"
              color="neutral"
              size="compact-xs"
              onClick={() => setMode(mode === 'reply' ? 'view' : 'reply')}
            >
              {t('comment.reply')}
            </Button>
          ) : null}
          {replyCount > 0 ? (
            <Button
              variant="subtle"
              color="neutral"
              size="compact-xs"
              aria-expanded={expanded}
              leftSection={
                expanded ? (
                  <IconChevronUp size={14} aria-hidden="true" />
                ) : (
                  <IconChevronDown size={14} aria-hidden="true" />
                )
              }
              onClick={() => setExpanded((previous) => !previous)}
            >
              {t('social.replies', { count: replyCount })}
            </Button>
          ) : null}
        </Stack>

        {mode === 'reply' ? (
          <CommentForm
            label={t('social.replyInput')}
            avatarUrl={currentUserAvatar}
            avatarName={currentUserName}
            onCancel={() => setMode('view')}
            onSend={async (text, media) => {
              await onReply(comment.comment_id!, text, media)
              setMode('view')
              setExpanded(true)
            }}
          />
        ) : null}

        {expanded ? (
          <Stack
            component="section"
            gap="xs"
            pt={4}
            className={depth < 2 ? classes.commentThread : undefined}
          >
            {replies.isPending || (replies.isError && !replies.data) ? (
              <QueryFeedback
                pending={replies.isPending}
                error={replies.error}
                onRetry={replies.refetch}
              />
            ) : null}
            {children.map((child) => (
              <CommentItem
                key={child.comment_id}
                comment={child}
                postId={postId}
                currentUserId={currentUserId}
                currentUserAvatar={currentUserAvatar}
                currentUserName={currentUserName}
                isStaff={isStaff}
                onReply={onReply}
                onUpdate={onUpdate}
                onDelete={onDelete}
                depth={depth + 1}
              />
            ))}
            <LoadMore query={replies} />
          </Stack>
        ) : null}

        {mode === 'delete' ? (
          <Modal
            opened
            onClose={() => {
              if (!deleting) setMode('view')
            }}
            title={t('social.deleteComment')}
            centered
            size="sm"
          >
            <Stack gap="md">
              <Text size="sm" c="dimmed">
                {t('comment.delete_confirm')}
              </Text>
              <Group justify="flex-end" gap="sm">
                <Button
                  variant="outline"
                  color="neutral"
                  disabled={deleting}
                  onClick={() => setMode('view')}
                >
                  {t('button.cancel')}
                </Button>
                <Button color="danger" loading={deleting} onClick={() => void remove()}>
                  {t('social.deleteComment')}
                </Button>
              </Group>
            </Stack>
          </Modal>
        ) : null}

        {mode === 'report' ? (
          <Suspense fallback={null}>
            <LazyReportModal
              isOpen
              targetType="COMMENT"
              targetId={comment.comment_id}
              onClose={() => setMode('view')}
            />
          </Suspense>
        ) : null}
      </Stack>
    </Group>
  )
})
