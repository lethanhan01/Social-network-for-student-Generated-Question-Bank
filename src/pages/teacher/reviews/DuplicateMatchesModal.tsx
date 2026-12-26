import { useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useDuplicateMatchesQuery,
  useResolveBankConflictMutation,
} from '@/queries/useReviewQuery'
import { queryKeys } from '@/lib/query-keys'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import type {
  BankConflictAction,
  DuplicateMatchResponse,
  LiveSessionQuestionReviewDto,
} from '@/types/review.types'

interface DuplicateMatchesModalProps {
  sessionId: number
  question: LiveSessionQuestionReviewDto
  onClose: () => void
}

interface ResolveConflictFormValues {
  action: BankConflictAction
  reason: string
}

interface ResolveConflictFormProps {
  submitting: boolean
  onSubmit: (values: ResolveConflictFormValues) => Promise<void>
  onCancel: () => void
}

function ResolveConflictForm({
  submitting,
  onSubmit,
  onCancel,
}: Readonly<ResolveConflictFormProps>) {
  const { t } = useTranslation('academic')

  const schema = useMemo(
    () =>
      z.object({
        action: z.enum(['WITHDRAW', 'REQUEST_REVIEW']),
        reason: z
          .string()
          .trim()
          .min(5, t('teacher.reviews.duplicates.reasonRequired'))
          .max(500, t('teacher.reviews.duplicates.reasonRequired')),
      }),
    [t]
  )

  const form = useForm<ResolveConflictFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      action: 'WITHDRAW',
      reason: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  const { error: actionError, ...actionInputProps } = form.getInputProps('action')

  return (
    <Paper withBorder p="sm" className={surfaces.subtleSurface}>
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => {
          void onSubmit(values)
        })}
      >
        <Stack gap="sm">
          <Stack gap={4}>
            <Text size="sm" fw={500}>
              {t('teacher.reviews.duplicates.actionLabel')}
            </Text>
            <SegmentedControl
              key={form.key('action')}
              {...actionInputProps}
              fullWidth
              aria-label={t('teacher.reviews.duplicates.actionLabel')}
              disabled={submitting}
              data={[
                {
                  value: 'WITHDRAW',
                  label: t('teacher.reviews.duplicates.actionWithdraw'),
                },
                {
                  value: 'REQUEST_REVIEW',
                  label: t('teacher.reviews.duplicates.actionRequestReview'),
                },
              ]}
            />
            {actionError ? (
              <Text size="xs" c="danger" role="alert">
                {actionError}
              </Text>
            ) : null}
          </Stack>

          <Textarea
            key={form.key('reason')}
            {...form.getInputProps('reason')}
            label={t('teacher.reviews.duplicates.reasonLabel')}
            placeholder={t('teacher.reviews.duplicates.reasonPlaceholder')}
            withAsterisk
            rows={3}
            maxLength={500}
            disabled={submitting}
          />

          <Group component="footer" justify="flex-end" gap="xs">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="sm"
              mih={44}
              disabled={submitting}
              onClick={onCancel}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" size="sm" mih={44} loading={submitting}>
              {t('teacher.reviews.duplicates.submitResolve')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Paper>
  )
}

function MatchCard({
  match,
  isExpanded,
  submitting,
  onToggle,
  onResolve,
}: Readonly<{
  match: DuplicateMatchResponse
  isExpanded: boolean
  submitting: boolean
  onToggle: () => void
  onResolve: (values: ResolveConflictFormValues) => Promise<void>
}>) {
  const { t } = useTranslation('academic')
  const options = match.options ?? []

  let statusOrAction: ReactNode = null
  if (match.withdrawn === true) {
    statusOrAction = (
      <Badge color="danger" variant="light" w="fit-content">
        {t('teacher.reviews.duplicates.withdrawnBadge')}
      </Badge>
    )
  } else if (match.review_requested === true) {
    statusOrAction = (
      <Badge color="warning" variant="light" w="fit-content">
        {t('teacher.reviews.duplicates.reviewRequestedBadge')}
      </Badge>
    )
  } else if (match.question_id != null) {
    statusOrAction = (
      <Stack gap="sm">
        <Button
          type="button"
          variant="light"
          color="warning"
          size="sm"
          mih={44}
          w="fit-content"
          aria-expanded={isExpanded}
          onClick={onToggle}
        >
          {t('teacher.reviews.duplicates.resolveToggle')}
        </Button>
        {isExpanded ? (
          <ResolveConflictForm
            submitting={submitting}
            onSubmit={onResolve}
            onCancel={onToggle}
          />
        ) : null}
      </Stack>
    )
  }

  return (
    <Paper component="article" withBorder p="md">
      <Stack gap="sm">
        <Group justify="space-between" gap="xs" wrap="wrap">
          {match.question_id != null ? (
            <Badge variant="light" color="brand" size="sm" className={typography.tabularNums}>
              #{match.question_id}
            </Badge>
          ) : null}
        </Group>

        <Text size="sm" fw={600} className={typography.preWrap}>
          {match.content}
        </Text>

        {options.length > 0 ? (
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
            {options.map((opt) => {
              const isCorrect = Boolean(opt.is_correct)
              return (
                <Paper
                  key={opt.key ?? opt.text}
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

        {match.explanation ? (
          <Text size="xs" c="dimmed">
            {t('teacher.reviews.explanationLabel')} {match.explanation}
          </Text>
        ) : null}

        {statusOrAction ? (
          <>
            <Divider />
            {statusOrAction}
          </>
        ) : null}
      </Stack>
    </Paper>
  )
}

export function DuplicateMatchesModal({
  sessionId,
  question,
  onClose,
}: Readonly<DuplicateMatchesModalProps>) {
  const { t } = useTranslation('academic')
  const queryClient = useQueryClient()
  const questionId = question.question_id ?? 0
  const matchesQuery = useDuplicateMatchesQuery(sessionId, question.question_id)
  const resolveMutation = useResolveBankConflictMutation(sessionId, questionId)
  const [activeMatchId, setActiveMatchId] = useState<number | null>(null)

  const matches = matchesQuery.data ?? []

  async function handleResolve(matchId: number, values: ResolveConflictFormValues) {
    try {
      await resolveMutation.mutateAsync({
        matchId,
        payload: {
          action: values.action,
          reason: values.reason.trim(),
        },
      })
      toast.success(t('teacher.reviews.duplicates.resolveSuccess'))
      setActiveMatchId(null)
    } catch (error) {
      toast.error(getApiError(error, t('teacher.reviews.duplicates.resolveError')))
      if (questionId > 0) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.sessions.duplicateMatches(sessionId, questionId),
        })
      }
    }
  }

  let bodyContent: ReactNode
  if (matchesQuery.isPending) {
    bodyContent = <AcademicFeedback pending />
  } else if (matchesQuery.isError) {
    bodyContent = <AcademicFeedback error={matchesQuery.error} onRetry={matchesQuery.refetch} />
  } else if (matches.length === 0) {
    bodyContent = <AcademicFeedback empty={t('teacher.reviews.duplicates.emptyMatches')} />
  } else {
    bodyContent = (
      <Stack component="section" gap="sm">
        <Title order={3} size="h5">
          {t('teacher.reviews.duplicates.matchesHeading', { count: matches.length })}
        </Title>
        <Stack gap="sm">
          {matches.map((match, idx) => {
            const matchId = match.question_id
            const isExpanded = matchId != null && activeMatchId === matchId
            return (
              <MatchCard
                key={matchId ?? match.content ?? idx}
                match={match}
                isExpanded={isExpanded}
                submitting={resolveMutation.isPending && isExpanded}
                onToggle={() => {
                  if (matchId == null) return
                  setActiveMatchId((current) => (current === matchId ? null : matchId))
                }}
                onResolve={(values) => {
                  if (matchId == null) return Promise.resolve()
                  return handleResolve(matchId, values)
                }}
              />
            )
          })}
        </Stack>
      </Stack>
    )
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!resolveMutation.isPending) onClose()
      }}
      title={t('teacher.reviews.duplicates.modalTitle')}
      size="xl"
      centered
      closeButtonProps={{ 'aria-label': t('cancel') }}
    >
      <Stack gap="md">
        <Paper component="section" withBorder p="md" className={surfaces.subtleSurface}>
          <Stack gap="xs">
            <Text size="xs" fw={600} c="dimmed">
              {t('teacher.reviews.duplicates.currentQuestionLabel')}
            </Text>
            <Text size="sm" fw={600} className={typography.preWrap}>
              {question.content}
            </Text>
            {question.correct_answer ? (
              <Group gap={4} wrap="wrap">
                <Text size="xs" c="dimmed">
                  {t('teacher.reviews.correctAnswerLabel')}
                </Text>
                <Text size="xs" fw={700} c="brand">
                  {question.correct_answer}
                </Text>
              </Group>
            ) : null}
          </Stack>
        </Paper>

        {bodyContent}
      </Stack>
    </Modal>
  )
}
