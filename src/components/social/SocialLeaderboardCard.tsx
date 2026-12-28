import { memo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  IconArrowUpRight,
  IconChevronRight,
  IconCrown,
  IconStarFilled,
  IconTrophy,
} from '@tabler/icons-react'
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { useLeaderboardQuery } from '@/queries/useGamificationQuery'
import { formatNumber } from '@/utils/formatters'
import type { SemanticColor } from '@/theme'
import type { LeaderboardEntryDto, ProfileResponse } from '@/types'
import layout from '@/styles/layout.module.css'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import classes from './social.module.css'

const LEADERBOARD_PATH = '/student/gamification/leaderboard'
const PODIUM_COLORS: Record<number, SemanticColor> = { 1: 'warning', 2: 'neutral', 3: 'brand' }

interface SocialLeaderboardCardProps {
  user?: ProfileResponse
}

export const SocialLeaderboardCard = memo(function SocialLeaderboardCard({
  user,
}: Readonly<SocialLeaderboardCardProps>) {
  const { t, i18n } = useTranslation('common')
  const { data, isPending, isError, refetch } = useLeaderboardQuery('ALL_TIME', { limit: 3 })

  const numberLocale = i18n.language.startsWith('ja') ? 'ja-JP' : 'vi-VN'
  const formatScore = (points?: number) => formatNumber(points ?? 0, undefined, numberLocale)

  const topThree = data?.entries?.slice(0, 3) ?? []
  const podiumSlots: Array<{ entry?: LeaderboardEntryDto; fallbackRank: number }> = [
    { entry: topThree[1], fallbackRank: 2 },
    { entry: topThree[0], fallbackRank: 1 },
    { entry: topThree[2], fallbackRank: 3 },
  ]

  const myRank = data?.my_rank
  const myRankNumber = myRank?.rank ?? 0
  const hasMyRank = myRankNumber > 0
  const myName = myRank?.full_name || user?.full_name || user?.email || t('social.member')
  const myAvatar = myRank?.avatar_url?.trim() || user?.avatar_url?.trim() || undefined
  const myRankLabel = hasMyRank ? `#${myRankNumber}` : t('social.leaderboardWidget.unranked')

  return (
    <Paper component="section" withBorder p="sm">
      <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
        <Group gap={6} wrap="nowrap" miw={0}>
          <ThemeIcon variant="transparent" color="brand" size="xs" aria-hidden="true">
            <IconTrophy size={16} stroke={1.75} />
          </ThemeIcon>
          <Title order={2} size="sm" fw={700} lineClamp={1}>
            {t('social.leaderboardWidget.title')}
          </Title>
        </Group>
        <Tooltip label={t('button.viewAll')} withArrow>
          <ActionIcon
            component={Link}
            to={LEADERBOARD_PATH}
            variant="subtle"
            color="neutral"
            size="sm"
            aria-label={t('button.viewAll')}
            className={layout.shrink0}
          >
            <IconArrowUpRight size={16} stroke={1.75} aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
      </Group>

      {isPending ? (
        <Stack gap="xs" mt="sm" aria-busy="true" aria-label={t('loading')}>
          <Box className={classes.podiumGrid}>
            <Stack align="center" gap={6}>
              <Skeleton circle h={36} />
              <Skeleton h={10} w="75%" radius="sm" />
            </Stack>
            <Stack align="center" gap={6}>
              <Skeleton circle h={44} />
              <Skeleton h={10} w="85%" radius="sm" />
            </Stack>
            <Stack align="center" gap={6}>
              <Skeleton circle h={36} />
              <Skeleton h={10} w="75%" radius="sm" />
            </Stack>
          </Box>
          <Box mt={4} pt="xs" className={surfaces.borderedTop}>
            <Skeleton h={40} radius="sm" />
          </Box>
        </Stack>
      ) : isError ? (
        <Stack gap="xs" mt="xs" align="center" py="xs">
          <Text size="xs" c="dimmed" ta="center">
            {t('error.loadFailed')}
          </Text>
          <Button variant="light" color="neutral" size="xs" onClick={() => void refetch()}>
            {t('button.retry')}
          </Button>
        </Stack>
      ) : topThree.length === 0 ? (
        <Text size="xs" c="dimmed" ta="center" py="sm">
          {t('social.leaderboardWidget.empty')}
        </Text>
      ) : (
        <Stack gap="xs" mt="xs">
          <Box className={classes.podiumGrid}>
            {podiumSlots.map(({ entry, fallbackRank }) => {
              if (!entry) {
                return <Box key={`empty-${fallbackRank}`} aria-hidden="true" />
              }

              const rank = entry.rank ?? fallbackRank
              const isFirst = rank === 1
              const podiumColor = PODIUM_COLORS[rank] ?? 'neutral'
              const name = entry.full_name || t('social.member')
              const targetPath = entry.is_current_user
                ? '/profile'
                : entry.user_id && entry.user_id > 0
                  ? `/profile/${entry.user_id}`
                  : LEADERBOARD_PATH

              return (
                <Tooltip key={entry.user_id ?? `rank-${rank}`} label={name} openDelay={300}>
                  <UnstyledButton
                    component={Link}
                    to={targetPath}
                    mod={{ rank }}
                    className={classes.podiumSlot}
                  >
                    {isFirst ? (
                      <ThemeIcon variant="transparent" color="warning" size="xs" aria-hidden="true">
                        <IconCrown size={16} stroke={1.9} />
                      </ThemeIcon>
                    ) : null}

                    <Box
                      mod={{ rank, current: entry.is_current_user || undefined }}
                      className={classes.podiumAvatarWrap}
                    >
                      <Avatar
                        src={entry.avatar_url?.trim() || undefined}
                        name={name}
                        size={isFirst ? 44 : 36}
                        color={podiumColor}
                      />
                      <Badge
                        color={podiumColor}
                        variant="filled"
                        size="xs"
                        className={classes.podiumRankBadge}
                      >
                        {rank}
                      </Badge>
                    </Box>

                    <Text
                      size="xs"
                      fw={isFirst || entry.is_current_user ? 700 : 500}
                      truncate="end"
                      className={classes.podiumName}
                    >
                      {name}
                    </Text>

                    <Group gap={3} wrap="nowrap" justify="center">
                      <ThemeIcon variant="transparent" color="warning" size={12} aria-hidden="true">
                        <IconStarFilled size={11} />
                      </ThemeIcon>
                      <Text size="xs" fw={600} c="dimmed" className={typography.tabularNums}>
                        {formatScore(entry.total_points)}
                      </Text>
                    </Group>
                  </UnstyledButton>
                </Tooltip>
              )
            })}
          </Box>

          <Box pt="xs" className={surfaces.borderedTop}>
            <UnstyledButton
              component={Link}
              to={LEADERBOARD_PATH}
              aria-label={`${t('social.leaderboardWidget.myPosition')}: ${myRankLabel} ${myName} ${formatScore(myRank?.total_points)}`}
              className={`${classes.myRankBar} ${surfaces.subtleSurface}`}
            >
              <Badge
                color={hasMyRank ? 'brand' : 'neutral'}
                variant="light"
                size="xs"
                className={layout.shrink0}
              >
                {hasMyRank ? `#${myRankNumber}` : '—'}
              </Badge>
              <Avatar src={myAvatar} name={myName} size={26} color="brand" />
              <Text size="xs" fw={600} flex={1} miw={0} truncate="end">
                {myName}
              </Text>
              <Group gap={3} wrap="nowrap" className={layout.shrink0}>
                <ThemeIcon variant="transparent" color="warning" size={12} aria-hidden="true">
                  <IconStarFilled size={11} />
                </ThemeIcon>
                <Text size="xs" fw={700} className={typography.tabularNums}>
                  {formatScore(myRank?.total_points)}
                </Text>
              </Group>
              <ThemeIcon
                variant="transparent"
                color="neutral"
                size="xs"
                aria-hidden="true"
                className={layout.shrink0}
              >
                <IconChevronRight size={14} stroke={1.75} />
              </ThemeIcon>
            </UnstyledButton>
          </Box>
        </Stack>
      )}
    </Paper>
  )
})
