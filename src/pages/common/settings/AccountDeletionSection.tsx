import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Button,
  Checkbox,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { PortalDialog } from '@/components/portal/PortalDialog'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import {
  useAccountDeletionStatusQuery,
  useCancelAccountDeletionMutation,
  useRequestAccountDeletionMutation,
} from '@/queries/useProfileQuery'
import { formatDateTime } from '@/utils/date'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

function isNotFoundError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null) {
    const record = error as {
      status?: unknown
      response?: { status?: unknown }
    }
    return record.status === 404 || record.response?.status === 404
  }
  return false
}

export function AccountDeletionSection() {
  const { t } = useTranslation('portal')
  const statusQuery = useAccountDeletionStatusQuery()
  const requestMutation = useRequestAccountDeletionMutation()
  const cancelMutation = useCancelAccountDeletionMutation()
  const [modalOpen, setModalOpen] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)

  const hasUnexpectedError = Boolean(
    statusQuery.error && !isNotFoundError(statusQuery.error)
  )
  const deletion =
    !statusQuery.isError && statusQuery.data?.scheduled_for
      ? statusQuery.data
      : null

  function handleOpenModal() {
    setAcknowledged(false)
    setModalOpen(true)
  }

  function handleCloseModal() {
    if (requestMutation.isPending) return
    setModalOpen(false)
    setAcknowledged(false)
  }

  async function handleConfirmDeletion() {
    if (!acknowledged) return
    try {
      await requestMutation.mutateAsync()
      setModalOpen(false)
      setAcknowledged(false)
      toast.success(t('security.deletion.requestedSuccess'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  async function handleCancelDeletion() {
    try {
      await cancelMutation.mutateAsync()
      toast.success(t('security.deletion.cancelledSuccess'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  if (deletion?.scheduled_for) {
    return (
      <Stack component="section" gap="md">
        <Title order={2} size="h3">
          {t('security.deletion.title')}
        </Title>

        <Alert
          variant="light"
          color="danger"
          icon={<IconAlertTriangle size={18} />}
        >
          <Stack gap="sm">
            <Text size="sm">
              {t('security.deletion.scheduledBanner', {
                date: formatDateTime(deletion.scheduled_for),
              })}
            </Text>
            {deletion.can_cancel !== false ? (
              <Button
                variant="light"
                color="brand"
                w="fit-content"
                loading={cancelMutation.isPending}
                onClick={() => void handleCancelDeletion()}
              >
                {t('security.deletion.cancelButton')}
              </Button>
            ) : null}
          </Stack>
        </Alert>
      </Stack>
    )
  }

  return (
    <Stack component="section" gap="md">
      {hasUnexpectedError ? (
        <QueryFeedback
          error={statusQuery.error}
          retry={() => void statusQuery.refetch()}
        />
      ) : null}

      <Paper withBorder p="md">
        <Stack gap="sm">
          <Title order={2} size="h3">
            {t('security.deletion.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('security.deletion.description')}
          </Text>
          <Button
            variant="light"
            color="danger"
            w="fit-content"
            onClick={handleOpenModal}
          >
            {t('security.deletion.requestButton')}
          </Button>
        </Stack>
      </Paper>

      {modalOpen ? (
        <PortalDialog
          title={t('security.deletion.modalTitle')}
          description={t('security.deletion.modalDescription')}
          onClose={handleCloseModal}
        >
          <Stack gap="md">
            <Checkbox
              label={t('security.deletion.ackLabel')}
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.currentTarget.checked)}
              disabled={requestMutation.isPending}
            />
            <Group justify="flex-end" gap="sm">
              <Button
                variant="default"
                disabled={requestMutation.isPending}
                onClick={handleCloseModal}
              >
                {t('cancel')}
              </Button>
              <Button
                color="danger"
                disabled={!acknowledged}
                loading={requestMutation.isPending}
                onClick={() => void handleConfirmDeletion()}
              >
                {t('security.deletion.confirmButton')}
              </Button>
            </Group>
          </Stack>
        </PortalDialog>
      ) : null}
    </Stack>
  )
}
