import { lazy, memo, Suspense, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IconThumbUp } from '@tabler/icons-react'
import { Button, Group, Modal, Paper, Stack, Text, ThemeIcon } from '@mantine/core'
import { useAuthStore } from '@/stores/authStore'
import { PostMediaGrid } from './PostMediaGrid'
import { PostCardHeader } from './PostCardHeader'
import { PostCardActions } from './PostCardActions'
import { toast } from '@/lib/toast'
import { useDeletePostMutation } from '@/hooks/queries/usePostsQuery'
import { usePostReaction } from '@/hooks/usePostReaction'
import { getApiError } from '@/lib/api-error'
import classes from './social.module.css'
import type { PostResponseDto } from '@/types'

const LazyPostCommentSection = lazy(() =>
  import('./PostCommentSection').then((m) => ({ default: m.PostCommentSection }))
)
const LazyReportModal = lazy(() =>
  import('./ReportPostModal').then((m) => ({ default: m.ReportModal }))
)
const LazyEditPostModal = lazy(() =>
  import('./EditPostModal').then((m) => ({ default: m.EditPostModal }))
)
const LazyLecturerNoteModal = lazy(() =>
  import('./LecturerNoteModal').then((m) => ({ default: m.LecturerNoteModal }))
)

interface PostCardProps {
  post: PostResponseDto
  currentUserAvatar?: string
  currentUserName?: string
  onToggleReact?: (postId: number, reactionType?: 'LIKE' | 'LOVE' | 'WOW') => Promise<unknown>
}

export const PostCard = memo(function PostCard({
  post,
  currentUserAvatar,
  currentUserName,
  onToggleReact,
}: Readonly<PostCardProps>) {
  const { t } = useTranslation()
  const currentRole = useAuthStore((s) => s.user?.role)
  const userId = useAuthStore((s) => s.user?.user_id ?? Number(s.user?.userId))
  const isLecturer = currentRole === 'LECTURER'
  const canManage = Boolean(userId && post.author?.user_id === userId)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const remove = useDeletePostMutation()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [showComments, setShowComments] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [isLecturerNoteOpen, setIsLecturerNoteOpen] = useState(false)
  const reaction = usePostReaction(post, onToggleReact)

  const content = post.content || ''
  const isLongText = content.length > 200
  const commentCount = post.comment_count || 0
  const hasEngagement = reaction.count > 0 || commentCount > 0

  async function deletePost() {
    if (!post.post_id || remove.isPending) return
    try {
      await remove.mutateAsync(post.post_id)
      toast.success(t('social.postDeleted'))
      setDeleting(false)
      if (pathname === `/posts/${post.post_id}`) navigate('/feed', { replace: true })
    } catch (error) {
      toast.error(getApiError(error, t('zone2.actionError')))
    }
  }

  async function handleCopyLink() {
    const postUrl = `${window.location.origin}/posts/${post.post_id}`
    try {
      if (!navigator.clipboard) throw new Error(t('zone2.copyError'))
      await navigator.clipboard.writeText(postUrl)
      toast.success(t('post.linkCopied'))
    } catch {
      toast.error(t('zone2.copyError'))
    }
  }

  return (
    <Paper
      component="article"
      withBorder
      radius="md"
      p="sm"
      className={classes.postCard}
    >
      <Stack gap="xs">
        <PostCardHeader
          post={post}
          isLecturer={isLecturer}
          onOpenLecturerNote={() => setIsLecturerNoteOpen(true)}
          onOpenReport={() => setIsReportOpen(true)}
          onCopyLink={handleCopyLink}
          canManage={canManage}
          onEdit={() => setEditing(true)}
          onDelete={() => setDeleting(true)}
        />

        <Text size="sm" lh={1.45} className={classes.postCopy}>
          {isLongText && !isExpanded ? `${content.slice(0, 200)}...` : content}
          {isLongText ? (
            <Button
              variant="transparent"
              color="brand"
              size="compact-sm"
              fw={600}
              px={4}
              onClick={() => setIsExpanded((prev) => !prev)}
              className={classes.inlineExpandButton}
            >
              {isExpanded ? t('common.collapse') : t('common.expand')}
            </Button>
          ) : null}
        </Text>

        <PostMediaGrid media={post.media_urls} />

        {post.lecturer_note ? (
          <Stack
            component="aside"
            aria-label={t('post.lecturerNote.title')}
            gap={4}
            className={classes.lecturerNote}
          >
            <Text size="xs" fw={700} c="brand">
              {t('post.lecturerNote.title')}
            </Text>
            <Text size="xs">{post.lecturer_note}</Text>
          </Stack>
        ) : null}

        <Stack component="footer" gap={4}>
          {hasEngagement ? (
            <Group justify="space-between" gap="xs">
              <Group gap={4} wrap="nowrap">
                <ThemeIcon variant="transparent" color="brand" size="xs">
                  <IconThumbUp size={14} aria-hidden="true" />
                </ThemeIcon>
                <Text size="xs" c="dimmed">
                  {reaction.count} {t('post.likeCountUnit')}
                </Text>
              </Group>
              <Button
                variant="subtle"
                color="neutral"
                size="compact-xs"
                onClick={() => setShowComments((prev) => !prev)}
              >
                {commentCount} {t('post.commentCountUnit')}
              </Button>
            </Group>
          ) : null}
          <PostCardActions
            disabled={reaction.pending || !post.post_id}
            localReacted={reaction.reacted}
            onReact={reaction.react}
            onToggleComments={() => setShowComments((prev) => !prev)}
            onShare={handleCopyLink}
          />
        </Stack>

        {showComments && post.post_id ? (
          <Suspense fallback={null}>
            <LazyPostCommentSection
              postId={post.post_id}
              currentUserAvatar={currentUserAvatar}
              currentUserName={currentUserName}
            />
          </Suspense>
        ) : null}

        {isReportOpen ? (
          <Suspense fallback={null}>
            <LazyReportModal
              isOpen
              targetType="POST"
              targetId={post.post_id}
              onClose={() => setIsReportOpen(false)}
            />
          </Suspense>
        ) : null}

        {editing ? (
          <Suspense fallback={null}>
            <LazyEditPostModal post={post} onClose={() => setEditing(false)} />
          </Suspense>
        ) : null}

        {deleting ? (
          <Modal
            opened
            onClose={() => {
              if (!remove.isPending) setDeleting(false)
            }}
            title={t('social.deletePost')}
            centered
            size="sm"
          >
            <Stack gap="md">
              <Text size="sm" c="dimmed">
                {t('social.deletePostConfirm')}
              </Text>
              <Group justify="flex-end" gap="sm">
                <Button
                  variant="outline"
                  color="neutral"
                  disabled={remove.isPending}
                  onClick={() => setDeleting(false)}
                >
                  {t('button.cancel')}
                </Button>
                <Button color="danger" loading={remove.isPending} onClick={() => void deletePost()}>
                  {t('social.deletePost')}
                </Button>
              </Group>
            </Stack>
          </Modal>
        ) : null}

        {post.post_id && isLecturerNoteOpen ? (
          <Suspense fallback={null}>
            <LazyLecturerNoteModal
              isOpen
              postId={post.post_id}
              initialNote={post.lecturer_note}
              onClose={() => setIsLecturerNoteOpen(false)}
            />
          </Suspense>
        ) : null}
      </Stack>
    </Paper>
  )
})
