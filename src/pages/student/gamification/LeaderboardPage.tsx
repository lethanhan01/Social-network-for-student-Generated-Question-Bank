import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Box, Container, Grid, Group, SegmentedControl, Stack, Text, Title } from '@mantine/core'
import { CheckInCard, LeaderboardTable, MyRankCard } from '@/components/gamification'
import { useLeaderboardQuery, type LeaderboardPeriod } from '@/hooks/queries/useGamificationQuery'
import { getApiError } from '@/lib/api-error'

const PERIODS: readonly LeaderboardPeriod[] = ['WEEKLY', 'MONTHLY', 'ALL_TIME']

function parsePeriod(value: string | null): LeaderboardPeriod {
  return PERIODS.find((period) => period === value) ?? 'WEEKLY'
}

export default function LeaderboardPage() {
  const { t } = useTranslation('gamification')
  const [searchParams, setSearchParams] = useSearchParams()
  const period = parsePeriod(searchParams.get('period'))
  const leaderboardQuery = useLeaderboardQuery(period)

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

  const periodOptions = PERIODS.map((value) => ({
    value,
    label: t(`leaderboard.period.${value}`),
  }))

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

                <LeaderboardTable
                  entries={leaderboardQuery.data?.entries ?? []}
                  loading={leaderboardQuery.isLoading}
                  error={
                    leaderboardQuery.isError
                      ? getApiError(leaderboardQuery.error, t('leaderboard.table.error'))
                      : null
                  }
                  onRetry={() => void leaderboardQuery.refetch()}
                />
              </Stack>
            </Box>
          </Grid.Col>
        </Grid>
      </Stack>
    </Container>
  )
}
