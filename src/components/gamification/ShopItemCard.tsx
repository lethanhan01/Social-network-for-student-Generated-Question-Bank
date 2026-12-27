import { AspectRatio, Badge, Button, Card, Group, Image, Stack, Text, Title } from '@mantine/core'
import { IconCheck, IconShoppingCart } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import { formatDate } from '@/utils/date'
import { formatNumber } from '@/utils/formatters'
import type { ShopItemDto } from '@/types'
import { RARITY_COLORS } from './cosmetic-utils'

interface ShopItemCardProps {
  item: ShopItemDto
  balance: number
  onBuy: (item: ShopItemDto) => void
}

export function ShopItemCard({ item, balance, onBuy }: Readonly<ShopItemCardProps>) {
  const { t } = useTranslation('gamification')
  const price = item.price ?? 0
  const canAfford = balance >= price
  const hasDiscount = item.original_price !== undefined && item.original_price > price

  function renderAction() {
    if (item.owned) {
      return (
        <Button
          variant="light"
          color="neutral"
          fullWidth
          disabled
          leftSection={<IconCheck size={16} stroke={1.5} aria-hidden="true" />}
        >
          {t('shop.item.owned')}
        </Button>
      )
    }
    return (
      <Button
        color="brand"
        fullWidth
        disabled={!canAfford}
        leftSection={<IconShoppingCart size={16} stroke={1.5} aria-hidden="true" />}
        onClick={() => onBuy(item)}
        aria-label={`${t('shop.item.buy')} ${item.name ?? ''}`}
      >
        {canAfford ? t('shop.item.buy') : t('shop.item.notEnough')}
      </Button>
    )
  }

  return (
    <Card component="article" withBorder padding="md" h="100%">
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
          {item.rarity ? (
            <Badge variant="light" color={RARITY_COLORS[item.rarity]} size="xs" w="fit-content">
              {t(`shop.rarity.${item.rarity}`)}
            </Badge>
          ) : null}
        </Stack>

        {item.description ? (
          <Text size="xs" c="dimmed" lineClamp={2}>
            {item.description}
          </Text>
        ) : null}

        <Stack component="footer" gap="xs" mt="auto">
          <Group gap="xs" align="baseline" wrap="wrap">
            <Text fw={700} size="lg" className={typography.tabularNums}>
              {t('coins', { amount: formatNumber(price) })}
            </Text>
            {hasDiscount ? (
              <Text size="xs" c="dimmed" td="line-through" className={typography.tabularNums}>
                {t('shop.item.originalPrice', { price: formatNumber(item.original_price ?? 0) })}
              </Text>
            ) : null}
          </Group>

          {item.available_until ? (
            <Text size="xs" c="dimmed">
              {t('shop.item.availableUntil', { date: formatDate(item.available_until) })}
            </Text>
          ) : null}

          {renderAction()}
        </Stack>
      </Stack>
    </Card>
  )
}
