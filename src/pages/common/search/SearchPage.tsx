import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  Container,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { SuggestedSearch } from '@/components/shared/topbar/SuggestedSearch'
import {
  useInfiniteSearchQuery,
  useRecordSearchMutation,
  type SearchType,
} from '@/queries/useSocialListsQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { LoadMore } from '@/components/social/LoadMore'
import { SearchResultItemCard } from './SearchResultItemCard'
import { SearchHistorySection } from './SearchHistorySection'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { useDebounceValue } from '@/hooks/useDebounce'
import { normalizeSearchQuery } from '@/utils/vietnamese-search'

const TYPES: SearchType[] = ['ALL', 'USER', 'POST', 'QUESTION', 'SESSION', 'SUBJECT']

function SearchBox({
  keyword,
  type,
  onSearch,
  onChange,
}: Readonly<{
  type: SearchType
  keyword: string
  onSearch: (value: string) => void
  onChange: (value: string) => void
}>) {
  const { t } = useTranslation()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(normalizeSearchQuery(keyword))
  }

  return (
    <Box component="form" onSubmit={submit} noValidate>
      <Group gap="xs" align="flex-start" wrap="nowrap">
        <SuggestedSearch
          type={type}
          value={keyword}
          onChange={onChange}
          label={t('search.placeholder')}
        />
        <Button type="submit" color="brand">
          {t('social.searchSubmit')}
        </Button>
      </Group>
    </Box>
  )
}

export default function SearchPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const urlKeyword = params.get('q') ?? ''
  const [inputValue, setInputValue] = useState(urlKeyword)
  const lastSyncedUrlRef = useRef(urlKeyword)
  const type = TYPES.find((value) => value === params.get('type')) ?? 'ALL'
  const debounced = useDebounceValue(inputValue, 300)
  const normalizedDebounced = normalizeSearchQuery(debounced)
  const query = useInfiniteSearchQuery(normalizedDebounced, type)
  const record = useRecordSearchMutation()
  const items = query.data?.pages.flatMap((page) => page.items ?? []) ?? []

  useEffect(() => {
    if (urlKeyword !== lastSyncedUrlRef.current) {
      lastSyncedUrlRef.current = urlKeyword
      setInputValue(urlKeyword)
    }
  }, [urlKeyword])

  useEffect(() => {
    if (normalizedDebounced === lastSyncedUrlRef.current) return
    lastSyncedUrlRef.current = normalizedDebounced
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (normalizedDebounced) next.set('q', normalizedDebounced)
        else next.delete('q')
        return next
      },
      { replace: true }
    )
  }, [normalizedDebounced, setParams])

  function submitSearch(value: string) {
    const normalized = normalizeSearchQuery(value)
    lastSyncedUrlRef.current = normalized
    setInputValue(normalized)
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (normalized) next.set('q', normalized)
        else next.delete('q')
        return next
      },
      { replace: false }
    )
    if (normalized.length >= 2) {
      record.mutate(normalized, {
        onError: (error) => toast.error(getApiError(error, t('zone2.actionError'))),
      })
    }
  }

  return (
    <Container size="md" px={0}>
      <Stack component="section" gap="md">
        <Box component="header">
          <Stack gap={4}>
            <Title order={1} size="h2">
              {t('search.title')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('social.searchSubtitle')}
            </Text>
          </Stack>
        </Box>

        <SearchBox
          type={type}
          keyword={inputValue}
          onChange={setInputValue}
          onSearch={submitSearch}
        />

        <ScrollArea type="auto" offsetScrollbars={false}>
          <Group component="nav" aria-label={t('search.title')} gap="xs" wrap="nowrap">
            {TYPES.map((value) => (
              <Button
                key={value}
                size="sm"
                variant={type === value ? 'light' : 'subtle'}
                color={type === value ? 'brand' : 'neutral'}
                aria-pressed={type === value}
                onClick={() =>
                  setParams((previous) => {
                    const next = new URLSearchParams(previous)
                    next.set('type', value)
                    return next
                  })
                }
              >
                {value === 'SESSION'
                  ? t('social.searchSession')
                  : value === 'SUBJECT'
                    ? t('social.searchSubject')
                    : t(
                        `search.filter_${value === 'ALL' ? 'all' : value === 'USER' ? 'users' : value === 'POST' ? 'posts' : 'questions'}`
                      )}
              </Button>
            ))}
          </Group>
        </ScrollArea>

        {!inputValue.trim() ? (
          <SearchHistorySection onSelectKeyword={submitSearch} />
        ) : (
          <Stack gap="sm">
            {query.isPending || (query.isError && !query.data) ? (
              <QueryFeedback
                pending={query.isPending}
                error={query.error}
                onRetry={query.refetch}
              />
            ) : null}
            {query.isSuccess && items.length === 0 ? (
              <Paper withBorder p="lg">
                <Text size="sm" c="dimmed" ta="center">
                  {t('search.empty_results')}
                </Text>
              </Paper>
            ) : null}
            {items.length > 0 ? (
              <Text size="sm" c="dimmed">
                {t('social.results', {
                  count: items.length,
                  total: query.data?.pages[0]?.total_hits ?? items.length,
                })}
              </Text>
            ) : null}
            {items.map((item) => (
              <SearchResultItemCard
                key={`${item.type}-${item.user?.user_id ?? item.post?.post_id ?? item.question?.question_id ?? item.session?.session_id ?? item.subject?.subject_id}`}
                item={item}
              />
            ))}
            <LoadMore query={query} />
          </Stack>
        )}
      </Stack>
    </Container>
  )
}
