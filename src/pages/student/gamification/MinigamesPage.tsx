import { lazy, Suspense, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Box,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import {
  IconArrowRight,
  IconBug,
  IconDatabase,
  IconFlag,
  IconHistory,
  IconRobot,
  IconUsers,
} from '@tabler/icons-react'
import { Game6Panel } from '@/components/gamification/Game6Panel'
import { GameCard } from '@/components/gamification/GameCard'
import { MyErrorReportsSection } from '@/components/gamification/MyErrorReportsSection'
import { PredictionHistoryList } from '@/components/gamification/PredictionHistoryList'
import styles from '@/components/gamification/minigames.module.css'
import { useMyPredictionsQuery } from '@/queries/useGamificationQuery'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import type { SemanticColor } from '@/theme'

const LazyGame1Modal = lazy(() =>
  import('@/components/gamification/PredictionGameModals').then((m) => ({ default: m.Game1Modal }))
)
const LazyGame2Modal = lazy(() =>
  import('@/components/gamification/PredictionGameModals').then((m) => ({ default: m.Game2Modal }))
)
const LazyGame4Modal = lazy(() =>
  import('@/components/gamification/PredictionGameModals').then((m) => ({ default: m.Game4Modal }))
)

type ActiveGame = 'game1' | 'game2' | 'game4' | null
type ActivityTab = 'predictions' | 'reports'

function parseActiveGame(value: string | null): ActiveGame {
  if (value === 'game1' || value === 'game2' || value === 'game4') return value
  return null
}

interface HeroStatTileProps {
  label: string
  value: number
  color: SemanticColor
  isLoading: boolean
  isError: boolean
}

function HeroStatTile({ label, value, color, isLoading, isError }: Readonly<HeroStatTileProps>) {
  return (
    <Box className={styles.statTile}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      {isLoading ? (
        <Skeleton height={24} width={36} mt={4} />
      ) : isError ? (
        <Text size="lg" fw={700} c="dimmed">
          —
        </Text>
      ) : (
        <Text size="lg" fw={700} c={color} className={typography.tabularNums}>
          {value}
        </Text>
      )}
    </Box>
  )
}

export default function MinigamesPage() {
  const { t } = useTranslation('gamification')
  const [searchParams, setSearchParams] = useSearchParams()
  const reducedMotion = useReducedMotion()
  const activityRef = useRef<HTMLDivElement | null>(null)
  const activeGame = parseActiveGame(searchParams.get('game'))

  function setActiveGame(nextGame: ActiveGame) {
    const nextParams = new URLSearchParams(searchParams)
    if (nextGame) {
      nextParams.set('game', nextGame)
    } else {
      nextParams.delete('game')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const predictionsQuery = useMyPredictionsQuery()
  const predictions = predictionsQuery.data?.contents ?? []
  const totalPredictions = predictions.length
  const correctPredictions = predictions.filter(
    (item) => item.status === 'RESOLVED' && item.is_correct === true
  ).length
  const pendingPredictions = predictions.filter((item) => item.status !== 'RESOLVED').length

  const activeTab: ActivityTab =
    searchParams.get('tab') === 'reports' ? 'reports' : 'predictions'

  function handleTabChange(nextTab: string | null) {
    const resolved: ActivityTab = nextTab === 'reports' ? 'reports' : 'predictions'
    const nextParams = new URLSearchParams(searchParams)
    if (resolved === 'predictions') {
      nextParams.delete('tab')
    } else {
      nextParams.set('tab', resolved)
    }
    setSearchParams(nextParams, { replace: true })
  }

  function handleJumpToErrorReports() {
    handleTabChange('reports')
    activityRef.current?.scrollIntoView?.({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <Container size="lg" py="sm">
      <Stack gap="lg">
        <Paper
          component="header"
          withBorder
          p="lg"
          className={`${surfaces.subtleSurface} ${styles.heroBanner}`}
        >
          <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
            <Stack gap={4} flex={1} miw={240}>
              <Text size="xs" fw={600} c="brand" tt="uppercase">
                {t('eyebrow')}
              </Text>
              <Title order={1} size="h2">
                {t('minigames.title')}
              </Title>
              <Text size="sm" c="dimmed">
                {t('minigames.description')}
              </Text>
            </Stack>

            <SimpleGrid cols={3} spacing="xs" miw={260}>
              <HeroStatTile
                label={t('minigames.stats.total')}
                value={totalPredictions}
                color="brand"
                isLoading={predictionsQuery.isLoading}
                isError={predictionsQuery.isError}
              />
              <HeroStatTile
                label={t('minigames.stats.correct')}
                value={correctPredictions}
                color="success"
                isLoading={predictionsQuery.isLoading}
                isError={predictionsQuery.isError}
              />
              <HeroStatTile
                label={t('minigames.stats.pending')}
                value={pendingPredictions}
                color="warning"
                isLoading={predictionsQuery.isLoading}
                isError={predictionsQuery.isError}
              />
            </SimpleGrid>
          </Group>
        </Paper>

        <Stack component="section" aria-labelledby="minigames-heading" gap="md">
          <Title order={2} size="h4" id="minigames-heading">
            {t('minigames.gamesTitle')}
          </Title>

          <Game6Panel />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <GameCard
              icon={<IconUsers size={22} stroke={1.5} />}
              accent="brand"
              cadenceLabel={t('minigames.cadence.daily')}
              title={t('minigames.game1.title')}
              description={t('minigames.game1.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game1')}
            />
            <GameCard
              icon={<IconRobot size={22} stroke={1.5} />}
              accent="warning"
              cadenceLabel={t('minigames.cadence.perSession')}
              title={t('minigames.game2.title')}
              description={t('minigames.game2.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game2')}
            />
            <GameCard
              icon={<IconDatabase size={22} stroke={1.5} />}
              accent="success"
              cadenceLabel={t('minigames.cadence.semester')}
              title={t('minigames.game4.title')}
              description={t('minigames.game4.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game4')}
            />
            <GameCard
              icon={<IconBug size={22} stroke={1.5} />}
              accent="danger"
              cadenceLabel={t('minigames.cadence.practice')}
              title={t('minigames.game5.cardTitle')}
              description={t('minigames.game5.cardDescription')}
              joinLabel={t('minigames.game5.cta')}
              actionIcon={<IconArrowRight size={16} stroke={1.5} />}
              to="/student/practice"
              secondaryAction={{
                label: t('minigames.game5.viewHistory'),
                onClick: handleJumpToErrorReports,
              }}
            />
          </SimpleGrid>
        </Stack>

        <Stack
          ref={activityRef}
          component="section"
          id="activity-history"
          aria-labelledby="activity-history-heading"
          gap="sm"
        >
          <Title order={2} size="h4" id="activity-history-heading">
            {t('minigames.activity.title')}
          </Title>

          <Tabs value={activeTab} onChange={handleTabChange} keepMounted={false}>
            <Tabs.List>
              <Tabs.Tab
                value="predictions"
                leftSection={<IconHistory size={16} stroke={1.5} />}
                rightSection={
                  predictionsQuery.isSuccess && totalPredictions > 0 ? (
                    <Badge
                      size="xs"
                      variant="light"
                      color="brand"
                      className={typography.tabularNums}
                    >
                      {totalPredictions}
                    </Badge>
                  ) : null
                }
              >
                {t('minigames.history.title')}
              </Tabs.Tab>
              <Tabs.Tab value="reports" leftSection={<IconFlag size={16} stroke={1.5} />}>
                {t('minigames.game5.title')}
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="predictions" pt="md">
              <PredictionHistoryList hideHeader />
            </Tabs.Panel>

            <Tabs.Panel value="reports" pt="md">
              <MyErrorReportsSection hideHeader />
            </Tabs.Panel>
          </Tabs>
        </Stack>

        {activeGame === 'game1' ? (
          <Suspense fallback={null}>
            <LazyGame1Modal open onClose={() => setActiveGame(null)} />
          </Suspense>
        ) : null}
        {activeGame === 'game2' ? (
          <Suspense fallback={null}>
            <LazyGame2Modal open onClose={() => setActiveGame(null)} />
          </Suspense>
        ) : null}
        {activeGame === 'game4' ? (
          <Suspense fallback={null}>
            <LazyGame4Modal open onClose={() => setActiveGame(null)} />
          </Suspense>
        ) : null}
      </Stack>
    </Container>
  )
}
