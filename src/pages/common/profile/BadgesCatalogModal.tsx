import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Group,
  Image,
  Modal,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconArrowLeft, IconAward } from '@tabler/icons-react'
import { useAllBadgesQuery, useBadgeDetailQuery } from '@/queries/useGamificationQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import type { BadgeTier } from '@/types'
import type { SemanticColor } from '@/theme'
import surfaces from '@/styles/surfaces.module.css'
import interactions from '@/styles/interactions.module.css'

interface BadgesCatalogModalProps {
  opened: boolean
  initialBadgeId?: number | null
  earnedBadgeIds: Set<number>
  onClose: () => void
}

function getTierColor(tier?: BadgeTier): SemanticColor {
  if (tier === 'PLATINUM') return 'brand'
  if (tier === 'GOLD' || tier === 'BRONZE') return 'warning'
  return 'neutral'
}

export function BadgesCatalogModal({
  opened,
  initialBadgeId = null,
  earnedBadgeIds,
  onClose,
}: Readonly<BadgesCatalogModalProps>) {
  const { t: tg } = useTranslation('gamification')
  const [selectedBadgeId, setSelectedBadgeId] = useState<number | null>(
    initialBadgeId ?? null
  )

  useEffect(() => {
    if (opened) {
      setSelectedBadgeId(initialBadgeId ?? null)
    }
  }, [opened, initialBadgeId])

  const allBadgesQuery = useAllBadgesQuery(opened)
  const badgeDetailQuery = useBadgeDetailQuery(
    selectedBadgeId ?? undefined,
    opened && Boolean(selectedBadgeId)
  )

  const badges = allBadgesQuery.data ?? []
  const detailBadge = badgeDetailQuery.data
  const detailEarned =
    detailBadge?.badge_id != null && earnedBadgeIds.has(detailBadge.badge_id)

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        selectedBadgeId != null
          ? tg('badges.detailTitle')
          : tg('badges.catalogTitle')
      }
      size="lg"
      centered
    >
      {selectedBadgeId != null ? (
        <Stack gap="md">
          <Group justify="flex-start">
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              leftSection={<IconArrowLeft size={14} />}
              onClick={() => setSelectedBadgeId(null)}
            >
              {tg('badges.backToList')}
            </Button>
          </Group>

          {badgeDetailQuery.isPending || badgeDetailQuery.isError ? (
            <QueryFeedback
              pending={badgeDetailQuery.isPending}
              error={badgeDetailQuery.error}
              onRetry={badgeDetailQuery.refetch}
            />
          ) : detailBadge ? (
            <Stack gap="md">
              <Stack align="center" gap="xs" py="xs">
                {detailBadge.icon_url ? (
                  <Image
                    src={detailBadge.icon_url}
                    alt={detailBadge.name || tg('badges.detailTitle')}
                    h={64}
                    w={64}
                    fit="contain"
                  />
                ) : (
                  <ThemeIcon
                    size={64}
                    variant="light"
                    color={detailEarned ? 'warning' : 'neutral'}
                  >
                    <IconAward size={32} />
                  </ThemeIcon>
                )}

                <Title order={3} size="h4" ta="center">
                  {detailBadge.name}
                </Title>

                <Group gap="xs" justify="center" wrap="wrap">
                  {detailBadge.badge_tier ? (
                    <Badge
                      size="sm"
                      variant="light"
                      color={getTierColor(detailBadge.badge_tier)}
                    >
                      {tg(`badges.tier.${detailBadge.badge_tier}`)}
                    </Badge>
                  ) : null}
                  <Badge
                    size="sm"
                    variant="light"
                    color={detailEarned ? 'success' : 'neutral'}
                  >
                    {detailEarned ? tg('badges.earned') : tg('badges.locked')}
                  </Badge>
                </Group>

                {detailBadge.description ? (
                  <Text size="sm" c="dimmed" ta="center">
                    {detailBadge.description}
                  </Text>
                ) : null}

                <Text size="xs" c="dimmed">
                  {tg('badges.earnedUsersCount', {
                    count: detailBadge.total_earned_users ?? 0,
                  })}
                </Text>
              </Stack>

              {detailBadge.badge_trigger_event ? (
                <Paper withBorder p="sm" className={surfaces.subtleSurface}>
                  <Group justify="space-between" gap="xs" wrap="wrap">
                    <Text size="xs" c="dimmed">
                      {tg('badges.triggerEvent')}
                    </Text>
                    <Badge size="sm" variant="light" color="brand">
                      {detailBadge.badge_trigger_event}
                    </Badge>
                  </Group>
                </Paper>
              ) : null}
            </Stack>
          ) : null}
        </Stack>
      ) : allBadgesQuery.isPending || allBadgesQuery.isError ? (
        <QueryFeedback
          pending={allBadgesQuery.isPending}
          error={allBadgesQuery.error}
          onRetry={allBadgesQuery.refetch}
        />
      ) : badges.length === 0 ? (
        <Text size="sm" c="dimmed" ta="center" py="md">
          {tg('badges.emptyCatalog')}
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          {badges.map((badge) => {
            const earned =
              badge.badge_id != null && earnedBadgeIds.has(badge.badge_id)

            return (
              <UnstyledButton
                key={badge.badge_id ?? badge.name}
                className={`${interactions.cardLink} ${interactions.focusRing}`}
                onClick={() => {
                  if (badge.badge_id != null) {
                    setSelectedBadgeId(badge.badge_id)
                  }
                }}
              >
                <Paper
                  withBorder
                  p="sm"
                  className={interactions.interactiveCard}
                >
                  <Group align="flex-start" gap="sm" wrap="nowrap">
                    {badge.icon_url ? (
                      <Image
                        src={badge.icon_url}
                        alt={badge.name || tg('badges.detailTitle')}
                        h={40}
                        w={40}
                        fit="contain"
                      />
                    ) : (
                      <ThemeIcon
                        size={40}
                        variant="light"
                        color={earned ? 'warning' : 'neutral'}
                      >
                        <IconAward size={20} />
                      </ThemeIcon>
                    )}

                    <Stack gap={4} flex={1} miw={0}>
                      <Text size="sm" fw={600} lineClamp={1}>
                        {badge.name}
                      </Text>

                      {badge.description ? (
                        <Text size="xs" c="dimmed" lineClamp={2}>
                          {badge.description}
                        </Text>
                      ) : null}

                      <Group gap={6} wrap="wrap">
                        {badge.badge_tier ? (
                          <Badge
                            size="xs"
                            variant="light"
                            color={getTierColor(badge.badge_tier)}
                          >
                            {tg(`badges.tier.${badge.badge_tier}`)}
                          </Badge>
                        ) : null}
                        <Badge
                          size="xs"
                          variant="light"
                          color={earned ? 'success' : 'neutral'}
                        >
                          {earned ? tg('badges.earned') : tg('badges.locked')}
                        </Badge>
                      </Group>

                      <Text size="xs" c="dimmed">
                        {tg('badges.earnedUsersCount', {
                          count: badge.total_earned_users ?? 0,
                        })}
                      </Text>
                    </Stack>
                  </Group>
                </Paper>
              </UnstyledButton>
            )
          })}
        </SimpleGrid>
      )}
    </Modal>
  )
}
