import { Group, Paper, Skeleton, Text, ThemeIcon } from '@mantine/core'
import { IconCoins } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import typography from '@/styles/typography.module.css'
import { formatNumber } from '@/utils/formatters'

interface CoinBalanceProps {
  amount?: number
  loading?: boolean
}

export function CoinBalance({ amount, loading = false }: Readonly<CoinBalanceProps>) {
  const { t } = useTranslation('gamification')

  return (
    <Paper
      component="section"
      aria-label={t('shop.balance')}
      withBorder
      radius="md"
      px="md"
      py="xs"
    >
      <Group gap="xs" wrap="nowrap">
        <ThemeIcon variant="light" color="warning" size="md" radius="md" aria-hidden="true">
          <IconCoins size={18} stroke={1.5} />
        </ThemeIcon>
        <Text size="xs" c="dimmed">
          {t('shop.balance')}
        </Text>
        {loading ? (
          <Skeleton h={20} w={80} radius="sm" />
        ) : (
          <Text fw={700} size="md" className={typography.tabularNums}>
            {t('coins', { amount: formatNumber(amount ?? 0) })}
          </Text>
        )}
      </Group>
    </Paper>
  )
}
