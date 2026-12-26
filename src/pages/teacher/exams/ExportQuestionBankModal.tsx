import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Radio,
  Select,
  Stack,
  Switch,
  Text,
} from '@mantine/core'
import { IconAlertCircle, IconAlertTriangle, IconDownload } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useExportQuestionsMutation } from '@/queries/useExamQuery'
import type { ExamExportFormat } from '@/services/exam.service'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { SubjectResponse } from '@/types'
import { triggerExportDownload } from './exam-export'
import { ExamBankSummaryCard } from './ExamBankSummaryCard'

interface ExportQuestionBankModalProps {
  open: boolean
  subjects: SubjectResponse[]
  onClose: () => void
}

export function ExportQuestionBankModal({
  open,
  subjects,
  onClose,
}: Readonly<ExportQuestionBankModalProps>) {
  const { t } = useTranslation('academic')
  const [subjectId, setSubjectId] = useState('')
  const [format, setFormat] = useState<ExamExportFormat>('PDF')
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true)
  const [error, setError] = useState<string | undefined>()
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const exportMutation = useExportQuestionsMutation()
  const parsedSubjectId = Number(subjectId)

  const subjectOptions = subjects
    .filter((item) => item.subject_id != null)
    .map((item) => ({
      value: String(item.subject_id),
      label: `${item.code ?? ''} · ${item.name ?? ''}`.trim(),
    }))

  function handleClose() {
    setError(undefined)
    setFallbackUrl(null)
    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!Number.isInteger(parsedSubjectId) || parsedSubjectId <= 0) {
      setError(t('teacher.exams.exportBankModal.subjectRequired'))
      return
    }
    setError(undefined)
    setFallbackUrl(null)

    try {
      const response = await exportMutation.mutateAsync({
        subjectId: parsedSubjectId,
        format,
        includeAnswerKey,
      })
      const blockedUrl = triggerExportDownload(response)
      if (blockedUrl) {
        setFallbackUrl(blockedUrl)
      } else {
        handleClose()
      }
    } catch (err) {
      toast.error(getApiError(err, t('teacher.exams.exportError')))
    }
  }

  return (
    <Modal
      opened={open}
      onClose={handleClose}
      title={t('teacher.exams.exportBankModal.title')}
      closeButtonProps={{ 'aria-label': t('close') }}
      size="md"
      centered
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack gap="md">
          <Select
            label={t('teacher.exams.exportBankModal.subjectLabel')}
            withAsterisk
            value={subjectId || null}
            placeholder={t('teacher.exams.exportBankModal.subjectPlaceholder')}
            data={subjectOptions}
            error={Boolean(error)}
            onChange={(value) => {
              setSubjectId(value ?? '')
              setError(undefined)
            }}
          />

          <ExamBankSummaryCard subjectId={parsedSubjectId > 0 ? parsedSubjectId : undefined} />

          <Radio.Group
            label={t('teacher.exams.exportBankModal.formatLabel')}
            value={format}
            onChange={(value) => setFormat(value === 'EXCEL' ? 'EXCEL' : 'PDF')}
          >
            <Group mt="xs" gap="md">
              <Radio value="PDF" label={t('teacher.exams.exportPdf')} />
              <Radio value="EXCEL" label={t('teacher.exams.exportExcel')} />
            </Group>
          </Radio.Group>

          <Switch
            checked={includeAnswerKey}
            onChange={(event) => setIncludeAnswerKey(event.currentTarget.checked)}
            label={t('teacher.exams.exportBankModal.includeAnswerKey')}
          />

          {error ? (
            <Alert
              variant="light"
              color="danger"
              role="alert"
              icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
            >
              {error}
            </Alert>
          ) : null}

          {fallbackUrl ? (
            <Alert
              variant="light"
              color="warning"
              role="status"
              icon={<IconAlertTriangle size={18} stroke={1.5} aria-hidden="true" />}
            >
              <Stack gap="xs" align="flex-start">
                <Text size="xs">{t('teacher.exams.popupBlockedHint')}</Text>
                <Button
                  component="a"
                  href={fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="light"
                  color="brand"
                  size="xs"
                  leftSection={<IconDownload size={16} stroke={1.5} aria-hidden="true" />}
                >
                  {t('teacher.exams.manualDownload')}
                </Button>
              </Stack>
            </Alert>
          ) : null}

          <Divider />

          <Group justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="default"
              onClick={handleClose}
              disabled={exportMutation.isPending}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" loading={exportMutation.isPending}>
              {t('teacher.exams.exportBankModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
