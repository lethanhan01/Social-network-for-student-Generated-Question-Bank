import { describe, it, expect } from 'vitest'
import { notificationPath } from './notification-target'

describe('notificationPath', () => {
  it('maps POST targets with optional commentId deep-link', () => {
    expect(notificationPath({ type: 'POST', target_id: 12 })).toBe('/posts/12')
    expect(notificationPath({ type: 'POST', target_id: 12 }, { commentId: 45 })).toBe(
      '/posts/12?commentId=45'
    )
    expect(notificationPath({ type: 'POST', target_id: 12 }, { commentId: 0 })).toBe('/posts/12')
  })

  it('maps USER, CONVERSATION, BADGE, QUESTION, and role-aware SESSION targets', () => {
    expect(notificationPath({ type: 'USER', target_id: 5 })).toBe('/profile/5')
    expect(notificationPath({ type: 'CONVERSATION', target_id: 9 })).toBe('/messages?conversation=9')
    expect(notificationPath({ type: 'BADGE', target_id: 3 })).toBe('/profile')
    expect(notificationPath({ type: 'QUESTION', target_id: 88 })).toBe(
      '/student/questions/88/analytics'
    )
    expect(notificationPath({ type: 'QUESTION', target_id: 88 }, { isTeacher: true })).toBeNull()
    expect(notificationPath({ type: 'SESSION', target_id: 33 })).toBe('/student/practice/33')
    expect(notificationPath({ type: 'SESSION', target_id: 33 }, { isTeacher: true })).toBe(
      '/teacher/reviews?session=33'
    )
  })

  it('falls back to safe internal relative target.url and rejects external or protocol-relative URLs', () => {
    expect(notificationPath({ url: '/student/gamification/minigames' })).toBe(
      '/student/gamification/minigames'
    )
    expect(notificationPath({ url: '//evil.example.com/phish' })).toBeNull()
    expect(notificationPath({ url: 'https://evil.example.com/phish' })).toBeNull()
    expect(notificationPath(undefined)).toBeNull()
  })
})

