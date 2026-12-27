import { describe, expect, it } from 'vitest'
import {
  createVietnameseMatcher,
  foldVietnamese,
  matchesVietnamese,
  normalizeSearchQuery,
  vietnameseOptionsFilter,
} from './vietnamese-search'

describe('vietnamese-search utilities', () => {
  it('normalizeSearchQuery converts NFD to NFC and trims whitespace', () => {
    const nfd = '  Gia\u0309i ti\u0301ch 1  '
    const normalized = normalizeSearchQuery(nfd)
    expect(normalized).toBe('Giải tích 1')
    expect(normalized).toBe('Giải tích 1'.normalize('NFC'))
  })

  it('foldVietnamese strips diacritics, folds đ/Đ to d, and lowercases', () => {
    expect(foldVietnamese('Giải tích 1')).toBe('giai tich 1')
    expect(foldVietnamese('Đại số tuyến tính')).toBe('dai so tuyen tinh')
    expect(foldVietnamese('Nguyễn Đức Đạt')).toBe('nguyen duc dat')
    expect(foldVietnamese('ĐƯỜNG ĐỜI')).toBe('duong doi')
  })

  it('matchesVietnamese matches accented, unaccented, đ/Đ, and NFD inputs', () => {
    expect(matchesVietnamese('Giải tích 1', 'giai tich')).toBe(true)
    expect(matchesVietnamese('Đại số tuyến tính', 'dai so')).toBe(true)
    expect(matchesVietnamese('Nguyễn Đức Anh', 'duc anh')).toBe(true)
    expect(matchesVietnamese('Giải tích 1', 'Gia\u0309i ti\u0301ch')).toBe(true)
    expect(matchesVietnamese('Giải tích 1', '   ')).toBe(true)
    expect(matchesVietnamese(null, 'giai tich')).toBe(false)
    expect(matchesVietnamese('Giải tích 1', 'vật lý')).toBe(false)
  })

  it('createVietnameseMatcher folds query once and matches accented/unaccented targets', () => {
    const matchAll = createVietnameseMatcher('   ')
    expect(matchAll(null)).toBe(true)
    expect(matchAll('Bất kỳ')).toBe(true)

    const matchGiaiTich = createVietnameseMatcher('giải tích')
    expect(matchGiaiTich('MI1110 · Giải tích 1')).toBe(true)
    expect(matchGiaiTich('Giai tich 2')).toBe(true)
    expect(matchGiaiTich('Đại số')).toBe(false)
    expect(matchGiaiTich(undefined)).toBe(false)

    const matchD = createVietnameseMatcher('đại số')
    expect(matchD('DAI SO TUYEN TINH')).toBe(true)
  })

  it('vietnameseOptionsFilter filters flat and grouped options with limit', () => {
    const flat = [
      { value: '1', label: 'MI1110 · Giải tích 1' },
      { value: '2', label: 'MI1140 · Đại số' },
      { value: '3', label: 'IT4409 · Công nghệ Web' },
    ]
    expect(vietnameseOptionsFilter({ options: flat, search: 'dai so', limit: 10 })).toEqual([
      { value: '2', label: 'MI1140 · Đại số' },
    ])
    expect(vietnameseOptionsFilter({ options: flat, search: 'giai tich', limit: 10 })).toEqual([
      { value: '1', label: 'MI1110 · Giải tích 1' },
    ])

    const grouped = [
      {
        group: 'Toán',
        items: [
          { value: '1', label: 'Giải tích 1' },
          { value: '2', label: 'Giải tích 2' },
        ],
      },
      {
        group: 'CNTT',
        items: [{ value: '3', label: 'Đồ án tốt nghiệp' }],
      },
    ]
    expect(vietnameseOptionsFilter({ options: grouped, search: 'do an', limit: 10 })).toEqual([
      {
        group: 'CNTT',
        items: [{ value: '3', label: 'Đồ án tốt nghiệp' }],
      },
    ])
    expect(vietnameseOptionsFilter({ options: grouped, search: 'giai tich', limit: 1 })).toEqual([
      {
        group: 'Toán',
        items: [{ value: '1', label: 'Giải tích 1' }],
      },
    ])
  })
})
