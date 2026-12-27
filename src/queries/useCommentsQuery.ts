import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getNextCursor } from '@/lib/pagination'
import { commentService } from '@/services/comment.service'
import { queryKeys } from '@/lib/query-keys'
import type { CreateCommentRequest, PostResponseDto, UpdateCommentRequest } from '@/types'

export function usePostCommentsQuery(postId: number, parentCommentId?: number) {
  return useQuery({
    queryKey: parentCommentId
      ? queryKeys.comments.replies(postId, parentCommentId)
      : queryKeys.comments.byPost(postId),
    queryFn: ({ signal }) =>
      commentService.getComments(
        {
          target_type: 'POST',
          target_id: postId,
          parent_comment_id: parentCommentId,
          limit: 50,
        },
        { signal }
      ),
    enabled: Number.isFinite(postId) && postId > 0,
  })
}

export function useInfinitePostCommentsQuery(
  postId: number,
  parentId?: number,
  enabled = true,
  sort: 'newest' | 'oldest' = 'newest'
) {
  return useInfiniteQuery({
    queryKey: parentId
      ? queryKeys.comments.replies(postId, parentId, { infinite: true, sort })
      : queryKeys.comments.byPost(postId, { infinite: true, sort }),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      commentService.getComments(
        { post_id: postId, parent_id: parentId, cursor: pageParam, limit: 20, sort },
        { signal }
      ),
    getNextPageParam: (last) => getNextCursor(last.pagination),
    enabled: enabled && postId > 0,
  })
}

export function useCreateCommentMutation(postId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCommentRequest) => commentService.createComment(payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.byPostPrefix(postId),
      })
      if (variables.parent_comment_id) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.comments.repliesPrefix(postId, variables.parent_comment_id),
        })
      }
      queryClient.setQueryData<PostResponseDto>(queryKeys.posts.detail(postId), (prev) =>
        prev ? { ...prev, comment_count: (prev.comment_count ?? 0) + 1 } : prev
      )
    },
  })
}

export function useUpdateCommentMutation(postId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ commentId, payload }: { commentId: number; payload: UpdateCommentRequest }) =>
      commentService.updateComment(commentId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.byPostPrefix(postId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.repliesPrefix(postId),
      })
    },
  })
}

export function useDeleteCommentMutation(postId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: number) => commentService.deleteComment(commentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.byPostPrefix(postId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.repliesPrefix(postId),
      })
      queryClient.setQueryData<PostResponseDto>(queryKeys.posts.detail(postId), (prev) =>
        prev ? { ...prev, comment_count: Math.max(0, (prev.comment_count ?? 1) - 1) } : prev
      )
    },
  })
}

export function useCommentContextQuery(commentId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.comments.context(commentId),
    queryFn: ({ signal }) => commentService.getCommentContext(commentId, { signal }),
    enabled: enabled && Number.isFinite(commentId) && commentId > 0,
  })
}
