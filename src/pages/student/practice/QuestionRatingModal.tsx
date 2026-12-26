import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Checkbox, Group, Modal, Select, Stack, Textarea } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useRateQuestionMutation } from '@/hooks/queries/useAcademicQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

export function QuestionRatingModal({
  questionId,
  onClose,
}: Readonly<{ questionId: number; onClose: () => void }>) {
  const { t } = useTranslation('academic')
  const mutation = useRateQuestionMutation(questionId)
  const [score, setScore] = useState('3')
  const [isError, setIsError] = useState(false)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    if (isError && !comment.trim()) {
      setError(t('rating.needComment'))
      return
    }
    try {
      await mutation.mutateAsync({
        rating: isError ? 0 : Number(score),
        is_error: isError,
        comment: comment.trim() || undefined,
      })
      toast.success(t('rating.saved'))
      onClose()
    } catch (cause) {
      setError(getApiError(cause, t('saveError')))
    }
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!mutation.isPending) onClose()
      }}
      title={t('practice.rate')}
      centered
    >
      <Box component="form" onSubmit={submit} noValidate>
        <Stack gap="md">
          <Select
            label={t('rating.score')}
            value={isError ? '0' : score}
            disabled={isError || mutation.isPending}
            allowDeselect={false}
            onChange={(value) => {
              if (value) {
                setScore(value)
                setError('')
              }
            }}
            data={([0, 1, 2, 3, 4] as const).map((value) => ({
              value: String(value),
              label: t(`rating.${value}`),
            }))}
          />

          <Checkbox
            label={t('rating.report')}
            checked={isError}
            disabled={mutation.isPending}
            onChange={(event) => {
              setIsError(event.currentTarget.checked)
              setError('')
            }}
          />

          <Textarea
            label={t('rating.comment')}
            withAsterisk={isError}
            value={comment}
            disabled={mutation.isPending}
            autosize
            minRows={3}
            onChange={(event) => {
              setComment(event.currentTarget.value)
              setError('')
            }}
          />

          {error ? (
            <Alert
              variant="light"
              color="danger"
              radius="md"
              role="alert"
              icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
            >
              {error}
            </Alert>
          ) : null}

          <Group justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="default"
              disabled={mutation.isPending}
              onClick={onClose}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" loading={mutation.isPending}>
              {t('rating.send')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
