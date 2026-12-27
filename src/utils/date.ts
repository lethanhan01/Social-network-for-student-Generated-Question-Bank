import i18n from '@/lib/i18n'

const TIME_ZONE = 'Asia/Ho_Chi_Minh'
const intlDateTimeCache = new Map<string, Intl.DateTimeFormat>()

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
}

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}

const TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
}

const DATE_INPUT_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}

const DATE_TIME_LOCAL_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}

function getDateTimeFormatter(
  locale: string,
  key: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const cacheKey = `${locale}|${key}`
  const cached = intlDateTimeCache.get(cacheKey)
  if (cached) return cached
  const created = new Intl.DateTimeFormat(locale, options)
  intlDateTimeCache.set(cacheKey, created)
  return created
}

function getIntlLocale(): string {
  return i18n.language === 'ja' ? 'ja-JP' : 'vi-VN'
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return i18n.t('common:date.notAvailable')
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return i18n.t('common:date.invalid')
  return getDateTimeFormatter(getIntlLocale(), 'date', DATE_OPTIONS).format(date)
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return i18n.t('common:date.notAvailable')
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return i18n.t('common:date.invalid')
  return getDateTimeFormatter(getIntlLocale(), 'datetime', DATE_TIME_OPTIONS).format(date)
}

export function formatTime(value?: string | Date | null): string {
  if (!value) return i18n.t('common:date.notAvailable')
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return i18n.t('common:date.invalid')
  return getDateTimeFormatter(getIntlLocale(), 'time', TIME_OPTIONS).format(date)
}

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const WEEK_MS = 7 * DAY_MS

export function formatRelativeTime(
  value?: string | Date | null,
  now: Date = new Date()
): string {
  if (!value) return i18n.t('common:date.notAvailable')
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return i18n.t('common:date.invalid')

  const diffMs = now.getTime() - date.getTime()
  if (diffMs < 0 || diffMs >= WEEK_MS) return formatDate(date)
  if (diffMs < MINUTE_MS) return i18n.t('common:notification.time.justNow')
  if (diffMs < HOUR_MS) {
    return i18n.t('common:notification.time.minutesAgo', {
      count: Math.floor(diffMs / MINUTE_MS),
    })
  }
  if (diffMs < DAY_MS) {
    return i18n.t('common:notification.time.hoursAgo', {
      count: Math.floor(diffMs / HOUR_MS),
    })
  }
  return i18n.t('common:notification.time.daysAgo', {
    count: Math.floor(diffMs / DAY_MS),
  })
}

export function toDateInput(value?: string | Date | null): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return getDateTimeFormatter('en-CA', 'dateInput', DATE_INPUT_OPTIONS).format(date)
}

export function toDateTimeLocalInput(value?: string | Date | null): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = getDateTimeFormatter(
    'en-CA',
    'dateTimeLocal',
    DATE_TIME_LOCAL_OPTIONS
  ).formatToParts(date)
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`
}

export function localDateTimeInputToIso(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return ''

  const [, yearValue, monthValue, dayValue, hourValue, minuteValue] = match
  const year = Number(yearValue)
  const month = Number(monthValue)
  const day = Number(dayValue)
  const hour = Number(hourValue)
  const minute = Number(minuteValue)
  const localDate = new Date(Date.UTC(year, month - 1, day, hour, minute))

  if (
    localDate.getUTCFullYear() !== year ||
    localDate.getUTCMonth() !== month - 1 ||
    localDate.getUTCDate() !== day ||
    localDate.getUTCHours() !== hour ||
    localDate.getUTCMinutes() !== minute
  ) {
    return ''
  }

  return new Date(localDate.getTime() - 7 * 60 * 60 * 1000).toISOString()
}

export function startOfLocalDayIso(dateInput: string): string {
  return new Date(`${dateInput}T00:00:00+07:00`).toISOString()
}

export function endOfLocalDayIso(dateInput: string): string {
  return new Date(`${dateInput}T23:59:59.999+07:00`).toISOString()
}

export function todayInput(): string {
  return toDateInput(new Date())
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const SATURDAY = 6

/**
 * Thời gian còn lại (ms) tới 00:00 Thứ Bảy kế tiếp theo giờ Asia/Ho_Chi_Minh.
 * Trả về 0 nếu hiện tại đã là Thứ Bảy.
 */
export function msUntilNextSaturday(now: Date): number {
  const vnWallClock = new Date(now.getTime() + VN_OFFSET_MS)
  const weekday = vnWallClock.getUTCDay()
  if (weekday === SATURDAY) return 0
  const daysAhead = (SATURDAY - weekday + 7) % 7
  const nextSaturdayMidnight = Date.UTC(
    vnWallClock.getUTCFullYear(),
    vnWallClock.getUTCMonth(),
    vnWallClock.getUTCDate() + daysAhead
  )
  return nextSaturdayMidnight - vnWallClock.getTime()
}

export function splitDurationDaysHours(ms: number): { days: number; hours: number } {
  const totalHours = Math.floor(Math.max(ms, 0) / (60 * 60 * 1000))
  return { days: Math.floor(totalHours / 24), hours: totalHours % 24 }
}

export function monthStart(): string {
  const now = new Date()
  return toDateInput(new Date(now.getFullYear(), now.getMonth(), 1))
}
