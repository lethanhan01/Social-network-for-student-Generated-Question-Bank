import { AspectRatio, Badge, Button, Card, Group, Image, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import { formatDate } from '@/utils/date'
import type { InventoryItemDto } from '@/types'
import { RARITY_COLORS } from './cosmetic-utils'

interface InventoryItemCardProps {
  item: InventoryItemDto
  equipped: boolean
  pending?: boolean
  onToggleEquip: (item: InventoryItemDto, equip: boolean) => void
}

export function InventoryItemCard({
  item,
  equipped,
  pending = false,
  onToggleEquip,
}: Readonly<InventoryItemCardProps>) {
  const { t } = useTranslation('gamification')

  return (
    <Card
      component="article"
      withBorder
      padding="md"
      h="100%"
      className={interactions.selectableCard}
      mod={{ selected: equipped }}
    >
      <Card.Section className={surfaces.subtleSurface} p="md">
        <AspectRatio ratio={1}>
          <Image
            src={item.asset_url}
            alt={item.name ?? ''}
            loading="lazy"
            decoding="async"
            fit="contain"
            radius="sm"
          />
        </AspectRatio>
      </Card.Section>

      <Stack gap="sm" mt="md" flex={1}>
        <Stack component="header" gap={4}>
          <Title order={3} size="h5" lineClamp={1}>
            {item.name}
          </Title>
          <Group gap="xs" wrap="wrap">
            {item.rarity ? (
              <Badge variant="light" color={RARITY_COLORS[item.rarity]} size="xs">
                {t(`shop.rarity.${item.rarity}`)}
              </Badge>
            ) : null}
            {item.acquire_method ? (
              <Badge variant="outline" color="neutral" size="xs">
                {t(`shop.acquire.${item.acquire_method}`)}
              </Badge>
            ) : null}
            {equipped ? (
              <Badge variant="filled" color="success" size="xs">
                {t('shop.inventory.equipped')}
              </Badge>
            ) : null}
          </Group>
        </Stack>

        {item.unlocked_at ? (
          <Text size="xs" c="dimmed">
            {t('shop.inventory.acquiredAt', { date: formatDate(item.unlocked_at) })}
          </Text>
        ) : null}

        <Stack component="footer" mt="auto">
          <Button
            variant={equipped ? 'outline' : 'filled'}
            color="brand"
            fullWidth
            loading={pending}
            onClick={() => onToggleEquip(item, !equipped)}
            aria-label={`${equipped ? t('shop.inventory.unequip') : t('shop.inventory.equip')} ${item.name ?? ''}`}
          >
            {equipped ? t('shop.inventory.unequip') : t('shop.inventory.equip')}
          </Button>
        </Stack>
      </Stack>
    </Card>
  )
}
