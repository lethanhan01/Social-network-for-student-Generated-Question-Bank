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
import type { BadgeResponseDto, BadgeTier } from '@/types'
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

function BadgeArtwork({
  iconUrl,
  alt,
  earned,
  size,
  iconSize,
}: Readonly<{
  iconUrl?: string | null
  alt: string
  earned: boolean
  size: number
  iconSize: number
}>) {
  if (iconUrl) {
    return <Image src={iconUrl} alt={alt} h={size} w={size} fit="contain" />
  }
  return (
    <ThemeIcon size={size} variant="light" color={earned ? 'warning' : 'neutral'}>
      <IconAward size={iconSize} />
    </ThemeIcon>
  )
}

function BadgeStatusTags({
  tier,
  earned,
  size,
  gap,
  justify,
}: Readonly<{
  tier?: BadgeTier
  earned: boolean
  size: 'xs' | 'sm'
  gap: 'xs' | number
  justify?: 'center'
}>) {
  const { t: tg } = useTranslation('gamification')
  return (
    <Group gap={gap} justify={justify} wrap="wrap">
      {tier ? (
        <Badge size={size} variant="light" color={getTierColor(tier)}>
          {tg(`badges.tier.${tier}`)}
        </Badge>
      ) : null}
      <Badge size={size} variant="light" color={earned ? 'success' : 'neutral'}>
        {earned ? tg('badges.earned') : tg('badges.locked')}
      </Badge>
    </Group>
  )
}

function BadgeDetailBody({
  badge,
  earned,
}: Readonly<{
  badge: BadgeResponseDto
  earned: boolean
}>) {
  const { t: tg } = useTranslation('gamification')
  const alt = badge.name || tg('badges.detailTitle')

  return (
    <Stack gap="md">
      <Stack align="center" gap="xs" py="xs">
        <BadgeArtwork
          iconUrl={badge.icon_url}
          alt={alt}
          earned={earned}
          size={64}
          iconSize={32}
        />

        <Title order={3} size="h4" ta="center">
          {badge.name}
        </Title>

        <BadgeStatusTags
          tier={badge.badge_tier}
          earned={earned}
          size="sm"
          gap="xs"
          justify="center"
        />

        {badge.description ? (
          <Text size="sm" c="dimmed" ta="center">
            {badge.description}
          </Text>
        ) : null}

        <Text size="xs" c="dimmed">
          {tg('badges.earnedUsersCount', {
            count: badge.total_earned_users ?? 0,
          })}
        </Text>
      </Stack>

      {badge.badge_trigger_event ? (
        <Paper withBorder p="sm" className={surfaces.subtleSurface}>
          <Group justify="space-between" gap="xs" wrap="wrap">
            <Text size="xs" c="dimmed">
              {tg('badges.triggerEvent')}
            </Text>
            <Badge size="sm" variant="light" color="brand">
              {badge.badge_trigger_event}
            </Badge>
          </Group>
        </Paper>
      ) : null}
    </Stack>
  )
}

function BadgeDetailView({
  badge,
  earned,
  isPending,
  isError,
  error,
  onRetry,
  onBack,
}: Readonly<{
  badge?: BadgeResponseDto
  earned: boolean
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => unknown
  onBack: () => void
}>) {
  const { t: tg } = useTranslation('gamification')

  return (
    <Stack gap="md">
      <Group justify="flex-start">
        <Button
          variant="subtle"
          color="neutral"
          size="xs"
          leftSection={<IconArrowLeft size={14} />}
          onClick={onBack}
        >
          {tg('badges.backToList')}
        </Button>
      </Group>

      {isPending || isError ? (
        <QueryFeedback pending={isPending} error={error} onRetry={onRetry} />
      ) : null}

      {!isPending && !isError && badge ? (
        <BadgeDetailBody badge={badge} earned={earned} />
      ) : null}
    </Stack>
  )
}

function BadgeCatalogCard({
  badge,
  earned,
  onSelect,
}: Readonly<{
  badge: BadgeResponseDto
  earned: boolean
  onSelect: (badgeId: number) => void
}>) {
  const { t: tg } = useTranslation('gamification')
  const alt = badge.name || tg('badges.detailTitle')

  function handleClick() {
    if (badge.badge_id != null) {
      onSelect(badge.badge_id)
    }
  }

  return (
    <UnstyledButton
      className={`${interactions.cardLink} ${interactions.focusRing}`}
      onClick={handleClick}
    >
      <Paper withBorder p="sm" className={interactions.interactiveCard}>
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <BadgeArtwork
            iconUrl={badge.icon_url}
            alt={alt}
            earned={earned}
            size={40}
            iconSize={20}
          />

          <Stack gap={4} flex={1} miw={0}>
            <Text size="sm" fw={600} lineClamp={1}>
              {badge.name}
            </Text>

            {badge.description ? (
              <Text size="xs" c="dimmed" lineClamp={2}>
                {badge.description}
              </Text>
            ) : null}

            <BadgeStatusTags
              tier={badge.badge_tier}
              earned={earned}
              size="xs"
              gap={6}
            />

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
}

function BadgesCatalogList({
  badges,
  earnedBadgeIds,
  isPending,
  isError,
  error,
  onRetry,
  onSelectBadge,
}: Readonly<{
  badges: BadgeResponseDto[]
  earnedBadgeIds: Set<number>
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => unknown
  onSelectBadge: (badgeId: number) => void
}>) {
  const { t: tg } = useTranslation('gamification')

  if (isPending || isError) {
    return <QueryFeedback pending={isPending} error={error} onRetry={onRetry} />
  }

  if (badges.length === 0) {
    return (
      <Text size="sm" c="dimmed" ta="center" py="md">
        {tg('badges.emptyCatalog')}
      </Text>
    )
  }

  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
      {badges.map((badge) => {
        const earned =
          badge.badge_id != null && earnedBadgeIds.has(badge.badge_id)
        return (
          <BadgeCatalogCard
            key={badge.badge_id ?? badge.name}
            badge={badge}
            earned={earned}
            onSelect={onSelectBadge}
          />
        )
      })}
    </SimpleGrid>
  )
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
        <BadgeDetailView
          badge={detailBadge}
          earned={detailEarned}
          isPending={badgeDetailQuery.isPending}
          isError={badgeDetailQuery.isError}
          error={badgeDetailQuery.error}
          onRetry={badgeDetailQuery.refetch}
          onBack={() => setSelectedBadgeId(null)}
        />
      ) : (
        <BadgesCatalogList
          badges={badges}
          earnedBadgeIds={earnedBadgeIds}
          isPending={allBadgesQuery.isPending}
          isError={allBadgesQuery.isError}
          error={allBadgesQuery.error}
          onRetry={allBadgesQuery.refetch}
          onSelectBadge={setSelectedBadgeId}
        />
      )}
    </Modal>
  )
}
