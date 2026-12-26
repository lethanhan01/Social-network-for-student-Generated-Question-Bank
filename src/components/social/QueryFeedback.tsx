import { useTranslation } from 'react-i18next'
import { Button, Center, Loader, Stack, Text } from '@mantine/core'
import { getApiError } from '@/lib/api-error'

interface QueryFeedbackProps {
  pending?: boolean
  error?: unknown
  onRetry: () => unknown
}

export function QueryFeedback({ pending, error, onRetry }: Readonly<QueryFeedbackProps>) {
  const { t } = useTranslation()

  return (
    <Stack component="section" aria-live="polite" align="center" gap="sm" p="md">
      {pending ? (
        <Center>
          <Loader size="sm" color="brand" />
        </Center>
      ) : null}
      <Text role={pending ? 'status' : 'alert'} size="sm" ta="center" c={pending ? 'dimmed' : 'danger'}>
        {pending ? t('zone2.loading') : getApiError(error, t('zone2.loadError'))}
      </Text>
      {!pending ? (
        <Button
          variant="outline"
          color="neutral"
          size="sm"
          onClick={() => {
            void onRetry()
          }}
        >
          {t('zone2.retry')}
        </Button>
      ) : null}
    </Stack>
  )
}
