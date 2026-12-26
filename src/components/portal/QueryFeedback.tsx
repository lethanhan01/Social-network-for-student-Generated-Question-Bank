import { useTranslation } from 'react-i18next'
import { Alert, Button, Center, Group, Loader, Stack, Text } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { getApiError } from '@/lib/api-error'

export function QueryFeedback({
  loading,
  error,
  retry,
}: Readonly<{
  loading?: boolean
  error?: unknown
  retry?: () => void
}>) {
  const { t } = useTranslation('portal')

  if (loading) {
    return (
      <Center component="output" py="lg">
        <Group gap="xs">
          <Loader size="sm" color="brand" aria-hidden="true" />
          <Text size="sm" c="dimmed">
            {t('loading')}
          </Text>
        </Group>
      </Center>
    )
  }

  if (!error) return null

  return (
    <Alert
      color="danger"
      variant="light"
      role="alert"
      icon={<IconAlertCircle size={18} />}
    >
      <Stack gap="xs">
        <Text size="sm">{getApiError(error, t('error'))}</Text>
        {retry ? (
          <Button
            variant="light"
            color="danger"
            size="xs"
            w="fit-content"
            onClick={retry}
          >
            {t('retry')}
          </Button>
        ) : null}
      </Stack>
    </Alert>
  )
}
