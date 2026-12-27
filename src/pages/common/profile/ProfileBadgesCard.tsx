import { lazy, Suspense, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconAward, IconMedal, IconShieldExclamation } from '@tabler/icons-react'
import { useUserBadgesQuery } from '@/queries/useGamificationQuery'
import type { BadgeTier } from '@/types'
import type { SemanticColor } from '@/theme'
import { formatDate } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'
import interactions from '@/styles/interactions.module.css'

const LazyBadgesCatalogModal = lazy(() =>
  import('./BadgesCatalogModal').then((m) => ({ default: m.BadgesCatalogModal }))
)

function getTierColor(tier?: BadgeTier): SemanticColor {
  if (tier === 'PLATINUM') return 'brand'
  if (tier === 'GOLD' || tier === 'BRONZE') return 'warning'
  return 'neutral'
}

interface ProfileBadgesCardProps {
  userId?: number
}

export function ProfileBadgesCard({
  userId,
}: Readonly<ProfileBadgesCardProps>) {
  const { t } = useTranslation()
  const { data: badges = [], isLoading } = useUserBadgesQuery(userId)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [selectedBadgeId, setSelectedBadgeId] = useState<number | null>(null)

  const earnedBadgeIds = useMemo(
    () =>
      new Set(
        badges.map((b) => b.badge_id).filter((id): id is number => id != null)
      ),
    [badges]
  )

  return (
    <Paper withBorder p="md">
      <Stack gap="sm">
        <Group component="header" justify="space-between">
          <Group gap="xs">
            <ThemeIcon size="sm" variant="light" color="warning">
              <IconAward size={14} />
            </ThemeIcon>
            <Title order={3} size="h5">
              {t('profile.badgesTitle')}
            </Title>
          </Group>
          <Badge variant="light" color="brand" size="sm">
            {badges.length} {t('profile.badgeUnit')}
          </Badge>
        </Group>

        {isLoading ? (
          <Text size="xs" c="dimmed" ta="center" py="xs">
            {t('common.loading')}
          </Text>
        ) : badges.length > 0 ? (
          <SimpleGrid cols={2} spacing="xs">
            {badges.map((badge) => (
              <UnstyledButton
                key={badge.badge_id || badge.name}
                className={`${interactions.cardLink} ${interactions.focusRing}`}
                onClick={() => {
                  setSelectedBadgeId(badge.badge_id ?? null)
                  setCatalogOpen(true)
                }}
              >
                <Paper
                  withBorder
                  p="sm"
                  className={`${surfaces.subtleSurface} ${interactions.interactiveCard}`}
                >
                  <Stack align="center" gap={4}>
                    <ThemeIcon
                      size={40}
                      variant="light"
                      color={getTierColor(badge.badge_tier)}
                    >
                      <IconMedal size={20} />
                    </ThemeIcon>
                    <Text size="xs" fw={600} ta="center" lineClamp={1}>
                      {badge.name}
                    </Text>
                    {badge.description ? (
                      <Text size="xs" c="dimmed" ta="center" lineClamp={2}>
                        {badge.description}
                      </Text>
                    ) : null}
                    {badge.earned_at ? (
                      <Text
                        component="time"
                        dateTime={badge.earned_at}
                        size="xs"
                        c="dimmed"
                      >
                        {formatDate(badge.earned_at)}
                      </Text>
                    ) : null}
                  </Stack>
                </Paper>
              </UnstyledButton>
            ))}
          </SimpleGrid>
        ) : (
          <Stack align="center" gap="xs" py="sm">
            <ThemeIcon size="lg" variant="light" color="neutral">
              <IconShieldExclamation size={20} />
            </ThemeIcon>
            <Text size="xs" c="dimmed" ta="center">
              {t('profile.emptyBadges')}
            </Text>
          </Stack>
        )}
        <Button
          variant="subtle"
          color="brand"
          size="xs"
          fullWidth
          onClick={() => {
            setSelectedBadgeId(null)
            setCatalogOpen(true)
          }}
        >
          {t('profile.viewAllBadges')}
        </Button>
      </Stack>

      {catalogOpen ? (
        <Suspense fallback={null}>
          <LazyBadgesCatalogModal
            key={String(selectedBadgeId ?? 'all')}
            opened
            initialBadgeId={selectedBadgeId}
            earnedBadgeIds={earnedBadgeIds}
            onClose={() => {
              setCatalogOpen(false)
              setSelectedBadgeId(null)
            }}
          />
        </Suspense>
      ) : null}
    </Paper>
  )
}
