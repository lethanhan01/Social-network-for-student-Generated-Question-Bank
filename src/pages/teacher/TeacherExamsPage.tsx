import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconAlertTriangle,
  IconBook,
  IconDownload,
  IconFolderDown,
  IconPlus,
} from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useSubjectsQuery } from '@/queries/useCourseQuery'
import { useExportExamMutation, useInfiniteMyExamsQuery } from '@/queries/useExamQuery'
import type { ExamExportFormat } from '@/services/exam.service'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { positiveId } from '@/types/academic.types'
import { triggerExportDownload } from './exams/exam-export'
import { ExamCard } from './exams/ExamCard'

const LazyGenerateExamModal = lazy(() =>
  import('./exams/GenerateExamModal').then((m) => ({ default: m.GenerateExamModal }))
)
const LazyExamPreviewModal = lazy(() =>
  import('./exams/ExamPreviewModal').then((m) => ({ default: m.ExamPreviewModal }))
)
const LazyExportQuestionBankModal = lazy(() =>
  import('./exams/ExportQuestionBankModal').then((m) => ({ default: m.ExportQuestionBankModal }))
)

export default function TeacherExamsPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const subjectId = positiveId(params.get('subjectId'))
  const previewExamId = positiveId(params.get('preview'))

  const [includeAnswerKey, setIncludeAnswerKey] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [exportBankOpen, setExportBankOpen] = useState(false)
  const [exportingKey, setExportingKey] = useState<string | null>(null)
  const [fallbackDownloadUrl, setFallbackDownloadUrl] = useState<string | null>(null)

  const subjectsQuery = useSubjectsQuery()
  const examsQuery = useInfiniteMyExamsQuery(subjectId)
  const exportExamMutation = useExportExamMutation()

  const subjects = subjectsQuery.data ?? []
  const exams = examsQuery.data?.pages.flatMap((page) => page.items ?? []) ?? []

  const subjectOptions = [
    { value: '', label: t('teacher.exams.allSubjects') },
    ...subjects
      .filter((item) => item.subject_id != null)
      .map((item) => ({
        value: String(item.subject_id),
        label: `${item.code ?? ''} · ${item.name ?? ''}`.trim(),
      })),
  ]

  function updateParam(key: string, value?: string) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
  }

  async function handleExportExam(examId: number, format: ExamExportFormat) {
    const key = `${examId}-${format}`
    setExportingKey(key)
    setFallbackDownloadUrl(null)
    try {
      const result = await exportExamMutation.mutateAsync({ examId, format, includeAnswerKey })
      const blockedUrl = triggerExportDownload(result)
      if (blockedUrl) setFallbackDownloadUrl(blockedUrl)
    } catch (error) {
      toast.error(getApiError(error, t('teacher.exams.exportError')))
    } finally {
      setExportingKey(null)
    }
  }

  let examsContent: ReactNode
  if (examsQuery.isPending) {
    examsContent = <AcademicFeedback pending />
  } else if (examsQuery.isError) {
    examsContent = <AcademicFeedback error={examsQuery.error} onRetry={examsQuery.refetch} />
  } else if (exams.length === 0) {
    examsContent = <AcademicFeedback empty={t('teacher.exams.empty')} />
  } else {
    examsContent = (
      <Stack gap="md">
        <Box component="section" aria-label={t('teacher.exams.listAria')}>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {exams.map((exam) => (
              <ExamCard
                key={exam.exam_id}
                exam={exam}
                exportingKey={exportingKey}
                onPreview={(id) => updateParam('preview', String(id))}
                onExport={(id, format) => {
                  void handleExportExam(id, format)
                }}
              />
            ))}
          </SimpleGrid>
        </Box>

        {examsQuery.hasNextPage ? (
          <Button
            variant="default"
            fullWidth
            loading={examsQuery.isFetchingNextPage}
            onClick={() => {
              void examsQuery.fetchNextPage()
            }}
          >
            {t('loadMore')}
          </Button>
        ) : null}
      </Stack>
    )
  }

  return (
    <Container size="xl" px={0}>
      <Box component="section">
        <Stack gap="lg">
          <Box component="header">
            <Stack gap="md">
              <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                <Stack gap={4}>
                  <Group gap="sm" align="center" wrap="nowrap">
                    <ThemeIcon variant="light" color="brand" size="lg">
                      <IconBook size={20} stroke={1.5} aria-hidden="true" />
                    </ThemeIcon>
                    <Title order={1} size="h2">
                      {t('teacher.exams.title')}
                    </Title>
                  </Group>
                  <Text size="sm" c="dimmed">
                    {t('teacher.exams.subtitle')}
                  </Text>
                </Stack>

                <Group gap="sm" wrap="wrap">
                  <Button
                    variant="default"
                    leftSection={<IconFolderDown size={18} stroke={1.5} aria-hidden="true" />}
                    onClick={() => setExportBankOpen(true)}
                  >
                    {t('teacher.exams.exportBankButton')}
                  </Button>
                  <Button
                    color="brand"
                    leftSection={<IconPlus size={18} stroke={1.5} aria-hidden="true" />}
                    onClick={() => setGenerateOpen(true)}
                  >
                    {t('teacher.exams.generateButton')}
                  </Button>
                </Group>
              </Group>
              <Divider />
            </Stack>
          </Box>

          <Paper component="section" withBorder p="md">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
              <Select
                aria-label={t('teacher.exams.subjectFilterAria')}
                value={subjectId ? String(subjectId) : ''}
                placeholder={t('teacher.exams.allSubjects')}
                data={subjectOptions}
                allowDeselect={false}
                onChange={(value) => updateParam('subjectId', value || undefined)}
                w={{ base: '100%', sm: 320 }}
              />
              <Switch
                checked={includeAnswerKey}
                onChange={(event) => setIncludeAnswerKey(event.currentTarget.checked)}
                label={t('teacher.exams.includeAnswerKeyToggle')}
              />
            </Group>
          </Paper>

          {fallbackDownloadUrl ? (
            <Alert
              variant="light"
              color="warning"
              role="status"
              icon={<IconAlertTriangle size={18} stroke={1.5} aria-hidden="true" />}
            >
              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Text size="sm">{t('teacher.exams.popupBlockedHint')}</Text>
                <Group gap="xs">
                  <Button
                    component="a"
                    href={fallbackDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    color="brand"
                    size="xs"
                    leftSection={<IconDownload size={16} stroke={1.5} aria-hidden="true" />}
                  >
                    {t('teacher.exams.manualDownload')}
                  </Button>
                  <Button
                    variant="subtle"
                    color="neutral"
                    size="xs"
                    onClick={() => setFallbackDownloadUrl(null)}
                  >
                    {t('close')}
                  </Button>
                </Group>
              </Group>
            </Alert>
          ) : null}

          {examsContent}
        </Stack>
      </Box>

      {generateOpen ? (
        <Suspense fallback={null}>
          <LazyGenerateExamModal
            open
            subjects={subjects}
            onGenerated={(examId) => {
              setGenerateOpen(false)
              if (examId) updateParam('preview', String(examId))
            }}
            onClose={() => setGenerateOpen(false)}
          />
        </Suspense>
      ) : null}

      {previewExamId ? (
        <Suspense fallback={null}>
          <LazyExamPreviewModal
            key={previewExamId}
            examId={previewExamId}
            exportingKey={exportingKey}
            onExport={(examId, format) => {
              void handleExportExam(examId, format)
            }}
            onClose={() => updateParam('preview')}
          />
        </Suspense>
      ) : null}

      {exportBankOpen ? (
        <Suspense fallback={null}>
          <LazyExportQuestionBankModal
            open
            subjects={subjects}
            onClose={() => setExportBankOpen(false)}
          />
        </Suspense>
      ) : null}
    </Container>
  )
}
