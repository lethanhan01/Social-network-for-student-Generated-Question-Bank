import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Group,
  Modal,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconBuildingStore, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useBuyCosmeticMutation } from '@/hooks/queries/useCosmeticsQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { formatNumber } from '@/utils/formatters'
import type { ShopItemDto } from '@/types'
import { ShopItemCard } from './ShopItemCard'
import { matchesTypeFilter, type CosmeticTypeFilter } from './cosmetic-utils'

interface ShopItemsPanelProps {
  items: ShopItemDto[]
  balance: number
  typeFilter: CosmeticTypeFilter
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const SKELETON_KEYS = ['s-1', 's-2', 's-3', 's-4'] as const

export function ShopItemsPanel({
  items,
  balance,
  typeFilter,
  loading,
  error,
  onRetry,
}: Readonly<ShopItemsPanelProps>) {
  const { t } = useTranslation(['gamification', 'common'])
  const [pendingItem, setPendingItem] = useState<ShopItemDto | null>(null)
  const buyMutation = useBuyCosmeticMutation()

  const visibleItems = items.filter((item) => matchesTypeFilter(item.type, typeFilter))

  function handleConfirmBuy() {
    if (!pendingItem?.cosmetic_id) return
    const itemName = pendingItem.name ?? ''
    buyMutation.mutate(pendingItem.cosmetic_id, {
      onSuccess: () => {
        toast.success(t('shop.buySuccess', { name: itemName }), {
          description: t('shop.buySuccessDescription'),
        })
        setPendingItem(null)
      },
      onError: (err) => {
        toast.error(t('shop.buyError'), { description: getApiError(err) })
      },
    })
  }

  function handleCloseModal() {
    if (!buyMutation.isPending) {
      setPendingItem(null)
    }
  }

  if (loading) {
    return (
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="md">
        {SKELETON_KEYS.map((key) => (
          <Card key={key} withBorder radius="md" padding="md">
            <Stack gap="sm">
              <Skeleton h={180} radius="sm" />
              <Skeleton h={18} w="70%" radius="sm" />
              <Skeleton h={14} w="40%" radius="sm" />
              <Skeleton h={36} radius="md" mt="sm" />
            </Stack>
          </Card>
        ))}
      </SimpleGrid>
    )
  }

  if (error) {
    return (
      <Alert
        color="danger"
        variant="light"
        radius="md"
        icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Text size="sm">{error}</Text>
          {onRetry ? (
            <Button
              variant="light"
              color="danger"
              size="xs"
              leftSection={<IconRefresh size={14} stroke={1.5} aria-hidden="true" />}
              onClick={onRetry}
            >
              {t('common:button.retry')}
            </Button>
          ) : null}
        </Group>
      </Alert>
    )
  }

  if (visibleItems.length === 0) {
    return (
      <Paper withBorder radius="md" p="xl">
        <Stack align="center" gap="xs">
          <ThemeIcon variant="light" color="neutral" size="lg" radius="md" aria-hidden="true">
            <IconBuildingStore size={20} stroke={1.5} />
          </ThemeIcon>
          <Title order={2} size="h4">
            {t('shop.empty')}
          </Title>
          <Text size="sm" c="dimmed" ta="center">
            {t('shop.emptyDescription')}
          </Text>
        </Stack>
      </Paper>
    )
  }

  return (
    <>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="md">
        {visibleItems.map((item) => (
          <ShopItemCard
            key={item.cosmetic_id ?? item.name}
            item={item}
            balance={balance}
            onBuy={setPendingItem}
          />
        ))}
      </SimpleGrid>

      <Modal
        opened={Boolean(pendingItem)}
        onClose={handleCloseModal}
        title={t('shop.confirm.title')}
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t('shop.confirm.description', {
              name: pendingItem?.name ?? '',
              price: formatNumber(pendingItem?.price ?? 0),
            })}
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button variant="default" disabled={buyMutation.isPending} onClick={handleCloseModal}>
              {t('minigames.cancel')}
            </Button>
            <Button color="brand" loading={buyMutation.isPending} onClick={handleConfirmBuy}>
              {t('shop.confirm.action')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}
