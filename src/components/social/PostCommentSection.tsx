import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Stack, Text } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import {
  useInfinitePostCommentsQuery,
  useCreateCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} from '@/queries/useCommentsQuery'
import { CommentItem } from './CommentItem'
import { CommentForm } from './CommentForm'
import { QueryFeedback } from './QueryFeedback'
import { LoadMore } from './LoadMore'
import surfaces from '@/styles/surfaces.module.css'

export function PostCommentSection({
  postId,
  currentUserAvatar,
  currentUserName,
}: Readonly<{ postId: number; currentUserAvatar?: string; currentUserName?: string }>) {
  const { t } = useTranslation()
  const user = useAuthStore(
    useShallow((state) => ({
      avatar_url: state.user?.avatar_url,
      avatarUrl: state.user?.avatarUrl,
      fullName: state.user?.fullName,
      user_id: state.user?.user_id,
      userId: state.user?.userId,
      role: state.user?.role,
    }))
  )
  const query = useInfinitePostCommentsQuery(postId, undefined, true, 'newest')
  const { mutateAsync: createCommentAsync } = useCreateCommentMutation(postId)
  const { mutateAsync: updateCommentAsync } = useUpdateCommentMutation(postId)
  const { mutateAsync: deleteCommentAsync } = useDeleteCommentMutation(postId)
  const comments = useMemo(
    () => query.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [query.data?.pages]
  )
  const resolvedAvatar = currentUserAvatar ?? user.avatar_url ?? user.avatarUrl ?? undefined
  const resolvedName = currentUserName ?? user.fullName ?? t('social.member')
  const currentUserId = user.user_id ?? (user.userId != null ? Number(user.userId) : undefined)
  const isStaff = user.role === 'ADMIN'

  const send = useCallback(
    (content: string, media_url?: string, parent_comment_id?: number) =>
      createCommentAsync({
        target_type: 'POST',
        target_id: postId,
        content,
        media_url,
        parent_comment_id,
      }),
    [createCommentAsync, postId]
  )

  const handleReply = useCallback(
    (parentId: number, text: string, media?: string) => send(text, media, parentId),
    [send]
  )

  const handleUpdate = useCallback(
    (commentId: number, content: string, media_url?: string) =>
      updateCommentAsync({
        commentId,
        payload: { content, ...(media_url ? { media_url } : {}) },
      }),
    [updateCommentAsync]
  )

  const handleDelete = useCallback(
    (commentId: number) => deleteCommentAsync(commentId),
    [deleteCommentAsync]
  )

  const handleSendTopLevel = useCallback(
    (text: string, media?: string) => send(text, media),
    [send]
  )

  return (
    <Stack
      component="section"
      aria-label={t('social.comments')}
      gap="sm"
      pt="sm"
      className={surfaces.borderedTop}
    >
      {query.isPending || (query.isError && !query.data) ? (
        <QueryFeedback pending={query.isPending} error={query.error} onRetry={query.refetch} />
      ) : null}
      {query.isSuccess && comments.length === 0 ? (
        <Text size="sm" c="dimmed">
          {t('comment.empty')}
        </Text>
      ) : null}
      {comments.map((comment) => (
        <CommentItem
          key={comment.comment_id}
          comment={comment}
          postId={postId}
          currentUserId={currentUserId}
          currentUserAvatar={resolvedAvatar}
          currentUserName={resolvedName}
          isStaff={isStaff}
          onReply={handleReply}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      ))}
      <LoadMore query={query} />
      <CommentForm
        label={t('social.commentInput')}
        avatarUrl={resolvedAvatar}
        avatarName={resolvedName}
        onSend={handleSendTopLevel}
      />
    </Stack>
  )
}
