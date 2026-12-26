import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { IconFlag } from '@tabler/icons-react'
import { Box, Button, Group, Paper, Select, Stack, Text, Textarea, ThemeIcon } from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { PortalDialog } from '@/components/portal/PortalDialog'
import { reportDescriptionSchema } from '@/components/portal/portal.schemas'
import { useReportMutation } from '@/hooks/queries/useReportMutation'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import classes from './social.module.css'
import type { CreateReportRequestDto } from '@/types'

export interface ReportModalProps {
  isOpen: boolean
  targetType?: 'POST' | 'COMMENT' | 'USER'
  targetId?: number
  postId?: number
  onClose: () => void
}

type Reason = CreateReportRequestDto['violation_type']
const reasons: Reason[] = ['SPAM', 'HARASSMENT', 'HATE_STATEMENT', 'OTHER']

interface ReportFormValues {
  reason: Reason
  description: string
}

function ReportForm({
  targetType = 'POST',
  targetId,
  postId,
  onClose,
}: Omit<ReportModalProps, 'isOpen'>) {
  const { t } = useTranslation('portal')
  const mutation = useReportMutation()

  const schema = useMemo(
    () =>
      z.object({
        reason: z.enum(['SPAM', 'HARASSMENT', 'HATE_STATEMENT', 'OTHER']),
        description: reportDescriptionSchema.refine(() => true, {
          message: t('report.invalid'),
        }),
      }),
    [t]
  )

  const form = useForm<ReportFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      reason: 'SPAM',
      description: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  async function handleSubmit(values: ReportFormValues) {
    if (mutation.isPending) return
    const id = targetId ?? postId ?? 0
    if (!Number.isSafeInteger(id) || id <= 0) {
      form.setFieldError('description', t('report.invalid'))
      return
    }
    try {
      await mutation.mutateAsync({
        target_type: targetType,
        target_id: id,
        violation_type: values.reason,
        description: values.description.trim() || undefined,
      })
      toast.success(t('report.success'))
      onClose()
    } catch (cause) {
      form.setFieldError('description', getApiError(cause, t('error')))
    }
  }

  const handleClose = () => {
    if (!mutation.isPending) onClose()
  }

  const descriptionError = form.errors.description

  return (
    <PortalDialog
      title={t('report.title')}
      description={t('report.description')}
      onClose={handleClose}
    >
      <Paper className={classes.lecturerNote}>
        <Group align="flex-start" gap="sm" wrap="nowrap">
          <ThemeIcon variant="transparent" color="brand" size="sm">
            <IconFlag size={18} aria-hidden="true" />
          </ThemeIcon>
          <Text size="sm" flex={1}>
            {t('report.guideline')}
          </Text>
        </Group>
      </Paper>

      <Box
        component="form"
        noValidate
        aria-label={t('report.title')}
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          <Select
            label={t('report.reason')}
            aria-label={t('report.reason')}
            withAsterisk
            allowDeselect={false}
            disabled={mutation.isPending}
            data={reasons.map((value) => ({
              value,
              label: t(`report.reasons.${value}`),
            }))}
            key={form.key('reason')}
            {...form.getInputProps('reason')}
          />

          <Textarea
            label={t('report.details')}
            aria-label={t('report.details')}
            rows={4}
            maxLength={2000}
            placeholder={t('report.placeholder')}
            disabled={mutation.isPending}
            key={form.key('description')}
            {...form.getInputProps('description')}
            error={
              descriptionError ? (
                <Text component="span" role="alert" size="xs" c="danger">
                  {descriptionError}
                </Text>
              ) : undefined
            }
          />

          <Group component="footer" justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              disabled={mutation.isPending}
              onClick={handleClose}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="danger" loading={mutation.isPending}>
              {t('report.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </PortalDialog>
  )
}

export function ReportModal({ isOpen, ...props }: Readonly<ReportModalProps>) {
  return isOpen ? <ReportForm {...props} /> : null
}

export const ReportPostModal = ReportModal
