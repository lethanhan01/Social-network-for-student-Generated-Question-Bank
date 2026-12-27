import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Divider,
  Group,
  Image,
  Modal,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import {
  useErrorReportDetailQuery,
  useReviewErrorReportMutation,
} from '@/queries/useGamificationQuery'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import type { Game5ErrorReportItem, Game5ReportStatus } from '@/types'
import { formatDateTime } from '@/utils/date'

interface ErrorReportDetailModalProps {
  questionId: number | null
  onClose: () => void
}

function reportStatusColor(status?: Game5ReportStatus): 'warning' | 'danger' | 'neutral' {
  if (status === 'PENDING') return 'warning'
  if (status === 'CONFIRMED') return 'danger'
  return 'neutral'
}

function reportStatusKey(status?: Game5ReportStatus): 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNKNOWN' {
  if (status === 'PENDING') return 'PENDING'
  if (status === 'CONFIRMED') return 'APPROVED'
  if (status === 'REJECTED') return 'REJECTED'
  return 'UNKNOWN'
}

interface ReportItemCardProps {
  report: Game5ErrorReportItem
  submitting: boolean
  onReview: (reportKey: string, confirmed: boolean, notes?: string) => Promise<void>
}

function ReportItemCard({ report, submitting, onReview }: Readonly<ReportItemCardProps>) {
  const { t } = useTranslation('academic')
  const [note, setNote] = useState('')
  const [pendingAction, setPendingAction] = useState<'confirm' | 'reject' | null>(null)

  const canReview = report.status === 'PENDING' && Boolean(report.report_key)

  async function handleAction(confirmed: boolean) {
    if (!report.report_key) return
    setPendingAction(confirmed ? 'confirm' : 'reject')
    try {
      await onReview(report.report_key, confirmed, note.trim() || undefined)
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <Paper component="article" withBorder p="md">
      <Stack gap="sm">
        <Group component="header" justify="space-between" gap="xs" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Badge variant="light" color={reportStatusColor(report.status)} size="sm">
              {t(`status.${reportStatusKey(report.status)}`)}
            </Badge>
            {report.staff_request === true ? (
              <Badge variant="light" color="brand" size="sm">
                {t('teacher.reviews.errorReports.staffRequestBadge')}
              </Badge>
            ) : null}
          </Group>
          {report.created_at ? (
            <Text size="xs" c="dimmed">
              {formatDateTime(report.created_at)}
            </Text>
          ) : null}
        </Group>

        {report.description ? (
          <Text size="sm" className={typography.preWrap}>
            {report.description}
          </Text>
        ) : null}

        {canReview ? (
          <Stack gap="sm">
            <Textarea
              label={t('teacher.reviews.errorReports.notesLabel')}
              placeholder={t('teacher.reviews.errorReports.notesPlaceholder')}
              maxLength={500}
              rows={2}
              value={note}
              disabled={submitting}
              onChange={(event) => setNote(event.currentTarget.value)}
            />
            <Group justify="flex-end" gap="xs" wrap="wrap">
              <Button
                type="button"
                variant="default"
                size="sm"
                mih={44}
                disabled={submitting}
                loading={pendingAction === 'reject'}
                onClick={() => {
                  void handleAction(false)
                }}
              >
                {t('teacher.reviews.errorReports.rejectErrorButton')}
              </Button>
              <Button
                type="button"
                color="danger"
                size="sm"
                mih={44}
                disabled={submitting}
                loading={pendingAction === 'confirm'}
                onClick={() => {
                  void handleAction(true)
                }}
              >
                {t('teacher.reviews.errorReports.confirmErrorButton')}
              </Button>
            </Group>
          </Stack>
        ) : null}

        {report.status !== 'PENDING' && (report.review_note || report.reviewed_at) ? (
          <Paper component="section" withBorder p="sm" className={surfaces.subtleSurface}>
            <Stack gap={4}>
              {report.review_note ? (
                <Text size="sm" className={typography.preWrap}>
                  {report.review_note}
                </Text>
              ) : null}
              {report.reviewed_at ? (
                <Text size="xs" c="dimmed">
                  {t('teacher.reviews.errorReports.reviewedAtLabel', {
                    date: formatDateTime(report.reviewed_at),
                  })}
                </Text>
              ) : null}
            </Stack>
          </Paper>
        ) : null}
      </Stack>
    </Paper>
  )
}

export function ErrorReportDetailModal({
  questionId,
  onClose,
}: Readonly<ErrorReportDetailModalProps>) {
  const { t } = useTranslation('academic')
  const detailQuery = useErrorReportDetailQuery(questionId ?? undefined, Boolean(questionId))
  const reviewMutation = useReviewErrorReportMutation(questionId ?? 0)

  async function handleReview(reportKey: string, confirmed: boolean, notes?: string) {
    try {
      await reviewMutation.mutateAsync({
        report_key: reportKey,
        confirmed,
        notes,
      })
      toast.success(t('teacher.reviews.errorReports.reviewSuccess'))
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.errorReports.reviewError')))
    }
  }

  const detail = detailQuery.data
  const options = detail?.options ?? []
  const images = detail?.image_urls ?? []
  const reports = detail?.reports ?? []

  let body: ReactNode
  if (detailQuery.isPending) {
    body = <AcademicFeedback pending />
  } else if (detailQuery.isError) {
    body = <AcademicFeedback error={detailQuery.error} onRetry={detailQuery.refetch} />
  } else if (detail) {
    body = (
      <Stack gap="md">
        <Paper component="section" withBorder p="md">
          <Stack gap="sm">
            <Group gap="xs" wrap="wrap">
              {detail.subject_name ? (
                <Badge variant="light" color="brand" size="sm">
                  {detail.subject_name}
                </Badge>
              ) : null}
              {detail.class_code ? (
                <Badge variant="outline" color="neutral" size="sm">
                  {detail.class_code}
                </Badge>
              ) : null}
            </Group>

            <Text size="md" fw={600} className={typography.preWrap}>
              {detail.content}
            </Text>

            {images.length > 0 ? (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                {images.map((url, idx) => (
                  <Paper key={url} withBorder p="xs" className={surfaces.subtleSurface}>
                    <Image
                      src={url}
                      alt={t('practice.imageAlt', { index: idx + 1 })}
                      loading="lazy"
                      decoding="async"
                      fit="contain"
                      h={240}
                    />
                  </Paper>
                ))}
              </SimpleGrid>
            ) : null}

            {options.length > 0 ? (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                {options.map((opt) => {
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
                      <Text size="sm" fw={isCorrect ? 500 : 400} c={isCorrect ? undefined : 'dimmed'}>
                        <Text component="span" fw={700} c={isCorrect ? 'brand' : undefined}>
                          {opt.key}.
                        </Text>{' '}
                        {opt.text}
                      </Text>
                    </Paper>
                  )
                })}
              </SimpleGrid>
            ) : null}

            {detail.explanation ? (
              <Paper component="section" withBorder p="sm" className={surfaces.subtleSurface}>
                <Text size="xs" c="dimmed">
                  {t('teacher.reviews.explanationLabel')} {detail.explanation}
                </Text>
              </Paper>
            ) : null}
          </Stack>
        </Paper>

        <Divider />

        <Stack component="section" gap="sm">
          <Title order={3} size="h5" className={typography.tabularNums}>
            {t('teacher.reviews.errorReports.reportsHeading', { count: reports.length })}
          </Title>

          {reports.length === 0 ? (
            <AcademicFeedback empty={t('teacher.reviews.errorReports.empty')} />
          ) : (
            reports.map((report, index) => (
              <ReportItemCard
                key={report.report_key ?? `${report.created_at ?? 'report'}-${index}`}
                report={report}
                submitting={reviewMutation.isPending}
                onReview={handleReview}
              />
            ))
          )}
        </Stack>
      </Stack>
    )
  }

  return (
    <Modal
      opened={questionId != null}
      onClose={() => {
        if (!reviewMutation.isPending) onClose()
      }}
      title={t('teacher.reviews.errorReports.modalTitle', { id: questionId ?? 0 })}
      size="lg"
      centered
      closeButtonProps={{ 'aria-label': t('close') }}
    >
      {body}
    </Modal>
  )
}
