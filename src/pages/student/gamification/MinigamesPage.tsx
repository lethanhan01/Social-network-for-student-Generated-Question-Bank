import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Container, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { IconDatabase, IconRobot, IconUsers } from '@tabler/icons-react'
import {
  Game1Modal,
  Game2Modal,
  Game4Modal,
  Game6Panel,
  GameCard,
  MyErrorReportsSection,
  PredictionHistoryList,
} from '@/components/gamification'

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

        <Game1Modal open={activeGame === 'game1'} onClose={() => setActiveGame(null)} />
        <Game2Modal open={activeGame === 'game2'} onClose={() => setActiveGame(null)} />
        <Game4Modal open={activeGame === 'game4'} onClose={() => setActiveGame(null)} />
      </Stack>
    </Container>
  )
}
