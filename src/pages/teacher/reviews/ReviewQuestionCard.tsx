import { IconAlertTriangle, IconCheck, IconPencil, IconRefresh, IconX } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  Group,
  Image,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import type { DuplicateWarning } from '@/types'
import type { LiveSessionQuestionReviewDto } from '@/types/review.types'

interface ReviewQuestionCardProps {
  question: LiveSessionQuestionReviewDto
  index: number
  warnings: DuplicateWarning[]
  selected: boolean
  isResolved: boolean
  approving: boolean
  retryingDuplicate?: boolean
  hasRetriedDuplicate?: boolean
  onToggleSelect: (id: number, checked: boolean) => void
  onEdit: (question: LiveSessionQuestionReviewDto) => void
  onApprove: (id: number) => void
  onReject: (id: number) => void
  onRetryDuplicate?: (id: number) => void
  onInspectDuplicates?: (question: LiveSessionQuestionReviewDto) => void
}

function statusTone(status?: string): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'APPROVED') return 'success'
  if (status === 'REJECTED') return 'danger'
  if (status === 'PENDING') return 'warning'
  return 'neutral'
}

type ReviewStatusKey = 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNKNOWN'

function resolveStatusKey(status?: string): ReviewStatusKey {
  if (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') return status
  return 'UNKNOWN'
}

function DuplicateWarningsAlert({
  warnings,
  isPending,
  question,
  onInspectDuplicates,
}: Readonly<{
  warnings: DuplicateWarning[]
  isPending: boolean
  question: LiveSessionQuestionReviewDto
  onInspectDuplicates?: (question: LiveSessionQuestionReviewDto) => void
}>) {
  const { t } = useTranslation('academic')

  if (warnings.length === 0) {
    return null
  }

  return (
    <Alert
      variant="light"
      color="warning"
      role="note"
      icon={<IconAlertTriangle size={16} stroke={1.5} aria-hidden="true" />}
    >
      <Stack gap="xs">
        {warnings.map((warning, wIdx) => (
          <Stack key={`${warning.similar_question_id ?? wIdx}-${warning.tier ?? ''}`} gap={2}>
            <Text size="xs" fw={600}>
              {t('teacher.reviews.duplicateTitle', {
                score: Math.round((warning.similarity_score ?? 0) * 100),
                tier: warning.tier ?? 'MATCH',
              })}
              {warning.similar_question_id != null
                ? ` · ${t('teacher.reviews.duplicateSimilarId', { id: warning.similar_question_id })}`
                : ''}
            </Text>
            {warning.matched_snipet ? <Text size="xs">{warning.matched_snipet}</Text> : null}
          </Stack>
        ))}
        {isPending && onInspectDuplicates ? (
          <Button
            type="button"
            variant="light"
            color="warning"
            size="sm"
            w="fit-content"
            leftSection={<IconAlertTriangle size={15} stroke={1.5} aria-hidden="true" />}
            onClick={() => onInspectDuplicates(question)}
          >
            {t('teacher.reviews.duplicates.inspectButton')}
          </Button>
        ) : null}
      </Stack>
    </Alert>
  )
}

function ReviewOptionCard({
  option,
  correctAnswer,
}: Readonly<{
  option: NonNullable<LiveSessionQuestionReviewDto['options']>[number]
  correctAnswer?: string
}>) {
  const isCorrect = Boolean(option.is_correct) || option.key === correctAnswer

  return (
    <Paper
      withBorder
      p="sm"
      className={interactions.optionCard}
      mod={{ selected: isCorrect }}
      data-correct={isCorrect ? 'true' : undefined}
    >
      <Text size="sm" fw={isCorrect ? 500 : 400} c={isCorrect ? undefined : 'dimmed'}>
        <Text component="span" fw={700} c={isCorrect ? 'brand' : undefined}>
          {option.key}.
        </Text>{' '}
        {option.text}
      </Text>
    </Paper>
  )
}

function ReviewAnswerSummary({
  correctAnswer,
  explanation,
}: Readonly<{
  correctAnswer?: string
  explanation?: string
}>) {
  const { t } = useTranslation('academic')

  if (!correctAnswer && !explanation) {
    return null
  }

  return (
    <Paper component="section" withBorder p="sm" className={surfaces.subtleSurface}>
      <Stack gap={4}>
        {correctAnswer ? (
          <Group gap={4} wrap="wrap">
            <Text size="xs" c="dimmed">
              {t('teacher.reviews.correctAnswerLabel')}
            </Text>
            <Text size="xs" fw={700} c="brand">
              {correctAnswer}
            </Text>
          </Group>
        ) : null}
        {explanation ? (
          <Text size="xs" c="dimmed">
            {t('teacher.reviews.explanationLabel')} {explanation}
          </Text>
        ) : null}
      </Stack>
    </Paper>
  )
}

function ReviewQuestionActions({
  qId,
  question,
  approving,
  retryingDuplicate,
  showInspectAfterRetry,
  onEdit,
  onApprove,
  onReject,
  onRetryDuplicate,
  onInspectDuplicates,
}: Readonly<{
  qId: number
  question: LiveSessionQuestionReviewDto
  approving: boolean
  retryingDuplicate: boolean
  showInspectAfterRetry: boolean
  onEdit: (question: LiveSessionQuestionReviewDto) => void
  onApprove: (id: number) => void
  onReject: (id: number) => void
  onRetryDuplicate?: (id: number) => void
  onInspectDuplicates?: (question: LiveSessionQuestionReviewDto) => void
}>) {
  const { t } = useTranslation('academic')

  return (
    <>
      <Divider />
      <Group component="footer" justify="space-between" gap="xs" wrap="wrap">
        <Group gap="xs" wrap="wrap">
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            mih={44}
            leftSection={<IconPencil size={15} stroke={1.5} aria-hidden="true" />}
            onClick={() => onEdit(question)}
          >
            {t('teacher.reviews.editButton')}
          </Button>
          <Button
            type="button"
            variant="subtle"
            color="neutral"
            size="sm"
            mih={44}
            leftSection={<IconRefresh size={15} stroke={1.5} aria-hidden="true" />}
            loading={retryingDuplicate}
            onClick={() => onRetryDuplicate?.(qId)}
          >
            {t('teacher.reviews.duplicates.retryButton')}
          </Button>
          {showInspectAfterRetry && onInspectDuplicates ? (
            <Button
              type="button"
              variant="light"
              color="warning"
              size="sm"
              mih={44}
              leftSection={<IconAlertTriangle size={15} stroke={1.5} aria-hidden="true" />}
              onClick={() => onInspectDuplicates(question)}
            >
              {t('teacher.reviews.duplicates.inspectButton')}
            </Button>
          ) : null}
        </Group>
        <Group gap="xs" wrap="wrap">
          <Button
            type="button"
            variant="light"
            color="danger"
            size="sm"
            mih={44}
            leftSection={<IconX size={16} stroke={1.5} aria-hidden="true" />}
            onClick={() => onReject(qId)}
          >
            {t('teacher.reviews.rejectButton')}
          </Button>
          <Button
            type="button"
            color="brand"
            size="sm"
            mih={44}
            leftSection={<IconCheck size={16} stroke={1.5} aria-hidden="true" />}
            loading={approving}
            onClick={() => onApprove(qId)}
          >
            {t('teacher.reviews.approveButton')}
          </Button>
        </Group>
      </Group>
    </>
  )
}

export function ReviewQuestionCard({
  question,
  index,
  warnings,
  selected,
  isResolved,
  approving,
  retryingDuplicate = false,
  hasRetriedDuplicate = false,
  onToggleSelect,
  onEdit,
  onApprove,
  onReject,
  onRetryDuplicate,
  onInspectDuplicates,
}: Readonly<ReviewQuestionCardProps>) {
  const { t } = useTranslation('academic')
  const qId = question.question_id
  const isPending = !isResolved && question.status === 'PENDING' && qId != null
  const options = question.options ?? []
  const images = question.image_urls ?? []
  const statusKey = resolveStatusKey(question.status)

  return (
    <Card component="article" withBorder padding="lg">
      <Stack gap="md">
        <Group component="header" justify="space-between" gap="xs" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            {isPending ? (
              <Checkbox
                checked={selected}
                aria-label={t('teacher.reviews.selectQuestionAria', { index: index + 1 })}
                onChange={(event) => onToggleSelect(qId, event.currentTarget.checked)}
              />
            ) : null}
            <Badge variant="light" color="brand" size="sm" className={typography.tabularNums}>
              {t('teacher.reviews.questionIndex', { index: index + 1 })}
            </Badge>
            {question.difficulty ? (
              <Badge variant="outline" color="neutral" size="sm">
                {t(`teacher.exams.difficulty.${question.difficulty}`, {
                  defaultValue: question.difficulty,
                })}
              </Badge>
            ) : null}
          </Group>

          <Badge variant="light" color={statusTone(question.status)} size="sm">
            {t(`status.${statusKey}`)}
          </Badge>
        </Group>

        <DuplicateWarningsAlert
          warnings={warnings}
          isPending={isPending}
          question={question}
          onInspectDuplicates={onInspectDuplicates}
        />

        <Text size="md" fw={600} className={typography.preWrap}>
          {question.content}
        </Text>

        {images.length > 0 ? (
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
            {images.map((url, imgIdx) => (
              <Paper key={url} withBorder p="xs" className={surfaces.subtleSurface}>
                <Image
                  src={url}
                  alt={t('practice.imageAlt', { index: index + 1 + imgIdx })}
                  loading="lazy"
                  decoding="async"
                  fit="contain"
                  h={240}
                />
              </Paper>
            ))}
          </SimpleGrid>
        ) : null}

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
          {options.map((opt) => (
            <ReviewOptionCard
              key={opt.key}
              option={opt}
              correctAnswer={question.correct_answer}
            />
          ))}
        </SimpleGrid>

        <ReviewAnswerSummary
          correctAnswer={question.correct_answer}
          explanation={question.explanation}
        />

        {isPending ? (
          <ReviewQuestionActions
            qId={qId}
            question={question}
            approving={approving}
            retryingDuplicate={retryingDuplicate}
            showInspectAfterRetry={warnings.length === 0 && hasRetriedDuplicate}
            onEdit={onEdit}
            onApprove={onApprove}
            onReject={onReject}
            onRetryDuplicate={onRetryDuplicate}
            onInspectDuplicates={onInspectDuplicates}
          />
        ) : null}
      </Stack>
    </Card>
  )
}
