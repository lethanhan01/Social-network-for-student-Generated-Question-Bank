import type { ReactNode } from 'react'
import { Box, Group, Paper, SimpleGrid, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core'
import { IconPercentage, IconStar, IconTrophy } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import type { SemanticColor } from '@/theme'
import { formatNumber } from '@/utils/formatters'
import type { MyRankDto } from '@/types'
import typography from '@/styles/typography.module.css'

interface MyRankCardProps {
  myRank?: MyRankDto
  loading?: boolean
}

interface RankStatItemProps {
  icon: ReactNode
  color: SemanticColor
  label: string
  value: string
  hint?: string
  loading?: boolean
}

function RankStatItem({
  icon,
  color,
  label,
  value,
  hint,
  loading = false,
}: Readonly<RankStatItemProps>) {
  return (
    <Paper withBorder radius="md" p="md">
      <Group align="flex-start" gap="sm" wrap="nowrap">
        <ThemeIcon variant="light" color={color} size="lg" radius="md" aria-hidden="true">
          {icon}
        </ThemeIcon>
        <Stack gap={2} flex={1} miw={0}>
          <Text size="xs" c="dimmed" fw={500}>
            {label}
          </Text>
          {loading ? (
            <Skeleton h={28} w={96} radius="sm" mt={2} />
          ) : (
            <Text size="xl" fw={700} lh={1.2} className={typography.tabularNums}>
              {value}
            </Text>
          )}
          {!loading && hint ? (
            <Text size="xs" c="dimmed">
              {hint}
            </Text>
          ) : null}
        </Stack>
      </Group>
    </Paper>
  )
}

export function MyRankCard({ myRank, loading = false }: Readonly<MyRankCardProps>) {
  const { t } = useTranslation('gamification')
  const rank = myRank?.rank ?? 0
  const hasRank = rank > 0

  return (
    <Box component="section" aria-label={t('leaderboard.myRank.title')}>
      <SimpleGrid cols={{ base: 1, sm: 3, lg: 1 }} spacing="sm">
        <RankStatItem
          icon={<IconTrophy size={20} stroke={1.5} />}
          color="brand"
          label={t('leaderboard.myRank.rank')}
          value={hasRank ? `#${rank}` : t('leaderboard.myRank.unranked')}
          hint={
            myRank?.total_participants
              ? t('leaderboard.myRank.participants', { count: myRank.total_participants })
              : undefined
          }
          loading={loading}
        />
        <RankStatItem
          icon={<IconStar size={20} stroke={1.5} />}
          color="warning"
          label={t('leaderboard.myRank.points')}
          value={formatNumber(myRank?.total_points ?? 0)}
          loading={loading}
        />
        <RankStatItem
          icon={<IconPercentage size={20} stroke={1.5} />}
          color="success"
          label={t('leaderboard.myRank.topLabel')}
          value={
            hasRank && myRank?.top_percent !== undefined
              ? t('leaderboard.myRank.top', { percent: myRank.top_percent })
              : t('leaderboard.myRank.unranked')
          }
          loading={loading}
        />
      </SimpleGrid>
    </Box>
  )
}
