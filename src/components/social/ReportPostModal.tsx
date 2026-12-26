import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconFlag, IconPhotoPlus, IconX } from '@tabler/icons-react'
import {
  ActionIcon,
  Box,
  Button,
  FileButton,
  Group,
  Image,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  ThemeIcon,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { reportDescriptionSchema } from '@/components/portal/portal.schemas'
import { useReportMutation, useUploadReportEvidenceMutation } from '@/queries/useReportMutation'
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

const MAX_EVIDENCE_FILES = 3
const MAX_EVIDENCE_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_EVIDENCE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

interface EvidenceItem {
  key: string
  name: string
  previewUrl: string
}

interface ReportFormValues {
  reason: Reason
  description: string
}

function createPreviewUrl(file: File): string {
  return typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : ''
}

function revokePreviewUrl(url: string): void {
  if (url && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url)
  }
}

function ReportForm({
  targetType = 'POST',
  targetId,
  postId,
  onClose,
}: Readonly<Omit<ReportModalProps, 'isOpen'>>) {
  const { t } = useTranslation(['portal', 'common'])
  const mutation = useReportMutation()
  const uploadMutation = useUploadReportEvidenceMutation()

  const [evidences, setEvidences] = useState<EvidenceItem[]>([])
  const [evidenceError, setEvidenceError] = useState<string | null>(null)
  const evidencesRef = useRef<EvidenceItem[]>([])
  const resetFileInputRef = useRef<(() => void) | null>(null)
  evidencesRef.current = evidences

  useEffect(() => {
    return () => {
      for (const item of evidencesRef.current) {
        revokePreviewUrl(item.previewUrl)
      }
    }
  }, [])

  const busy = mutation.isPending || uploadMutation.isPending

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

  async function handleEvidenceSelect(files: File[]) {
    if (files.length === 0) return
    setEvidenceError(null)

    try {
      if (evidences.length + files.length > MAX_EVIDENCE_FILES) {
        setEvidenceError(t('report.evidence.maxFilesError'))
        return
      }

      for (const file of files) {
        if (!ALLOWED_EVIDENCE_TYPES.has(file.type) || file.size > MAX_EVIDENCE_SIZE_BYTES) {
          setEvidenceError(t('report.evidence.invalidFileError'))
          continue
        }

        try {
          const res = await uploadMutation.mutateAsync(file)
          const previewUrl = createPreviewUrl(file)
          setEvidences((prev) => [...prev, { key: res.key, name: file.name, previewUrl }])
        } catch (cause) {
          setEvidenceError(getApiError(cause, t('report.evidence.uploadError')))
        }
      }
    } finally {
      resetFileInputRef.current?.()
    }
  }

  function handleRemoveEvidence(key: string) {
    const removed = evidencesRef.current.find((item) => item.key === key)
    if (removed) {
      revokePreviewUrl(removed.previewUrl)
    }
    setEvidences((prev) => prev.filter((item) => item.key !== key))
  }

  async function handleSubmit(values: ReportFormValues) {
    if (busy) return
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
        evidence_urls: evidences.length > 0 ? evidences.map((item) => item.key) : undefined,
      })
      toast.success(t('report.success'))
      onClose()
    } catch (cause) {
      form.setFieldError('description', getApiError(cause, t('error')))
    }
  }

  const handleClose = () => {
    if (!busy) onClose()
  }

  const descriptionError = form.errors.description

  return (
    <Modal
      opened
      onClose={handleClose}
      centered
      title={t('report.title')}
      size="md"
      closeButtonProps={{ 'aria-label': t('button.close', { ns: 'common' }) }}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('report.description')}
        </Text>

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
              disabled={busy}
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
              disabled={busy}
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

            <Stack gap="xs">
              <Stack gap={2}>
                <Text size="sm" fw={500}>
                  {t('report.evidence.label')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('report.evidence.hint')}
                </Text>
              </Stack>

              <Group>
                <FileButton
                  resetRef={resetFileInputRef}
                  onChange={(files) => void handleEvidenceSelect(files)}
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={busy || evidences.length >= MAX_EVIDENCE_FILES}
                  inputProps={{ 'aria-label': t('report.evidence.label') }}
                >
                  {(props) => (
                    <Button
                      {...props}
                      type="button"
                      variant="default"
                      size="sm"
                      leftSection={<IconPhotoPlus size={16} aria-hidden="true" />}
                      loading={uploadMutation.isPending}
                      disabled={busy || evidences.length >= MAX_EVIDENCE_FILES}
                    >
                      {uploadMutation.isPending
                        ? t('report.evidence.uploading')
                        : t('report.evidence.uploadButton')}
                    </Button>
                  )}
                </FileButton>
              </Group>

              {evidenceError ? (
                <Text size="xs" c="danger" role="alert">
                  {evidenceError}
                </Text>
              ) : null}

              {evidences.length > 0 ? (
                <SimpleGrid cols={3} spacing="xs">
                  {evidences.map((item) => (
                    <Paper key={item.key} withBorder p="xs">
                      <Stack gap="xs">
                        <Image
                          src={item.previewUrl || undefined}
                          alt={item.name}
                          h={72}
                          fit="cover"
                        />
                        <Group justify="space-between" gap="xs" wrap="nowrap">
                          <Text size="xs" truncate flex={1} miw={0}>
                            {item.name}
                          </Text>
                          <ActionIcon
                            type="button"
                            variant="subtle"
                            color="danger"
                            size="sm"
                            aria-label={t('report.evidence.removeAria', { name: item.name })}
                            disabled={busy}
                            onClick={() => handleRemoveEvidence(item.key)}
                          >
                            <IconX size={14} aria-hidden="true" />
                          </ActionIcon>
                        </Group>
                      </Stack>
                    </Paper>
                  ))}
                </SimpleGrid>
              ) : null}
            </Stack>

            <Group component="footer" justify="flex-end" gap="sm">
              <Button
                type="button"
                variant="outline"
                color="neutral"
                disabled={busy}
                onClick={handleClose}
              >
                {t('cancel')}
              </Button>
              <Button type="submit" color="danger" loading={mutation.isPending} disabled={busy}>
                {t('report.submit')}
              </Button>
            </Group>
          </Stack>
        </Box>
      </Stack>
    </Modal>
  )
}

export function ReportModal({ isOpen, ...props }: Readonly<ReportModalProps>) {
  return isOpen ? <ReportForm {...props} /> : null
}

export const ReportPostModal = ReportModal
