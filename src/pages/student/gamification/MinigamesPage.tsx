import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Container, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { IconDatabase, IconRobot, IconUsers } from '@tabler/icons-react'
import { Game6Panel } from '@/components/gamification/Game6Panel'
import { GameCard } from '@/components/gamification/GameCard'
import { MyErrorReportsSection } from '@/components/gamification/MyErrorReportsSection'
import { PredictionHistoryList } from '@/components/gamification/PredictionHistoryList'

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

export default function MinigamesPage() {
  const { t } = useTranslation('gamification')
  const [activeGame, setActiveGame] = useState<ActiveGame>(null)

  return (
    <Container size="lg" py="sm">
      <Stack gap="lg">
        <Stack component="header" gap={4}>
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

        <Stack component="section" aria-labelledby="minigames-heading" gap="md">
          <Title order={2} size="h4" id="minigames-heading">
            {t('minigames.gamesTitle')}
          </Title>
          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
            <GameCard
              icon={<IconUsers size={22} stroke={1.5} />}
              title={t('minigames.game1.title')}
              description={t('minigames.game1.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game1')}
            />
            <GameCard
              icon={<IconRobot size={22} stroke={1.5} />}
              title={t('minigames.game2.title')}
              description={t('minigames.game2.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game2')}
            />
            <GameCard
              icon={<IconDatabase size={22} stroke={1.5} />}
              title={t('minigames.game4.title')}
              description={t('minigames.game4.description')}
              joinLabel={t('minigames.join')}
              onJoin={() => setActiveGame('game4')}
            />
          </SimpleGrid>
          <Game6Panel />
        </Stack>

        <MyErrorReportsSection />

        <PredictionHistoryList />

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
