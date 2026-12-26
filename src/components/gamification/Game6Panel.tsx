import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Card, Group, Paper, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconLock, IconLockOpen, IconRobot } from '@tabler/icons-react'
import { useGame6ActiveSessionQuery } from '@/hooks/queries/useGamificationQuery'
import { msUntilNextSaturday, splitDurationDaysHours } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'
import { Game6QuestionForm } from './Game6QuestionForm'

export function Game6Panel() {
  const { t } = useTranslation('gamification')
  const sessionQuery = useGame6ActiveSessionQuery()
  // Chốt thời điểm hiện tại một lần để render thuần
  const [now] = useState(() => new Date())

  const session = sessionQuery.data
  const isOpen = sessionQuery.isSuccess && (session?.questions ?? []).length > 0

  function renderLockedState() {
    const remainingMs = msUntilNextSaturday(now)
    const { days, hours } = splitDurationDaysHours(remainingMs)
    return (
      <Paper
        component="section"
        className={`${surfaces.subtleSurface} ${surfaces.dashedBorder}`}
        radius="md"
        p="md"
      >
        <Stack gap={4}>
          <Text size="sm" fw={500}>
            {t('minigames.game6.locked')}
          </Text>
          <Text size="sm" c="dimmed">
            {remainingMs > 0
              ? t('minigames.game6.countdown', { days, hours })
              : t('minigames.game6.openingToday')}
          </Text>
        </Stack>
      </Paper>
    )
  }

  function renderBody() {
    if (sessionQuery.isLoading) {
      return <Skeleton height={96} radius="md" />
    }
    if (isOpen && session) {
      return <Game6QuestionForm session={session} />
    }
    return renderLockedState()
  }

  return (
    <Card component="article" withBorder radius="md" p="lg" aria-labelledby="game6-heading">
      <Stack gap="md">
        <Group component="header" justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group align="flex-start" wrap="nowrap" gap="sm">
            <ThemeIcon size="xl" radius="md" variant="light" color="brand" aria-hidden="true">
              <IconRobot size={22} stroke={1.5} />
            </ThemeIcon>
            <Stack gap={4}>
              <Title order={3} size="h5" id="game6-heading">
                {t('minigames.game6.title')}
              </Title>
              <Text size="sm" c="dimmed">
                {t('minigames.game6.description')}
              </Text>
            </Stack>
          </Group>
          {sessionQuery.isLoading ? null : (
            <Badge
              variant="light"
              color={isOpen ? 'success' : 'neutral'}
              size="sm"
              leftSection={
                isOpen ? (
                  <IconLockOpen size={12} stroke={1.5} />
                ) : (
                  <IconLock size={12} stroke={1.5} />
                )
              }
            >
              {isOpen ? t('minigames.game6.openBadge') : t('minigames.game6.lockedBadge')}
            </Badge>
          )}
        </Group>
        {renderBody()}
      </Stack>
    </Card>
  )
}
