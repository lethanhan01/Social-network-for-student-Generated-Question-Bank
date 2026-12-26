import { useTranslation } from 'react-i18next'
import { Divider, Stack, Switch, Text, Title } from '@mantine/core'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import {
  usePushSettingsQuery,
  useUpdatePushMutation,
} from '@/hooks/queries/usePortalQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { UpdatePushSettingsRequestDto } from '@/types'
import { QuietHoursForm } from './QuietHoursForm'

const PUSH_KEYS = [
  'push_enabled',
  'sound_enabled',
  'vibration_enabled',
] as const

export function PushSettings() {
  const { t } = useTranslation('portal')
  const query = usePushSettingsQuery()
  const mutation = useUpdatePushMutation()

  async function handleUpdate(payload: UpdatePushSettingsRequestDto) {
    try {
      await mutation.mutateAsync(payload)
      toast.success(t('saved'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  return (
    <Stack component="section" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {t('push.title')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('push.description')}
        </Text>
      </Stack>

      <QueryFeedback
        loading={query.isLoading}
        error={query.error}
        retry={() => void query.refetch()}
      />

      {query.data ? (
        <Stack gap="sm">
          {PUSH_KEYS.map((key, index) => (
            <Stack key={key} gap="sm">
              {index > 0 ? <Divider /> : null}
              <Switch
                label={t(`push.${key}`)}
                description={t(`push.${key}Description`)}
                checked={!!query.data[key]}
                disabled={mutation.isPending}
                onChange={(event) =>
                  void handleUpdate({ [key]: event.currentTarget.checked })
                }
              />
            </Stack>
          ))}
        </Stack>
      ) : null}

      {query.data ? <QuietHoursForm initial={query.data.quiet_hours} /> : null}
    </Stack>
  )
}
