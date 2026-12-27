import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  CloseButton,
  Container,
  Grid,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'
import { CheckInCard } from '@/components/gamification/CheckInCard'
import { LeaderboardTable } from '@/components/gamification/LeaderboardTable'
import { MyRankCard } from '@/components/gamification/MyRankCard'
import {
  useLeaderboardQuery,
  useLeaderboardSearchQuery,
  useSubjectListQuery,
  type LeaderboardPeriod,
} from '@/queries/useGamificationQuery'
import { getApiError } from '@/lib/api-error'
import type { LeaderboardEntryDto } from '@/types'

const PERIODS: readonly LeaderboardPeriod[] = ['WEEKLY', 'MONTHLY', 'ALL_TIME']

function parsePeriod(value: string | null): LeaderboardPeriod {
  return PERIODS.find((period) => period === value) ?? 'WEEKLY'
}

interface SearchCursorState {
  key: string
  after?: string
  accumulated: LeaderboardEntryDto[]
}

function mergeLeaderboardEntries(
  previous: LeaderboardEntryDto[],
  incoming: LeaderboardEntryDto[]
): LeaderboardEntryDto[] {
  if (previous.length === 0) return incoming
  if (incoming.length === 0) return previous
  const seen = new Set(previous.map((entry) => entry.user_id).filter((id) => id != null))
  const uniqueIncoming = incoming.filter(
    (entry) => entry.user_id == null || !seen.has(entry.user_id)
  )
  return [...previous, ...uniqueIncoming]
}

export default function LeaderboardPage() {
  const { t } = useTranslation('gamification')
  const { t: tCommon } = useTranslation('common')
  const [searchParams, setSearchParams] = useSearchParams()
  const period = parsePeriod(searchParams.get('period'))

  const [search, setSearch] = useState('')
  const [debouncedSearch] = useDebouncedValue(search, 300)
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const [cursorState, setCursorState] = useState<SearchCursorState>({
    key: '',
    after: undefined,
    accumulated: [],
  })

  const trimmedQuery = search.trim() === '' ? '' : debouncedSearch.trim()
  const isSearching = trimmedQuery.length > 0
  const numericSubjectId = subjectId ? Number(subjectId) : undefined
  const searchKey = `${trimmedQuery}|${period}|${subjectId ?? ''}`
  const activeAfter = cursorState.key === searchKey ? cursorState.after : undefined
  const baseAccumulated = useMemo(
    () => (cursorState.key === searchKey ? cursorState.accumulated : []),
    [cursorState, searchKey]
  )

  const leaderboardQuery = useLeaderboardQuery(period)
  const subjectsQuery = useSubjectListQuery()
  const searchQuery = useLeaderboardSearchQuery(
    {
      q: trimmedQuery,
      period,
      subject_id: numericSubjectId,
      after: activeAfter,
    },
    isSearching
  )

  const subjectOptions = useMemo(
    () =>
      (subjectsQuery.data ?? [])
        .filter((subject): subject is typeof subject & { subject_id: number } =>
          subject.subject_id != null
        )
        .map((subject) => ({
          value: String(subject.subject_id),
          label: [subject.code, subject.name].filter(Boolean).join(' · '),
        })),
    [subjectsQuery.data]
  )

  const searchEntries = useMemo(
    () => mergeLeaderboardEntries(baseAccumulated, searchQuery.data?.entries ?? []),
    [baseAccumulated, searchQuery.data?.entries]
  )

  const nextCursor = searchQuery.data?.after

  function handlePeriodChange(value: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('period', value)
        return next
      },
      { replace: true }
    )
  }

  function handleClearSearch() {
    setSearch('')
    setCursorState({ key: '', after: undefined, accumulated: [] })
  }

  const periodOptions = PERIODS.map((value) => ({
    value,
    label: t(`leaderboard.period.${value}`),
  }))

  const tableEntries = isSearching ? searchEntries : (leaderboardQuery.data?.entries ?? [])
  const tableLoading = isSearching
    ? searchQuery.isLoading && baseAccumulated.length === 0
    : leaderboardQuery.isLoading
  const activeQuery = isSearching ? searchQuery : leaderboardQuery
  const tableError = activeQuery.isError
    ? getApiError(activeQuery.error, t('leaderboard.table.error'))
    : null

  return (
    <Container size="xl" py="md">
      <Stack gap="lg">
        <Box component="header">
          <Stack gap={4}>
            <Text size="xs" fw={600} tt="uppercase" c="brand">
              {t('eyebrow')}
            </Text>
            <Title order={1} size="h2">
              {t('leaderboard.title')}
            </Title>
            <Text size="sm" c="dimmed" maw={720}>
              {t('leaderboard.description')}
            </Text>
          </Stack>
        </Box>

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 4 }}>
            <Box component="aside">
              <Stack gap="md">
                <CheckInCard />
                <MyRankCard
                  myRank={leaderboardQuery.data?.my_rank}
                  loading={leaderboardQuery.isLoading}
                />
              </Stack>
            </Box>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Box component="section" aria-labelledby="leaderboard-heading">
              <Stack gap="md">
                <Box component="header">
                  <Group justify="space-between" align="center" gap="sm" wrap="wrap">
                    <Title order={2} size="h3" id="leaderboard-heading">
                      {t('leaderboard.table.title')}
                    </Title>
                    <SegmentedControl
                      data={periodOptions}
                      value={period}
                      onChange={handlePeriodChange}
                      size="sm"
                      color="brand"
                    />
                  </Group>
                </Box>

                <Group gap="sm" align="center" wrap="wrap">
                  <TextInput
                    flex={1}
                    miw={220}
                    placeholder={t('leaderboard.search.placeholder')}
                    aria-label={t('leaderboard.search.placeholder')}
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                    leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
                    rightSection={
                      search ? (
                        <CloseButton
                          size="sm"
                          aria-label={tCommon('button.close')}
                          onClick={handleClearSearch}
                        />
                      ) : null
                    }
                  />
                  <Select
                    miw={200}
                    clearable
                    placeholder={t('leaderboard.search.subjectPlaceholder')}
                    aria-label={t('leaderboard.search.subjectPlaceholder')}
                    data={subjectOptions}
                    value={subjectId}
                    onChange={setSubjectId}
                    nothingFoundMessage={t('leaderboard.search.allSubjects')}
                  />
                </Group>

                {isSearching ? (
                  <Text size="sm" c="dimmed">
                    {t('leaderboard.search.resultHint', { query: trimmedQuery })}
                  </Text>
                ) : null}

                <LeaderboardTable
                  entries={tableEntries}
                  loading={tableLoading}
                  error={tableError}
                  onRetry={() => void activeQuery.refetch()}
                />

                {isSearching && nextCursor ? (
                  <Group justify="center">
                    <Button
                      variant="default"
                      loading={searchQuery.isFetching}
                      onClick={() =>
                        setCursorState({
                          key: searchKey,
                          after: nextCursor,
                          accumulated: searchEntries,
                        })
                      }
                    >
                      {t('leaderboard.search.loadMore')}
                    </Button>
                  </Group>
                ) : null}
              </Stack>
            </Box>
          </Grid.Col>
        </Grid>
      </Stack>
    </Container>
  )
}
