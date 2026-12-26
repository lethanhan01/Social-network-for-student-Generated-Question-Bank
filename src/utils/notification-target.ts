import type { NotificationTargetDto } from '@/types'

export interface NotificationPathOptions {
  isTeacher?: boolean
  commentId?: number
}

function isSafeInternalPath(url?: string): url is string {
  return Boolean(url && url.startsWith('/') && !url.startsWith('//'))
}

export function notificationPath(
  target?: NotificationTargetDto,
  options?: NotificationPathOptions
): string | null {
  const id = target?.target_id
  const validId = Boolean(id && Number.isSafeInteger(id) && id > 0)

  if (validId && id) {
    switch (target?.type) {
      case 'POST': {
        const cid = options?.commentId
        if (cid && Number.isSafeInteger(cid) && cid > 0) {
          return `/posts/${id}?commentId=${cid}`
        }
        return `/posts/${id}`
      }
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
        break
    }
  }

  return isSafeInternalPath(target?.url) ? target.url : null
}
