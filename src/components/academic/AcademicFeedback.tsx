import { Alert, Button, Loader, Paper, Stack, Text, ThemeIcon } from '@mantine/core'
import { IconAlertCircle, IconInbox, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { getApiError } from '@/lib/api-error'

export function AcademicFeedback({
  pending,
  error,
  empty,
  onRetry,
}: Readonly<{
  pending?: boolean
  error?: unknown
  empty?: string
  onRetry?: () => unknown
}>) {
  const { t } = useTranslation('academic')

  if (error) {
    return (
      <Alert
        variant="light"
        color="danger"
        radius="md"
        role="alert"
        icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
      >
        <Stack gap="sm" align="flex-start">
          <Text size="sm">{getApiError(error, t('loadError'))}</Text>
          {onRetry ? (
            <Button
              variant="light"
              color="danger"
              size="xs"
              leftSection={<IconRefresh size={14} stroke={1.5} aria-hidden="true" />}
              onClick={() => {
                void onRetry()
              }}
            >
              {t('retry')}
            </Button>
          ) : null}
        </Stack>
      </Alert>
    )
  }

  return (
    <Paper component="section" withBorder radius="md" p="xl" aria-live="polite">
      <Stack align="center" gap="sm" role="status">
        {pending ? (
          <Loader size="sm" color="brand" />
        ) : (
          <ThemeIcon variant="light" color="neutral" size="lg" radius="md">
            <IconInbox size={20} stroke={1.5} aria-hidden="true" />
          </ThemeIcon>
        )}
        <Text size="sm" c="dimmed" ta="center">
          {pending ? t('loading') : empty}
        </Text>
      </Stack>
    </Paper>
  )
}
