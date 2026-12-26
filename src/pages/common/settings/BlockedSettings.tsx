import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import { PortalDialog } from '@/components/portal/PortalDialog'
import { useBlockedSettings } from '@/hooks/queries/useBlockedSettings'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { BlockedUserDto } from '@/types'

export function BlockedSettings() {
  const { t } = useTranslation('portal')
  const { query, mutation } = useBlockedSettings()
  const [selected, setSelected] = useState<BlockedUserDto | null>(null)

  async function handleUnblock() {
    if (!selected?.user_id) return
    try {
      await mutation.mutateAsync(selected.user_id)
      setSelected(null)
      toast.success(t('saved'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  const items = query.data?.pages.flatMap((page) => page.items ?? []) ?? []

  return (
    <Stack component="section" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {t('blocked.title')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('blocked.description')}
        </Text>
      </Stack>

      <QueryFeedback
        loading={query.isLoading}
        error={query.error}
        retry={() => void query.refetch()}
      />

      {!query.isLoading && !query.error && items.length === 0 ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="sm" c="dimmed" ta="center">
            {t('blocked.empty')}
          </Text>
        </Paper>
      ) : null}

      {items.map((item) => (
        <Paper key={item.user_id} component="article" withBorder radius="md" p="md">
          <Group justify="space-between" wrap="nowrap" gap="md">
            <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
              <Avatar
                src={item.avatar_url ?? undefined}
                alt={item.full_name ?? ''}
                radius="xl"
                color="brand"
              />
              <Title order={3} size="h5" lineClamp={1}>
                {item.full_name}
              </Title>
            </Group>
            <Button
              variant="default"
              size="sm"
              disabled={!item.user_id}
              onClick={() => setSelected(item)}
            >
              {t('blocked.unblock')}
            </Button>
          </Group>
        </Paper>
      ))}

      {query.hasNextPage ? (
        <Button
          variant="default"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {t('more')}
        </Button>
      ) : null}

      {selected ? (
        <PortalDialog
          title={t('blocked.unblock')}
          description={t('blocked.confirm', { name: selected.full_name })}
          onClose={() => {
            if (!mutation.isPending) setSelected(null)
          }}
        >
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              onClick={() => setSelected(null)}
              disabled={mutation.isPending}
            >
              {t('cancel')}
            </Button>
            <Button
              color="brand"
              loading={mutation.isPending}
              onClick={() => void handleUnblock()}
            >
              {t('confirm')}
            </Button>
          </Group>
        </PortalDialog>
      ) : null}
    </Stack>
  )
}
