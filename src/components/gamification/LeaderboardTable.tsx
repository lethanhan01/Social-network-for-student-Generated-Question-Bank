import {
  Alert,
  Avatar,
  Badge,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Table,
  Text,
  ThemeIcon,
} from '@mantine/core'
import { IconAlertCircle, IconMedal, IconRefresh, IconTrophy } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import type { SemanticColor } from '@/theme'
import { formatNumber } from '@/utils/formatters'
import type { LeaderboardEntryDto } from '@/types'
import typography from '@/styles/typography.module.css'

const PODIUM_COLORS: Record<number, SemanticColor> = {
  1: 'warning',
  2: 'neutral',
  3: 'brand',
}

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const

interface LeaderboardTableProps {
  entries: LeaderboardEntryDto[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

export function LeaderboardTable({
  entries,
  loading = false,
  error,
  onRetry,
}: Readonly<LeaderboardTableProps>) {
  const { t } = useTranslation(['gamification', 'common'])

  if (loading) {
    return (
      <Stack gap="xs" aria-busy="true" aria-label={t('loading', { ns: 'common' })}>
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} h={44} radius="md" />
        ))}
      </Stack>
    )
  }

  if (error) {
    return (
      <Alert
        color="danger"
        variant="light"
        radius="md"
        role="alert"
        icon={<IconAlertCircle size={18} stroke={1.5} />}
      >
        <Group justify="space-between" align="center" gap="sm" wrap="wrap">
          <Text size="sm">{error}</Text>
          {onRetry ? (
            <Button
              variant="light"
              color="danger"
              size="xs"
              leftSection={<IconRefresh size={14} stroke={1.5} />}
              onClick={onRetry}
            >
              {t('button.retry', { ns: 'common' })}
            </Button>
          ) : null}
        </Group>
      </Alert>
    )
  }

  if (entries.length === 0) {
    return (
      <Paper withBorder radius="md" p="xl">
        <Stack align="center" gap="xs">
          <ThemeIcon variant="light" color="neutral" size="lg" radius="md" aria-hidden="true">
            <IconTrophy size={20} stroke={1.5} />
          </ThemeIcon>
          <Text fw={600} size="sm" ta="center">
            {t('leaderboard.table.empty')}
          </Text>
          <Text size="sm" c="dimmed" ta="center">
            {t('leaderboard.table.emptyDescription')}
          </Text>
        </Stack>
      </Paper>
    )
  }

  return (
    <Paper withBorder radius="md">
      <Table.ScrollContainer minWidth={520}>
        <Table striped highlightOnHover verticalSpacing="sm" tabularNums>
          <Table.Thead>
            <Table.Tr>
              <Table.Th w={80}>{t('leaderboard.table.rank')}</Table.Th>
              <Table.Th>{t('leaderboard.table.user')}</Table.Th>
              <Table.Th>{t('leaderboard.table.code')}</Table.Th>
              <Table.Th ta="right">{t('leaderboard.table.points')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {entries.map((entry, index) => {
              const rank = entry.rank ?? 0
              const podiumColor = PODIUM_COLORS[rank]
              const rowKey = entry.user_id ?? `rank-${entry.rank ?? index}`

              return (
                <Table.Tr key={rowKey}>
                  <Table.Td>
                    {podiumColor ? (
                      <Badge
                        color={podiumColor}
                        variant="filled"
                        size="sm"
                        leftSection={<IconMedal size={12} stroke={1.5} />}
                      >
                        {rank}
                      </Badge>
                    ) : (
                      <Text
                        component="span"
                        size="sm"
                        fw={600}
                        c="dimmed"
                        className={typography.tabularNums}
                      >
                        {rank}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <Avatar
                        src={entry.avatar_url}
                        name={entry.full_name}
                        size="sm"
                        radius="xl"
                        color="brand"
                      />
                      <Text size="sm" fw={entry.is_current_user ? 700 : 500} truncate="end">
                        {entry.full_name}
                      </Text>
                      {entry.is_current_user ? (
                        <Badge color="brand" variant="light" size="xs">
                          {t('leaderboard.table.you')}
                        </Badge>
                      ) : null}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text component="span" size="sm" c="dimmed" className={typography.tabularNums}>
                      {entry.user_code ?? '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text component="span" size="sm" fw={700} className={typography.tabularNums}>
                      {formatNumber(entry.total_points ?? 0)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  )
}
