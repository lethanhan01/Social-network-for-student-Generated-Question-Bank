import { Button, Group, Paper, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconCalendarCheck, IconFlame } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useCheckInMutation, useCheckInStatusQuery } from '@/hooks/queries/useGamificationQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { formatDate } from '@/utils/date'
import typography from '@/styles/typography.module.css'

export function CheckInCard() {
  const { t } = useTranslation('gamification')
  const statusQuery = useCheckInStatusQuery()
  const checkInMutation = useCheckInMutation()

  const status = statusQuery.data
  const hasCheckedIn = Boolean(status?.has_checked_in_today)

  function handleCheckIn() {
    checkInMutation.mutate(undefined, {
      onSuccess: (result) => {
        toast.success(t('leaderboard.checkIn.success'), {
          description: t('leaderboard.checkIn.successDescription', {
            coins: result.coin_earned ?? 0,
            streak: result.current_streak ?? 0,
          }),
        })
      },
      onError: (error) => {
        toast.error(t('leaderboard.checkIn.error'), { description: getApiError(error) })
      },
    })
  }

  function renderStreak() {
    if (statusQuery.isLoading) {
      return <Skeleton h={48} w={128} radius="md" />
    }
    if (statusQuery.isError) {
      return (
        <Text size="sm" c="danger" role="alert">
          {t('leaderboard.checkIn.loadError')}
        </Text>
      )
    }
    return (
      <Group align="baseline" gap="xs">
        <Text component="span" fz={36} fw={800} lh={1.1} className={typography.tabularNums}>
          {status?.current_streak ?? 0}
        </Text>
        <Text component="span" size="sm" c="dimmed">
          {t('leaderboard.checkIn.streakUnit')}
        </Text>
      </Group>
    )
  }

  return (
    <Paper component="section" aria-labelledby="check-in-heading" withBorder radius="md" p="lg">
      <Stack gap="md">
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" color="warning" size="xl" radius="md" aria-hidden="true">
            <IconFlame size={22} stroke={1.5} />
          </ThemeIcon>
          <Stack gap={2} flex={1} miw={0}>
            <Title order={2} size="h4" id="check-in-heading">
              {t('leaderboard.checkIn.title')}
            </Title>
            <Text size="sm" c="dimmed">
              {hasCheckedIn ? t('leaderboard.checkIn.doneToday') : t('leaderboard.checkIn.notYet')}
            </Text>
          </Stack>
        </Group>

        {renderStreak()}

        {status?.last_check_in_date ? (
          <Text size="xs" c="dimmed">
            {t('leaderboard.checkIn.lastDate', { date: formatDate(status.last_check_in_date) })}
          </Text>
        ) : null}

        <Button
          color="brand"
          size="md"
          fullWidth
          leftSection={<IconCalendarCheck size={18} stroke={1.5} />}
          disabled={hasCheckedIn || statusQuery.isLoading || statusQuery.isError}
          loading={checkInMutation.isPending}
          onClick={handleCheckIn}
        >
          {hasCheckedIn ? t('leaderboard.checkIn.done') : t('leaderboard.checkIn.action')}
        </Button>
      </Stack>
    </Paper>
  )
}
