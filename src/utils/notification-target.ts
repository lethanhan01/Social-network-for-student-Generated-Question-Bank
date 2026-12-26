import type { NotificationTargetDto } from '@/types'

export interface NotificationPathOptions {
  isTeacher?: boolean
  commentId?: number
}

function isSafeInternalPath(url?: string): url is string {
  return Boolean(url && url.startsWith('/') && !url.startsWith('//'))
}

function isPositiveSafeInt(value?: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function notificationPath(
  target?: NotificationTargetDto,
  options?: NotificationPathOptions
): string | null {
  const id = target?.target_id
  if (!isPositiveSafeInt(id)) {
    return isSafeInternalPath(target?.url) ? target.url : null
  }

  switch (target?.type) {
    case 'POST':
      return isPositiveSafeInt(options?.commentId)
        ? `/posts/${id}?commentId=${options.commentId}`
        : `/posts/${id}`
    case 'USER':
      return `/profile/${id}`
    case 'CONVERSATION':
      return `/messages?conversation=${id}`
    case 'BADGE':
      return '/profile'
    case 'SESSION':
      return options?.isTeacher ? `/teacher/reviews?session=${id}` : `/student/practice/${id}`
    case 'QUESTION':
      return options?.isTeacher ? null : `/student/questions/${id}/analytics`
    default:
      return isSafeInternalPath(target?.url) ? target.url : null
  }
}
