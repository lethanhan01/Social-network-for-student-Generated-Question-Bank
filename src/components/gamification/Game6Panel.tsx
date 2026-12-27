import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Box,
  Card,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconCalendarEvent, IconLock, IconLockOpen, IconRobot } from '@tabler/icons-react'
import { useGame6ActiveSessionQuery } from '@/queries/useGamificationQuery'
import { msUntilNextSaturday, splitDurationDaysHours } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import { Game6QuestionForm } from './Game6QuestionForm'
import styles from './minigames.module.css'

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
        p="md"
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Stack gap={4} flex={1} miw={0}>
            <Text size="sm" fw={500}>
              {t('minigames.game6.locked')}
            </Text>
            <Text size="sm" c="dimmed">
              {remainingMs > 0
                ? t('minigames.game6.countdown', { days, hours })
                : t('minigames.game6.openingToday')}
            </Text>
          </Stack>
          {remainingMs > 0 ? (
            <Group gap="xs" wrap="nowrap" aria-hidden="true">
              <Box className={styles.countdownTile}>
                <Text size="lg" fw={700} c="brand" className={typography.tabularNums}>
                  {days}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('minigames.game6.daysUnit')}
                </Text>
              </Box>
              <Box className={styles.countdownTile}>
                <Text size="lg" fw={700} c="brand" className={typography.tabularNums}>
                  {hours}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('minigames.game6.hoursUnit')}
                </Text>
              </Box>
            </Group>
          ) : null}
        </Group>
      </Paper>
    )
  }

  function renderBody() {
    if (sessionQuery.isLoading) {
      return <Skeleton height={96} />
    }
    if (isOpen && session) {
      return <Game6QuestionForm session={session} />
    }
    return renderLockedState()
  }

  return (
    <Card
      component="article"
      withBorder
      p="lg"
      aria-labelledby="game6-heading"
      className={styles.spotlightCard}
      mod={{ open: isOpen }}
    >
      <Stack gap="md">
        <Group component="header" justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Group align="flex-start" wrap="nowrap" gap="sm">
            <ThemeIcon
              size="xl"
              variant="light"
              color={isOpen ? 'success' : 'brand'}
              aria-hidden="true"
            >
              <IconRobot size={22} stroke={1.5} />
            </ThemeIcon>
            <Stack gap={4}>
              <Group gap="xs" wrap="wrap">
                <Badge
                  variant="light"
                  color="brand"
                  size="sm"
                  leftSection={<IconCalendarEvent size={12} stroke={1.5} />}
                >
                  {t('minigames.cadence.weeklyEvent')}
                </Badge>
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
              <Title order={3} size="h4" id="game6-heading">
                {t('minigames.game6.title')}
              </Title>
              <Text size="sm" c="dimmed">
                {t('minigames.game6.description')}
              </Text>
            </Stack>
          </Group>
        </Group>
        {renderBody()}
      </Stack>
    </Card>
  )
}
