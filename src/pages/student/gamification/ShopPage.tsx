import { lazy, Suspense } from 'react'
import { Center, Container, Group, Loader, SegmentedControl, Stack, Tabs, Text, Title } from '@mantine/core'
import { IconBackpack, IconBuildingStore } from '@tabler/icons-react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { COSMETIC_TYPE_FILTERS, type CosmeticTypeFilter } from '@/components/gamification/cosmetic-utils'
import { CoinBalance } from '@/components/gamification/CoinBalance'
import { ShopItemsPanel } from '@/components/gamification/ShopItemsPanel'
import { useCosmeticShopQuery } from '@/queries/useCosmeticsQuery'
import { getApiError } from '@/lib/api-error'

const LazyInventoryPanel = lazy(() =>
  import('@/components/gamification/InventoryPanel').then((m) => ({ default: m.InventoryPanel }))
)

type ShopTab = 'shop' | 'inventory'

function parseTab(value: string | null): ShopTab {
  return value === 'inventory' ? 'inventory' : 'shop'
}

function parseTypeFilter(value: string | null): CosmeticTypeFilter {
  return COSMETIC_TYPE_FILTERS.find((filter) => filter === value) ?? 'ALL'
}

export default function ShopPage() {
  const { t } = useTranslation('gamification')
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const typeFilter = parseTypeFilter(searchParams.get('type'))
  const shopQuery = useCosmeticShopQuery()

  function updateParam(key: 'tab' | 'type', value: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set(key, value)
        return next
      },
      { replace: true }
    )
  }

  const filterOptions = COSMETIC_TYPE_FILTERS.map((value) => ({
    value,
    label: t(`shop.filter.${value}`),
  }))

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Group component="header" justify="space-between" align="flex-end" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Text size="xs" fw={600} c="brand" tt="uppercase">
              {t('eyebrow')}
            </Text>
            <Title order={1} size="h2">
              {t('shop.title')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('shop.description')}
            </Text>
          </Stack>
          <CoinBalance amount={shopQuery.data?.user_points} loading={shopQuery.isLoading} />
        </Group>

        <Tabs
          value={tab}
          keepMounted={false}
          onChange={(value) => {
            if (value) updateParam('tab', value)
          }}
          color="brand"
        >
          <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Tabs.List aria-label={t('shop.tabs.label')}>
                <Tabs.Tab
                  value="shop"
                  leftSection={<IconBuildingStore size={16} stroke={1.5} aria-hidden="true" />}
                >
                  {t('shop.tabs.shop')}
                </Tabs.Tab>
                <Tabs.Tab
                  value="inventory"
                  leftSection={<IconBackpack size={16} stroke={1.5} aria-hidden="true" />}
                >
                  {t('shop.tabs.inventory')}
                </Tabs.Tab>
              </Tabs.List>

              <SegmentedControl
                data={filterOptions}
                value={typeFilter}
                onChange={(value) => updateParam('type', value)}
                size="sm"
              />
            </Group>

            <Tabs.Panel value="shop">
              <ShopItemsPanel
                items={shopQuery.data?.items ?? []}
                balance={shopQuery.data?.user_points ?? 0}
                typeFilter={typeFilter}
                loading={shopQuery.isLoading}
                error={shopQuery.isError ? getApiError(shopQuery.error, t('shop.loadError')) : null}
                onRetry={() => void shopQuery.refetch()}
              />
            </Tabs.Panel>

            <Tabs.Panel value="inventory">
              <Suspense
                fallback={
                  <Center py="md">
                    <Loader size="sm" color="brand" />
                  </Center>
                }
              >
                <LazyInventoryPanel
                  typeFilter={typeFilter}
                  onGoShop={() => updateParam('tab', 'shop')}
                />
              </Suspense>
            </Tabs.Panel>
          </Stack>
        </Tabs>
      </Stack>
    </Container>
  )
}
