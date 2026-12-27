import type { ComboboxItem, ComboboxParsedItem, ComboboxParsedItemGroup, OptionsFilter } from '@mantine/core'

export function normalizeSearchQuery(value: string): string {
  return value.normalize('NFC').trim()
}

export function foldVietnamese(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
}

export function createVietnameseMatcher(
  query: string
): (text: string | null | undefined) => boolean {
  const normalizedQuery = foldVietnamese(query.trim())
  if (!normalizedQuery) return () => true
  return (text) => Boolean(text && foldVietnamese(text).includes(normalizedQuery))
}

export function matchesVietnamese(text: string | null | undefined, query: string): boolean {
  const normalizedQuery = foldVietnamese(query.trim())
  if (!normalizedQuery) return true
  return Boolean(text && foldVietnamese(text).includes(normalizedQuery))
}

function isOptionsGroup(item: ComboboxParsedItem): item is ComboboxParsedItemGroup {
  return 'items' in item
}

function filterOptionsWithParsedSearch(
  options: ComboboxParsedItem[],
  parsedSearch: string,
  limit: number
): ComboboxParsedItem[] {
  const result: ComboboxParsedItem[] = []
  for (const item of options) {
    if (result.length === limit) return result
    if (isOptionsGroup(item)) {
      const filteredItems = filterOptionsWithParsedSearch(
        item.items,
        parsedSearch,
        limit - result.length
      ) as ComboboxItem[]
      if (filteredItems.length > 0) {
        result.push({ group: item.group, items: filteredItems })
      }
    } else if (!parsedSearch || foldVietnamese(item.label).includes(parsedSearch)) {
      result.push(item)
    }
  }
  return result
}

export const vietnameseOptionsFilter: OptionsFilter = ({ options, search, limit }) => {
  const parsedSearch = foldVietnamese(search.trim())
  return filterOptionsWithParsedSearch(options, parsedSearch, limit)
}
