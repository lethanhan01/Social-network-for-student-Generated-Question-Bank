import { useMemo, type ReactNode } from 'react'
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Image,
  Modal,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core'
import { IconDownload, IconFileSpreadsheet } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useExamDetailQuery } from '@/queries/useExamQuery'
import type { ExamExportFormat } from '@/services/exam.service'
import { formatDateTime } from '@/utils/date'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'

interface ExamPreviewModalProps {
  examId: number
  exportingKey: string | null
  onExport: (examId: number, format: ExamExportFormat) => void
  onClose: () => void
}

export function ExamPreviewModal({
  examId,
  exportingKey,
  onExport,
  onClose,
}: Readonly<ExamPreviewModalProps>) {
  const { t } = useTranslation('academic')
  const detailQuery = useExamDetailQuery(examId)
  const exam = detailQuery.data
  const questions = useMemo(
    () => [...(exam?.questions ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [exam?.questions]
  )

  const subtitle = exam
    ? [
        exam.subject_name,
        t('questionCount', { count: exam.question_count ?? questions.length }),
        exam.created_at ? formatDateTime(exam.created_at) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined

  let previewContent: ReactNode
  if (detailQuery.isPending) {
    previewContent = <AcademicFeedback pending />
  } else if (detailQuery.isError) {
    previewContent = <AcademicFeedback error={detailQuery.error} onRetry={detailQuery.refetch} />
  } else if (questions.length === 0) {
    previewContent = <AcademicFeedback empty={t('teacher.exams.previewModal.emptyQuestions')} />
  } else {
    previewContent = (
      <Stack gap="md">
        {questions.map((question, idx) => (
          <Paper
            key={question.question_id ?? `order-${question.order ?? 0}`}
            component="article"
            withBorder
            p="md"
            className={surfaces.subtleSurface}
          >
            <Stack gap="sm">
              <Box component="header">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Badge variant="light" color="brand" size="sm">
                    {t('teacher.exams.previewModal.questionLabel', {
                      order: question.order ?? idx + 1,
                    })}
                  </Badge>
                  <Group gap="xs" wrap="wrap">
                    {question.topic ? (
                      <Badge variant="outline" color="neutral" size="sm">
                        {question.topic}
                      </Badge>
                    ) : null}
                    {question.difficulty ? (
                      <Badge variant="light" color="neutral" size="sm">
                        {t(`teacher.exams.difficulty.${question.difficulty}`, {
                          defaultValue: question.difficulty,
                        })}
                      </Badge>
                    ) : null}
                  </Group>
                </Group>
              </Box>

              <Text size="sm" fw={600} className={typography.preWrap}>
                {question.content}
              </Text>

              {(question.image_urls ?? []).length > 0 ? (
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                  {(question.image_urls ?? []).map((url) => (
                    <Paper key={url} withBorder p="xs">
                      <Image
                        src={url}
                        alt={t('practice.imageAlt', { index: question.order ?? idx + 1 })}
                        loading="lazy"
                        decoding="async"
                        fit="contain"
                        radius="sm"
                        h={192}
                      />
                    </Paper>
                  ))}
                </SimpleGrid>
              ) : null}

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                {(question.options ?? []).map((opt) => {
                  const isCorrect = Boolean(opt.is_correct)
                  return (
                    <Paper
                      key={opt.key}
                      withBorder
                      p="sm"
                      className={interactions.optionCard}
                      mod={{ selected: isCorrect }}
                      data-correct={isCorrect ? 'true' : undefined}
                    >
                      <Group gap={4} align="baseline" wrap="nowrap">
                        <Text span size="xs" fw={700}>
                          {opt.key}.
                        </Text>
                        <Text
                          span
                          size="xs"
                          fw={isCorrect ? 600 : 400}
                          c={isCorrect ? undefined : 'dimmed'}
                        >
                          {opt.text}
                        </Text>
                      </Group>
                    </Paper>
                  )
                })}
              </SimpleGrid>
            </Stack>
          </Paper>
        ))}
      </Stack>
    )
  }

  return (
    <Modal
      opened
      onClose={onClose}
      title={exam?.title ?? t('teacher.exams.previewModal.title')}
      size="xl"
      centered
    >
      <Stack gap="md">
        {subtitle ? (
          <Text size="sm" c="dimmed" className={typography.tabularNums}>
            {subtitle}
          </Text>
        ) : null}

        {previewContent}

        <Divider />

        <Group justify="flex-end" gap="xs" wrap="wrap">
          <Button
            variant="default"
            size="sm"
            leftSection={<IconFileSpreadsheet size={16} stroke={1.5} aria-hidden="true" />}
            loading={exportingKey === `${examId}-EXCEL`}
            onClick={() => onExport(examId, 'EXCEL')}
          >
            {t('teacher.exams.exportExcel')}
          </Button>
          <Button
            color="brand"
            size="sm"
            leftSection={<IconDownload size={16} stroke={1.5} aria-hidden="true" />}
            loading={exportingKey === `${examId}-PDF`}
            onClick={() => onExport(examId, 'PDF')}
          >
            {t('teacher.exams.exportPdf')}
          </Button>
          <Button variant="default" size="sm" onClick={onClose}>
            {t('close')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
