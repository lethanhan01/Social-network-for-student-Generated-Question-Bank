import { useMemo, useState, type ReactNode } from 'react'
import { IconArrowLeft, IconCheck, IconCircleCheck, IconX } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useApproveQuestionsMutation,
  useCompleteSessionReviewMutation,
  useRejectQuestionsMutation,
  useRetryDuplicateCheckMutation,
  useSessionReviewDetailQuery,
} from '@/queries/useReviewQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import typography from '@/styles/typography.module.css'
import type { DuplicateWarning, PendingSessionItemDto } from '@/types'
import type { LiveSessionQuestionReviewDto } from '@/types/review.types'
import { DuplicateMatchesModal } from './DuplicateMatchesModal'
import { EditReviewQuestionModal } from './EditReviewQuestionModal'
import { RejectQuestionsModal } from './RejectQuestionsModal'
import { ReviewQuestionCard } from './ReviewQuestionCard'

interface ReviewSessionPanelProps {
  sessionId: number
  summary?: PendingSessionItemDto
  onBack: () => void
  onCompleted: () => void
}

function mapWarningsByIndex(
  warnings: DuplicateWarning[],
  totalQuestions: number
): Map<number, DuplicateWarning[]> {
  const map = new Map<number, DuplicateWarning[]>()
  const looksOneBased =
    warnings.length > 0 &&
    warnings.every((w) => (w.question_index ?? 0) >= 1) &&
    warnings.some((w) => w.question_index === totalQuestions)

  for (const warning of warnings) {
    if (warning.question_index == null) continue
    const idx = looksOneBased ? warning.question_index - 1 : warning.question_index
    const list = map.get(idx) ?? []
    list.push(warning)
    map.set(idx, list)
  }
  return map
}

export function ReviewSessionPanel({
  sessionId,
  summary,
  onBack,
  onCompleted,
}: Readonly<ReviewSessionPanelProps>) {
  const { t } = useTranslation('academic')
  const detailQuery = useSessionReviewDetailQuery(sessionId)
  const approveMutation = useApproveQuestionsMutation(sessionId)
  const rejectMutation = useRejectQuestionsMutation(sessionId)
  const completeMutation = useCompleteSessionReviewMutation()
  const retryDuplicateMutation = useRetryDuplicateCheckMutation(sessionId)

  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [editingQuestion, setEditingQuestion] = useState<LiveSessionQuestionReviewDto | null>(null)
  const [rejectTargetIds, setRejectTargetIds] = useState<number[] | null>(null)
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false)
  const [retryingQuestionId, setRetryingQuestionId] = useState<number | null>(null)
  const [retriedQuestionIds, setRetriedQuestionIds] = useState<number[]>([])
  const [inspectDuplicateQuestion, setInspectDuplicateQuestion] =
    useState<LiveSessionQuestionReviewDto | null>(null)

  const questions = useMemo(() => detailQuery.data?.items ?? [], [detailQuery.data?.items])
  const isResolved = detailQuery.data?.session_status === 'RESOLVED'
  const pendingIds = useMemo(
    () =>
      questions
        .filter((item) => item.status === 'PENDING' && item.question_id != null)
        .map((item) => item.question_id!),
    [questions]
  )
  const pendingIdSet = useMemo(() => new Set(pendingIds), [pendingIds])
  const activeSelectedIds = useMemo(
    () => selectedIds.filter((id) => pendingIdSet.has(id)),
    [selectedIds, pendingIdSet]
  )
  const activeSelectedSet = useMemo(() => new Set(activeSelectedIds), [activeSelectedIds])
  const retriedQuestionSet = useMemo(() => new Set(retriedQuestionIds), [retriedQuestionIds])
  const allPendingSelected = pendingIds.length > 0 && activeSelectedIds.length === pendingIds.length
  const warningsMap = useMemo(
    () => mapWarningsByIndex(detailQuery.data?.duplicate_warnings ?? [], questions.length),
    [detailQuery.data?.duplicate_warnings, questions.length]
  )
  const processedCount = questions.length - pendingIds.length

  function handleToggleSelect(id: number, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((item) => item !== id)
    )
  }

  async function handleApprove(ids: number[]) {
    if (ids.length === 0) return
    try {
      const response = await approveMutation.mutateAsync({ question_ids: ids })
      const approvedSet = new Set(ids)
      setSelectedIds((prev) => prev.filter((id) => !approvedSet.has(id)))
      const points = response?.points_earned ?? 0
      toast.success(
        points > 0
          ? t('teacher.reviews.approveSuccessWithPoints', { points })
          : t('teacher.reviews.approveSuccess')
      )
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.approveError')))
    }
  }

  async function handleRejectConfirm(reason: string) {
    if (!rejectTargetIds || rejectTargetIds.length === 0) return
    try {
      await rejectMutation.mutateAsync({ question_ids: rejectTargetIds, reason })
      const rejectedSet = new Set(rejectTargetIds)
      setSelectedIds((prev) => prev.filter((id) => !rejectedSet.has(id)))
      setRejectTargetIds(null)
      toast.success(t('teacher.reviews.rejectSuccess'))
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.rejectError')))
    }
  }

  async function handleCompleteConfirm() {
    try {
      await completeMutation.mutateAsync(sessionId)
      setConfirmCompleteOpen(false)
      toast.success(t('teacher.reviews.completeSuccess'))
      onCompleted()
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.completeError')))
    }
  }

  async function handleRetryDuplicate(qId: number) {
    setRetryingQuestionId(qId)
    try {
      await retryDuplicateMutation.mutateAsync(qId)
      setRetriedQuestionIds((prev) => (prev.includes(qId) ? prev : [...prev, qId]))
      toast.success(t('teacher.reviews.duplicates.retrySuccess'))
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.duplicates.retryError')))
    } finally {
      setRetryingQuestionId((current) => (current === qId ? null : current))
    }
  }

  let questionsContent: ReactNode
  if (detailQuery.isPending) {
    questionsContent = <AcademicFeedback pending />
  } else if (detailQuery.isError) {
    questionsContent = <AcademicFeedback error={detailQuery.error} onRetry={detailQuery.refetch} />
  } else if (questions.length === 0) {
    questionsContent = <AcademicFeedback empty={t('teacher.reviews.emptyQuestions')} />
  } else {
    questionsContent = (
      <Stack component="section" gap="md">
        {questions.map((question, index) => (
          <ReviewQuestionCard
            key={question.question_id ?? question.content ?? 'question'}
            question={question}
            index={index}
            warnings={warningsMap.get(index) ?? []}
            selected={
              question.question_id != null && activeSelectedSet.has(question.question_id)
            }
            isResolved={isResolved}
            approving={approveMutation.isPending}
            retryingDuplicate={retryingQuestionId === question.question_id}
            hasRetriedDuplicate={
              question.question_id != null && retriedQuestionSet.has(question.question_id)
            }
            onToggleSelect={handleToggleSelect}
            onEdit={setEditingQuestion}
            onApprove={(id) => {
              void handleApprove([id])
            }}
            onReject={(id) => setRejectTargetIds([id])}
            onRetryDuplicate={(id) => {
              void handleRetryDuplicate(id)
            }}
            onInspectDuplicates={setInspectDuplicateQuestion}
          />
        ))}
      </Stack>
    )
  }

  return (
    <Stack component="section" gap="md">
      <Paper component="section" withBorder p="lg">
        <Stack gap="sm">
          <Button
            type="button"
            variant="subtle"
            color="neutral"
            size="sm"
            w="fit-content"
            hiddenFrom="lg"
            leftSection={<IconArrowLeft size={16} stroke={1.5} aria-hidden="true" />}
            onClick={onBack}
          >
            {t('teacher.reviews.backToList')}
          </Button>

          <Group component="header" justify="space-between" align="flex-start" gap="sm" wrap="wrap">
            <Stack gap={4} miw={0} flex={1}>
              {summary?.topic ? (
                <Badge variant="light" color="brand" size="sm" w="fit-content">
                  {summary.topic}
                </Badge>
              ) : null}
              <Title order={2} size="h3">
                {summary?.title || t('teacher.reviews.sessionHeading', { id: sessionId })}
              </Title>
              {summary?.author?.full_name ? (
                <Group gap={4} wrap="wrap">
                  <Text size="xs" c="dimmed">
                    {t('teacher.reviews.authorLabel')}
                  </Text>
                  <Text size="xs" fw={600}>
                    {summary.author.full_name}
                  </Text>
                </Group>
              ) : null}
            </Stack>

            <Badge
              variant="light"
              color={isResolved ? 'success' : 'neutral'}
              size="sm"
              className={typography.tabularNums}
            >
              {isResolved
                ? t('teacher.reviews.resolvedBadge')
                : t('teacher.reviews.progressLabel', {
                    done: processedCount,
                    total: questions.length,
                  })}
            </Badge>
          </Group>

          {!isResolved && pendingIds.length > 0 ? (
            <>
              <Divider />
              <Group component="section" justify="space-between" gap="sm" wrap="wrap">
                <Checkbox
                  checked={allPendingSelected}
                  label={t('teacher.reviews.selectAllPending', { count: pendingIds.length })}
                  onChange={(event) =>
                    setSelectedIds(event.currentTarget.checked ? pendingIds : [])
                  }
                />
                <Group gap="xs" wrap="wrap">
                  <Button
                    type="button"
                    variant="light"
                    color="danger"
                    size="sm"
                    mih={44}
                    leftSection={<IconX size={16} stroke={1.5} aria-hidden="true" />}
                    disabled={activeSelectedIds.length === 0}
                    onClick={() => setRejectTargetIds(activeSelectedIds)}
                  >
                    {t('teacher.reviews.rejectSelected', { count: activeSelectedIds.length })}
                  </Button>
                  <Button
                    type="button"
                    color="brand"
                    size="sm"
                    mih={44}
                    leftSection={<IconCheck size={16} stroke={1.5} aria-hidden="true" />}
                    disabled={activeSelectedIds.length === 0}
                    loading={approveMutation.isPending}
                    onClick={() => {
                      void handleApprove(activeSelectedIds)
                    }}
                  >
                    {t('teacher.reviews.approveSelected', { count: activeSelectedIds.length })}
                  </Button>
                </Group>
              </Group>
            </>
          ) : null}
        </Stack>
      </Paper>

      {questionsContent}

      {!isResolved && !detailQuery.isPending && !detailQuery.isError && questions.length > 0 ? (
        <Paper component="section" withBorder p="md">
          <Group justify="space-between" align="center" gap="sm" wrap="wrap">
            <Text size="xs" c="dimmed" className={typography.tabularNums}>
              {pendingIds.length > 0
                ? t('teacher.reviews.pendingRemaining', { count: pendingIds.length })
                : t('teacher.reviews.progressLabel', {
                    done: processedCount,
                    total: questions.length,
                  })}
            </Text>
            <Button
              type="button"
              color="brand"
              mih={44}
              leftSection={<IconCircleCheck size={18} stroke={1.5} aria-hidden="true" />}
              disabled={pendingIds.length > 0}
              onClick={() => setConfirmCompleteOpen(true)}
            >
              {t('teacher.reviews.completeReview')}
            </Button>
          </Group>
        </Paper>
      ) : null}

      {editingQuestion ? (
        <EditReviewQuestionModal
          key={editingQuestion.question_id}
          question={editingQuestion}
          onClose={() => setEditingQuestion(null)}
        />
      ) : null}

      {rejectTargetIds ? (
        <RejectQuestionsModal
          questionIds={rejectTargetIds}
          loading={rejectMutation.isPending}
          onConfirm={handleRejectConfirm}
          onClose={() => setRejectTargetIds(null)}
        />
      ) : null}

      {inspectDuplicateQuestion ? (
        <DuplicateMatchesModal
          key={inspectDuplicateQuestion.question_id}
          sessionId={sessionId}
          question={inspectDuplicateQuestion}
          onClose={() => setInspectDuplicateQuestion(null)}
        />
      ) : null}

      <Modal
        opened={confirmCompleteOpen}
        onClose={() => {
          if (!completeMutation.isPending) setConfirmCompleteOpen(false)
        }}
        title={t('teacher.reviews.completeConfirmTitle')}
        size="md"
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t('teacher.reviews.completeConfirmDesc')}
          </Text>
          <Divider />
          <Group component="footer" justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              mih={44}
              disabled={completeMutation.isPending}
              onClick={() => setConfirmCompleteOpen(false)}
            >
              {t('cancel')}
            </Button>
            <Button
              type="button"
              color="brand"
              mih={44}
              loading={completeMutation.isPending}
              onClick={() => {
                void handleCompleteConfirm()
              }}
            >
              {t('teacher.reviews.completeConfirmButton')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
