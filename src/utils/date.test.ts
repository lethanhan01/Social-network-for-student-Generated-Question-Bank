import { describe, expect, it } from 'vitest'
import i18n from '@/lib/i18n'
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatTime,
  localDateTimeInputToIso,
  msUntilNextSaturday,
  splitDurationDaysHours,
  toDateInput,
  toDateTimeLocalInput,
} from './date'

describe('msUntilNextSaturday', () => {
  it('counts down from a Sunday to the next Saturday midnight in Vietnam time', () => {
    // Chủ Nhật 25/10/2026 10:00 (UTC+7)
    const ms = msUntilNextSaturday(new Date('2026-10-25T03:00:00Z'))
    expect(splitDurationDaysHours(ms)).toEqual({ days: 5, hours: 14 })
  })

  it('returns 0 during Saturday', () => {
    expect(msUntilNextSaturday(new Date('2026-10-31T01:00:00Z'))).toBe(0)
  })

  it('uses the Vietnam calendar day instead of UTC', () => {
    // 17:30Z Thứ Sáu = 00:30 Thứ Bảy giờ Việt Nam
    expect(msUntilNextSaturday(new Date('2026-10-30T17:30:00Z'))).toBe(0)
    // 16:30Z Thứ Sáu = 23:30 Thứ Sáu giờ Việt Nam → còn 30 phút
    expect(msUntilNextSaturday(new Date('2026-10-30T16:30:00Z'))).toBe(30 * 60 * 1000)
  })
})

describe('localDateTimeInputToIso', () => {
  it('converts a valid Vietnam local datetime to ISO', () => {
    expect(localDateTimeInputToIso('2026-07-27T02:27')).toBe('2026-07-26T19:27:00.000Z')
  })

  it.each(['', '2026-07-27T', '2026-07-27T24:00', '2026-02-30T10:00', 'not-a-date'])(
    'returns an empty value for invalid input %p',
    (value) => {
      expect(localDateTimeInputToIso(value)).toBe('')
    },
  )
})

describe('formatRelativeTime', () => {
  const now = new Date('2026-10-25T10:00:00Z')

  it('formats seconds, minutes, hours, and days relative to now', () => {
    expect(formatRelativeTime(new Date('2026-10-25T09:59:30Z'), now)).toBe('Vừa xong')
    expect(formatRelativeTime(new Date('2026-10-25T09:55:00Z'), now)).toBe('5 phút trước')
    expect(formatRelativeTime(new Date('2026-10-25T07:00:00Z'), now)).toBe('3 giờ trước')
    expect(formatRelativeTime(new Date('2026-10-23T10:00:00Z'), now)).toBe('2 ngày trước')
  })

  it('falls back to formatted date for timestamps >= 7 days old or in the future', () => {
    const oldDate = new Date('2026-10-10T10:00:00Z')
    const futureDate = new Date('2026-10-26T10:00:00Z')
    expect(formatRelativeTime(oldDate, now)).toBe(formatDate(oldDate))
    expect(formatRelativeTime(futureDate, now)).toBe(formatDate(futureDate))
  })

  it('handles missing and invalid values safely', () => {
    expect(formatRelativeTime(null, now)).toBe(formatDate(null))
    expect(formatRelativeTime('not-a-date', now)).toBe(formatDate('not-a-date'))
  })
})

describe('cached Intl date formatters', () => {
  it('formats consistently across repeated calls and vi/ja locale switches', async () => {
    const iso = '2026-10-25T03:05:00Z' // 10:05 UTC+7
    const prevLang = i18n.language
    try {
      await i18n.changeLanguage('vi')
      expect(formatDate(iso)).toBe('25/10/2026')
      expect(formatDate(iso)).toBe('25/10/2026')
      expect(formatTime(iso)).toBe('10:05')
      expect(formatDateTime(iso)).toContain('25/10/2026')
      expect(toDateInput(iso)).toBe('2026-10-25')
      expect(toDateTimeLocalInput(iso)).toBe('2026-10-25T10:05')

      await i18n.changeLanguage('ja')
      expect(formatDate(iso)).toBe('2026/10/25')
      expect(formatTime(iso)).toBe('10:05')
    } finally {
      await i18n.changeLanguage(prevLang)
    }
  })
})
