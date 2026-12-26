import { useState, type FormEvent } from 'react'
import { IconAlertCircle } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { Alert, Box, Button, Divider, Group, Modal, Stack, Textarea } from '@mantine/core'

interface RejectQuestionsModalProps {
  questionIds: number[]
  loading: boolean
  onConfirm: (reason: string) => Promise<void>
  onClose: () => void
}

export function RejectQuestionsModal({
  questionIds,
  loading,
  onConfirm,
  onClose,
}: Readonly<RejectQuestionsModalProps>) {
  const { t } = useTranslation('academic')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | undefined>()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = reason.trim()
    if (!trimmed) {
      setError(t('teacher.reviews.rejectModal.reasonRequired'))
      return
    }
    setError(undefined)
    await onConfirm(trimmed)
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!loading) onClose()
      }}
      title={t('teacher.reviews.rejectModal.title', { count: questionIds.length })}
      size="md"
      centered
    >
      <Box
        component="form"
        onSubmit={(event) => {
          void handleSubmit(event)
        }}
        noValidate
      >
        <Stack gap="md">
          <Textarea
            label={t('teacher.reviews.rejectModal.reasonLabel')}
            placeholder={t('teacher.reviews.rejectModal.reasonPlaceholder')}
            withAsterisk
            rows={4}
            value={reason}
            error={Boolean(error)}
            disabled={loading}
            onChange={(event) => {
              setReason(event.currentTarget.value)
              if (error) setError(undefined)
            }}
          />

          {error ? (
            <Alert
              variant="light"
              color="danger"
              radius="md"
              role="alert"
              icon={<IconAlertCircle size={16} stroke={1.5} aria-hidden="true" />}
            >
              {error}
            </Alert>
          ) : null}

          <Divider />

          <Group component="footer" justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              mih={44}
              onClick={onClose}
              disabled={loading}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="danger" mih={44} loading={loading}>
              {t('teacher.reviews.rejectModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
