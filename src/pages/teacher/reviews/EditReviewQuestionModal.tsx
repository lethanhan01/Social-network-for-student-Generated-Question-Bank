import { useState, type FormEvent } from 'react'
import { IconAlertCircle } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  Paper,
  Radio,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { useEditQuestionMutation } from '@/hooks/queries/useReviewQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { LiveSessionQuestionReviewDto } from '@/types/review.types'

interface EditReviewQuestionModalProps {
  question: LiveSessionQuestionReviewDto
  onClose: () => void
}

export function EditReviewQuestionModal({
  question,
  onClose,
}: Readonly<EditReviewQuestionModalProps>) {
  const { t } = useTranslation('academic')
  const initialOptions = question.options ?? []
  const initialCorrect =
    initialOptions.find((opt) => opt.is_correct)?.key ??
    question.correct_answer ??
    initialOptions[0]?.key ??
    ''

  const [content, setContent] = useState(question.content ?? '')
  const [options, setOptions] = useState(() =>
    initialOptions.map((opt) => ({
      key: opt.key ?? '',
      text: opt.text ?? '',
      media_url: opt.media_url,
    }))
  )
  const [correctKey, setCorrectKey] = useState(initialCorrect)
  const [explanation, setExplanation] = useState(question.explanation ?? '')
  const [autoApprove, setAutoApprove] = useState(false)
  const [errors, setErrors] = useState<{ content?: string; options?: string; correct?: string }>({})
  const editMutation = useEditQuestionMutation()

  const errorMessages = [errors.content, errors.options, errors.correct].filter(
    (msg): msg is string => Boolean(msg)
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: { content?: string; options?: string; correct?: string } = {}
    if (!content.trim()) {
      nextErrors.content = t('teacher.reviews.editModal.contentRequired')
    }
    if (options.length === 0 || options.some((opt) => !opt.text.trim())) {
      nextErrors.options = t('teacher.reviews.editModal.optionsRequired')
    }
    if (!correctKey || !options.some((opt) => opt.key === correctKey)) {
      nextErrors.correct = t('teacher.reviews.editModal.correctRequired')
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    if (!question.question_id) return
    try {
      await editMutation.mutateAsync({
        questionId: question.question_id,
        payload: {
          content: content.trim(),
          options: options.map((opt) => ({
            key: opt.key,
            text: opt.text.trim(),
            media_url: opt.media_url,
            is_correct: opt.key === correctKey,
          })),
          explanation: explanation.trim(),
          auto_approve: autoApprove,
        },
      })
      toast.success(t('teacher.reviews.editModal.success'))
      onClose()
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.editModal.error')))
    }
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!editMutation.isPending) onClose()
      }}
      title={t('teacher.reviews.editModal.title', { id: question.question_id ?? 0 })}
      size="xl"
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
            label={t('teacher.reviews.editModal.contentLabel')}
            withAsterisk
            rows={3}
            value={content}
            error={Boolean(errors.content)}
            disabled={editMutation.isPending}
            onChange={(event) => {
              setContent(event.currentTarget.value)
              setErrors((prev) => ({ ...prev, content: undefined }))
            }}
          />

          <Paper component="section" withBorder radius="md" p="md">
            <Radio.Group
              value={correctKey}
              label={t('teacher.reviews.editModal.optionsLegend')}
              onChange={(value) => {
                setCorrectKey(value)
                setErrors((prev) => ({ ...prev, correct: undefined }))
              }}
            >
              <Stack gap="xs" mt="xs">
                {options.map((opt, index) => (
                  <Group key={opt.key} gap="sm" wrap="nowrap" align="center">
                    <Radio
                      value={opt.key}
                      label={opt.key}
                      aria-label={t('teacher.reviews.editModal.correctAria', { key: opt.key })}
                      disabled={editMutation.isPending}
                    />
                    <TextInput
                      flex={1}
                      value={opt.text}
                      aria-label={t('teacher.reviews.editModal.optionPlaceholder', {
                        key: opt.key,
                      })}
                      placeholder={t('teacher.reviews.editModal.optionPlaceholder', {
                        key: opt.key,
                      })}
                      disabled={editMutation.isPending}
                      onChange={(event) => {
                        const nextText = event.currentTarget.value
                        setOptions((prev) =>
                          prev.map((item, idx) =>
                            idx === index ? { ...item, text: nextText } : item
                          )
                        )
                        setErrors((prev) => ({ ...prev, options: undefined }))
                      }}
                    />
                  </Group>
                ))}
              </Stack>
            </Radio.Group>
          </Paper>

          <Textarea
            label={t('teacher.reviews.editModal.explanationLabel')}
            rows={3}
            value={explanation}
            disabled={editMutation.isPending}
            onChange={(event) => setExplanation(event.currentTarget.value)}
          />

          <Checkbox
            checked={autoApprove}
            disabled={editMutation.isPending}
            onChange={(event) => setAutoApprove(event.currentTarget.checked)}
            label={t('teacher.reviews.editModal.autoApproveLabel')}
          />

          {errorMessages.length > 0 ? (
            <Alert
              variant="light"
              color="danger"
              radius="md"
              role="alert"
              icon={<IconAlertCircle size={16} stroke={1.5} aria-hidden="true" />}
            >
              <Stack gap={4}>
                {errorMessages.map((msg) => (
                  <Text key={msg} size="xs">
                    {msg}
                  </Text>
                ))}
              </Stack>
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
              disabled={editMutation.isPending}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" mih={44} loading={editMutation.isPending}>
              {t('teacher.reviews.editModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
