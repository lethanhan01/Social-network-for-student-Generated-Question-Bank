import { formatDate, formatTime, toDateInput, todayInput } from '@/utils/date'
import type { MessageDto } from '@/types'

const GROUP_WINDOW_MS = 5 * 60 * 1000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

const EMOJI_TOKEN_RE =
  /^(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|\p{Regional_Indicator}{2})$/u

const GRAPHEME_SEGMENTER =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null

export type BubbleGroupPosition = 'single' | 'first' | 'middle' | 'last'

export function normalizeAvatarUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function isSameLocalDay(isoA?: string, isoB?: string): boolean {
  if (!isoA || !isoB) return false
  const dayA = toDateInput(isoA)
  const dayB = toDateInput(isoB)
  return Boolean(dayA && dayB && dayA === dayB)
}

export function formatDateDividerLabel(
  iso: string | undefined,
  labels: { today: string; yesterday: string },
  refDays?: { today: string; yesterday: string }
): string | null {
  if (!iso) return null
  const msgDay = toDateInput(iso)
  if (!msgDay) return null
  const today = refDays?.today ?? todayInput()
  if (msgDay === today) return labels.today
  const yesterday = refDays?.yesterday ?? toDateInput(new Date(Date.now() - ONE_DAY_MS))
  if (msgDay === yesterday) return labels.yesterday
  return formatDate(iso)
}

export function formatChatShortTime(iso?: string): string {
  if (!iso) return ''
  const msgDay = toDateInput(iso)
  if (!msgDay) return ''
  const today = todayInput()
  if (msgDay === today) {
    return formatTime(iso)
  }
  const [msgYear, msgMonth, msgDate] = msgDay.split('-')
  const [todayYear] = today.split('-')
  if (msgYear === todayYear) {
    return `${msgDate}/${msgMonth}`
  }
  return `${msgDate}/${msgMonth}/${msgYear.slice(-2)}`
}

export function shouldGroupMessages(prev: MessageDto | undefined, curr: MessageDto): boolean {
  if (!prev) return false
  if (prev.revoked || curr.revoked) return false
  if (prev.sender_id == null || curr.sender_id == null) return false
  if (Number(prev.sender_id) !== Number(curr.sender_id)) return false
  if (!isSameLocalDay(prev.created_at, curr.created_at)) return false
  const prevMs = prev.created_at ? Date.parse(prev.created_at) : Number.NaN
  const currMs = curr.created_at ? Date.parse(curr.created_at) : Number.NaN
  if (Number.isNaN(prevMs) || Number.isNaN(currMs)) return true
  return Math.abs(currMs - prevMs) <= GROUP_WINDOW_MS
}

export function getBubbleGroupPosition(
  groupedWithPrev: boolean,
  groupedWithNext: boolean
): BubbleGroupPosition {
  if (groupedWithPrev && groupedWithNext) return 'middle'
  if (groupedWithPrev) return 'last'
  if (groupedWithNext) return 'first'
  return 'single'
}

export function isEmojiOnlyMessage(
  content?: string | null,
  hasMedia?: boolean,
  hasReply?: boolean
): boolean {
  if (hasMedia || hasReply || !content) return false
  const trimmed = content.trim()
  if (!trimmed) return false
  const compact = trimmed.replace(/\s+/g, '')
  if (!compact) return false

  const tokens = GRAPHEME_SEGMENTER
    ? Array.from(GRAPHEME_SEGMENTER.segment(compact), (s) => s.segment)
    : Array.from(compact)

  if (tokens.length < 1 || tokens.length > 3) return false
  return tokens.every((token) => EMOJI_TOKEN_RE.test(token))
}
