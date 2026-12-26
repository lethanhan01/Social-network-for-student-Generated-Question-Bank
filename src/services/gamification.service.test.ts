import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from './api'
import { gamificationService } from './gamification.service'

vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api')
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
    },
  }
})

describe('gamificationService Game 5 & leaderboard search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls GET /games/leaderboard/search with query params', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { code: '1000', message: 'ok', data: { entries: [], after: 'next' } },
    })

    const res = await gamificationService.searchLeaderboard({
      q: 'minh',
      period: 'WEEKLY',
      subject_id: 5,
    })

    expect(api.get).toHaveBeenCalledWith('/games/leaderboard/search', {
      params: { q: 'minh', period: 'WEEKLY', subject_id: 5 },
      signal: undefined,
    })
    expect(res).toEqual({ entries: [], after: 'next' })
  })

  it('calls all 5 Game 5 error-reports endpoints with canonical paths', async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: { code: '1000', message: 'ok', data: { items: [], has_more: false } } })
      .mockResolvedValueOnce({ data: { code: '1000', message: 'ok', data: { question_id: 42, reports: [] } } })
      .mockResolvedValueOnce({ data: { code: '1000', message: 'ok', data: { items: [], has_more: false } } })
      .mockResolvedValueOnce({ data: { code: '1000', message: 'ok', data: { pending: 2, confirmed: 1, rejected: 0 } } })
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { code: '1000', message: 'ok', data: 'reviewed' },
    })

    await gamificationService.getErrorReportGroups({ status: 'PENDING', page: 0 })
    await gamificationService.getErrorReportDetail(42)
    await gamificationService.getMyErrorReports({ page: 1 })
    const counts = await gamificationService.getErrorReportCounts()
    const result = await gamificationService.reviewErrorReport(42, {
      report_key: 'rk-1',
      confirmed: true,
      notes: 'verified',
    })

    expect(api.get).toHaveBeenNthCalledWith(1, '/games/error-reports', {
      params: { status: 'PENDING', page: 0 },
      signal: undefined,
    })
    expect(api.get).toHaveBeenNthCalledWith(2, '/games/error-reports/42', { signal: undefined })
    expect(api.get).toHaveBeenNthCalledWith(3, '/games/error-reports/mine', {
      params: { page: 1 },
      signal: undefined,
    })
    expect(api.get).toHaveBeenNthCalledWith(4, '/games/error-reports/counts', {
      signal: undefined,
    })
    expect(api.post).toHaveBeenCalledWith('/games/error-reports/42/review', {
      report_key: 'rk-1',
      confirmed: true,
      notes: 'verified',
    })
    expect(counts).toEqual({ pending: 2, confirmed: 1, rejected: 0 })
    expect(result).toBe('reviewed')
  })
})
