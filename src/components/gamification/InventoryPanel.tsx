import {
  Alert,
  Button,
  Card,
  Grid,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconBackpack, IconBuildingStore, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import typography from '@/styles/typography.module.css'
import {
  useMyInventoryQuery,
  useToggleEquipCosmeticMutation,
} from '@/hooks/queries/useCosmeticsQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { InventoryItemDto } from '@/types'
import { InventoryItemCard } from './InventoryItemCard'
import { getEquippedIds, matchesTypeFilter, type CosmeticTypeFilter } from './cosmetic-utils'

interface InventoryPanelProps {
  typeFilter: CosmeticTypeFilter
  onGoShop: () => void
}

const SKELETON_KEYS = ['inv-1', 'inv-2', 'inv-3', 'inv-4'] as const

export function InventoryPanel({ typeFilter, onGoShop }: Readonly<InventoryPanelProps>) {
  const { t } = useTranslation(['gamification', 'common'])
  const inventoryQuery = useMyInventoryQuery()
  const toggleEquipMutation = useToggleEquipCosmeticMutation()

  function handleToggleEquip(item: InventoryItemDto, equip: boolean) {
    if (!item.cosmetic_id) return
    const itemName = item.name ?? ''
    toggleEquipMutation.mutate(
      { cosmeticId: item.cosmetic_id, equip },
      {
        onSuccess: () => {
          toast.success(
            equip
              ? t('shop.inventory.equipSuccess', { name: itemName })
              : t('shop.inventory.unequipSuccess', { name: itemName })
          )
        },
        onError: (err) => {
          toast.error(t('shop.inventory.equipError'), { description: getApiError(err) })
        },
      }
    )
  }

  if (inventoryQuery.isLoading) {
    return (
      <Stack gap="md">
        <Paper withBorder radius="md" p="md">
          <Skeleton h={48} radius="sm" />
        </Paper>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="md">
          {SKELETON_KEYS.map((key) => (
            <Card key={key} withBorder radius="md" padding="md">
              <Stack gap="sm">
                <Skeleton h={180} radius="sm" />
                <Skeleton h={18} w="70%" radius="sm" />
                <Skeleton h={36} radius="md" mt="sm" />
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      </Stack>
    )
  }

  if (inventoryQuery.isError) {
    return (
      <Alert
        color="danger"
        variant="light"
        radius="md"
        icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Text size="sm">{getApiError(inventoryQuery.error, t('shop.inventory.loadError'))}</Text>
          <Button
            variant="light"
            color="danger"
            size="xs"
            leftSection={<IconRefresh size={14} stroke={1.5} aria-hidden="true" />}
            onClick={() => void inventoryQuery.refetch()}
          >
            {t('common:button.retry')}
          </Button>
        </Group>
      </Alert>
    )
  }

  const summary = inventoryQuery.data?.summary
  const completionPercent = summary?.collection_completion_percent ?? 0
  const equippedIds = getEquippedIds(inventoryQuery.data?.currently_equipped)
  const visibleItems = (inventoryQuery.data?.inventory ?? []).filter((item) =>
    matchesTypeFilter(item.type, typeFilter)
  )
  const pendingId = toggleEquipMutation.isPending
    ? toggleEquipMutation.variables?.cosmeticId
    : undefined

  return (
    <Stack component="section" gap="md" aria-labelledby="inventory-summary-heading">
      <Paper component="section" withBorder radius="md" p="md">
        <Grid align="center" gap="md">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Stack gap={4}>
              <Title order={2} size="h5" id="inventory-summary-heading">
                {t('shop.inventory.summaryTitle')}
              </Title>
              <Group gap={4}>
                <Text size="sm" c="dimmed">
                  {t('shop.inventory.unlocked')}:
                </Text>
                <Text size="sm" fw={700} className={typography.tabularNums}>
                  {summary?.total_unlocked ?? 0}
                </Text>
              </Group>
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 8 }}>
            <Stack gap={6}>
              <Group justify="space-between" gap="xs">
                <Text size="xs" c="dimmed" fw={500}>
                  {t('shop.inventory.completion')}
                </Text>
                <Text size="xs" fw={600} className={typography.tabularNums}>
                  {`${completionPercent}%`}
                </Text>
              </Group>
              <Progress
                value={completionPercent}
                color="brand"
                radius="xl"
                size="md"
                aria-label={t('shop.inventory.completion')}
              />
            </Stack>
          </Grid.Col>
        </Grid>
      </Paper>

      {visibleItems.length > 0 ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="md">
          {visibleItems.map((item) => (
            <InventoryItemCard
              key={item.cosmetic_id ?? item.name}
              item={item}
              equipped={item.cosmetic_id !== undefined && equippedIds.has(item.cosmetic_id)}
              pending={pendingId !== undefined && pendingId === item.cosmetic_id}
              onToggleEquip={handleToggleEquip}
            />
          ))}
        </SimpleGrid>
      ) : (
        <Paper withBorder radius="md" p="xl">
          <Stack align="center" gap="xs">
            <ThemeIcon variant="light" color="neutral" size="lg" radius="md" aria-hidden="true">
              <IconBackpack size={20} stroke={1.5} />
            </ThemeIcon>
            <Title order={3} size="h4">
              {t('shop.inventory.empty')}
            </Title>
            <Text size="sm" c="dimmed" ta="center">
              {t('shop.inventory.emptyDescription')}
            </Text>
            <Button
              color="brand"
              mt="xs"
              leftSection={<IconBuildingStore size={16} stroke={1.5} aria-hidden="true" />}
              onClick={onGoShop}
            >
              {t('shop.inventory.goShop')}
            </Button>
          </Stack>
        </Paper>
      )}
    </Stack>
  )
}
