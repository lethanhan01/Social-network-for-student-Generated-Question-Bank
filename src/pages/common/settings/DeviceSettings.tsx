import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconShieldCheck,
} from '@tabler/icons-react'
import { PortalDialog } from '@/components/portal/PortalDialog'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import {
  useDevicesQuery,
  useRevokeDeviceMutation,
} from '@/hooks/queries/usePortalQuery'
import { formatDateTime } from '@/utils/date'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { DeviceResponse } from '@/types'

export function DeviceSettings() {
  const { t } = useTranslation('portal')
  const query = useDevicesQuery()
  const revoke = useRevokeDeviceMutation()
  const [selected, setSelected] = useState<DeviceResponse | null>(null)

  async function handleRevoke() {
    if (!selected?.device_id) return
    try {
      await revoke.mutateAsync(selected.device_id)
      setSelected(null)
      toast.success(t('devices.revoked'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  return (
    <Stack component="section" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {t('devices.title')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('devices.description')}
        </Text>
      </Stack>

      <QueryFeedback
        loading={query.isLoading}
        error={query.error}
        retry={() => void query.refetch()}
      />

      {!query.isLoading && !query.error && !query.data?.devices?.length ? (
        <Paper withBorder radius="md" p="xl">
          <Text size="sm" c="dimmed" ta="center">
            {t('devices.empty')}
          </Text>
        </Paper>
      ) : null}

      {query.data?.devices?.map((device) => {
        const isMobile =
          device.platform === 'ANDROID' || device.platform === 'IOS'
        return (
          <Paper key={device.device_id} component="article" withBorder radius="md" p="md">
            <Group justify="space-between" wrap="wrap" gap="md">
              <Group gap="md" wrap="nowrap" miw={0} flex={1}>
                <ThemeIcon size="lg" radius="md" variant="light" color="brand">
                  {isMobile ? (
                    <IconDeviceMobile size={20} />
                  ) : (
                    <IconDeviceDesktop size={20} />
                  )}
                </ThemeIcon>
                <Stack gap={2} miw={0} flex={1}>
                  <Title order={3} size="h5" lineClamp={1}>
                    {device.device_name || device.platform}
                  </Title>
                  <Text size="xs" c="dimmed">
                    {formatDateTime(device.last_active_at)}
                  </Text>
                </Stack>
              </Group>

              {device.is_current_device ? (
                <Badge
                  variant="light"
                  color="success"
                  leftSection={<IconShieldCheck size={14} />}
                >
                  {t('devices.current')}
                </Badge>
              ) : (
                <Button
                  variant="light"
                  color="danger"
                  size="sm"
                  disabled={!device.device_id || revoke.isPending}
                  onClick={() => setSelected(device)}
                >
                  {t('devices.revoke')}
                </Button>
              )}
            </Group>
          </Paper>
        )
      })}

      {selected ? (
        <PortalDialog
          title={t('devices.revoke')}
          description={t('devices.confirm', {
            name: selected.device_name || selected.platform,
          })}
          onClose={() => {
            if (!revoke.isPending) setSelected(null)
          }}
        >
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              disabled={revoke.isPending}
              onClick={() => setSelected(null)}
            >
              {t('cancel')}
            </Button>
            <Button
              color="danger"
              loading={revoke.isPending}
              onClick={() => void handleRevoke()}
            >
              {t('confirm')}
            </Button>
          </Group>
        </PortalDialog>
      ) : null}
    </Stack>
  )
}
