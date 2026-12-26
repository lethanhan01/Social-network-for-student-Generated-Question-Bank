import { useMemo } from 'react'
import { Box, Button, Group, Modal, Stack, Text, Textarea } from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useReportQuestionMutation } from '@/queries/useAcademicQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

export interface ReportQuestionModalProps {
  questionId: number
  opened: boolean
  onClose: () => void
}

interface ReportQuestionFormValues {
  description: string
}

export function ReportQuestionModal({
  questionId,
  opened,
  onClose,
}: Readonly<ReportQuestionModalProps>) {
  const { t } = useTranslation('academic')
  const mutation = useReportQuestionMutation(questionId)

  const schema = useMemo(
    () =>
      z.object({
        description: z
          .string()
          .trim()
          .min(5, t('practice.reportModal.tooShort'))
          .max(1000, t('practice.reportModal.tooLong')),
      }),
    [t]
  )

  const form = useForm<ReportQuestionFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      description: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  function handleClose() {
    if (!mutation.isPending) {
      onClose()
    }
  }

  async function handleSubmit(values: ReportQuestionFormValues) {
    if (mutation.isPending) return
    try {
      await mutation.mutateAsync({ description: values.description.trim() })
      toast.success(t('practice.reportModal.success'))
      form.reset()
      onClose()
    } catch (cause) {
      form.setFieldError('description', getApiError(cause, t('saveError')))
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={t('practice.reportModal.title')}
      size="md"
      centered
      closeButtonProps={{ 'aria-label': t('close') }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t('practice.reportModal.description')}
          </Text>

          <Textarea
            label={t('practice.reportModal.fieldLabel')}
            placeholder={t('practice.reportModal.placeholder')}
            rows={4}
            maxLength={1000}
            withAsterisk
            disabled={mutation.isPending}
            key={form.key('description')}
            {...form.getInputProps('description')}
          />

          <Group justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="default"
              disabled={mutation.isPending}
              onClick={handleClose}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="danger" loading={mutation.isPending}>
              {t('practice.reportModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
