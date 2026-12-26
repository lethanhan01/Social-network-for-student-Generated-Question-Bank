import { describe, expect, it } from 'vitest'
import {
  formatChatShortTime,
  formatDateDividerLabel,
  getBubbleGroupPosition,
  isEmojiOnlyMessage,
  isSameLocalDay,
  normalizeAvatarUrl,
  shouldGroupMessages,
} from './chat-utils'

describe('chat-utils', () => {
  it('normalizes empty, whitespace, and nullish avatar URLs to undefined', () => {
    expect(normalizeAvatarUrl(undefined)).toBeUndefined()
    expect(normalizeAvatarUrl(null)).toBeUndefined()
    expect(normalizeAvatarUrl('')).toBeUndefined()
    expect(normalizeAvatarUrl('   ')).toBeUndefined()
    expect(normalizeAvatarUrl(' https://cdn.example.com/a.png ')).toBe(
      'https://cdn.example.com/a.png'
    )
  })

  it('compares local UTC+7 calendar days correctly', () => {
    // 2026-12-19 23:30 UTC+7 === 2026-12-19T16:30:00Z
    // 2026-12-20 00:15 UTC+7 === 2026-12-19T17:15:00Z
    expect(isSameLocalDay('2026-12-19T16:30:00Z', '2026-12-19T16:45:00Z')).toBe(true)
    expect(isSameLocalDay('2026-12-19T16:30:00Z', '2026-12-19T17:15:00Z')).toBe(false)
    expect(isSameLocalDay(undefined, '2026-12-19T16:30:00Z')).toBe(false)
  })

  it('formats date divider labels for today, yesterday, and older dates', () => {
    const labels = { today: 'Hôm nay', yesterday: 'Hôm qua' }
    const nowIso = new Date().toISOString()
    const yesterdayIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    expect(formatDateDividerLabel(nowIso, labels)).toBe('Hôm nay')
    expect(formatDateDividerLabel(yesterdayIso, labels)).toBe('Hôm qua')
    expect(formatDateDividerLabel('2025-05-10T05:00:00Z', labels)).toMatch(/10\/05\/2025/)
    expect(formatDateDividerLabel(undefined, labels)).toBeNull()
  })

  it('formats compact sidebar timestamps', () => {
    const nowIso = new Date().toISOString()
    expect(formatChatShortTime(nowIso)).toMatch(/^\d{2}:\d{2}$/)
    expect(formatChatShortTime('2024-03-08T05:00:00Z')).toBe('08/03/24')
    expect(formatChatShortTime(undefined)).toBe('')
  })

  it('groups consecutive messages from the same sender within 5 minutes', () => {
    const base = { message_id: 1, sender_id: 10, created_at: '2026-12-19T10:00:00Z' }
    const within5m = { message_id: 2, sender_id: 10, created_at: '2026-12-19T10:04:59Z' }
    const after5m = { message_id: 3, sender_id: 10, created_at: '2026-12-19T10:06:00Z' }
    const otherSender = { message_id: 4, sender_id: 11, created_at: '2026-12-19T10:01:00Z' }
    const revokedMsg = {
      message_id: 5,
      sender_id: 10,
      created_at: '2026-12-19T10:01:00Z',
      revoked: true,
    }

    expect(shouldGroupMessages(undefined, base)).toBe(false)
    expect(shouldGroupMessages(base, within5m)).toBe(true)
    expect(shouldGroupMessages(base, after5m)).toBe(false)
    expect(shouldGroupMessages(base, otherSender)).toBe(false)
    expect(shouldGroupMessages(base, revokedMsg)).toBe(false)
  })

  it('computes bubble group positions accurately', () => {
    expect(getBubbleGroupPosition(false, false)).toBe('single')
    expect(getBubbleGroupPosition(false, true)).toBe('first')
    expect(getBubbleGroupPosition(true, true)).toBe('middle')
    expect(getBubbleGroupPosition(true, false)).toBe('last')
  })

  it('detects 1-3 emoji-only messages without media or reply', () => {
    expect(isEmojiOnlyMessage('😀')).toBe(true)
    expect(isEmojiOnlyMessage('👍 🔥')).toBe(true)
    expect(isEmojiOnlyMessage('😀😂😍')).toBe(true)
    expect(isEmojiOnlyMessage('😀😂😍🔥')).toBe(false)
    expect(isEmojiOnlyMessage('alo 😀')).toBe(false)
    expect(isEmojiOnlyMessage('123')).toBe(false)
    expect(isEmojiOnlyMessage('😀', true, false)).toBe(false)
    expect(isEmojiOnlyMessage('😀', false, true)).toBe(false)
  })
})
