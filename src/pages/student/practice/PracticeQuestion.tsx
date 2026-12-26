import { useState } from 'react'
import {
  Accordion,
  Alert,
  Button,
  Checkbox,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBulb,
  IconChartBar,
  IconCheck,
  IconFlag,
  IconStar,
  IconX,
} from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAnswerQuestionMutation } from '@/queries/useAcademicQuery'
import { getApiError } from '@/lib/api-error'
import type { AnswerQuestionResponse, PracticeQuestionDto } from '@/types'
import interactions from '@/styles/interactions.module.css'
import typography from '@/styles/typography.module.css'
import { QuestionRatingModal } from './QuestionRatingModal'
import { ReportQuestionModal } from './ReportQuestionModal'

type BackendHiddenFields = PracticeQuestionDto['hidden_fields'] & {
  selected_options?: Array<string | { key?: string }>
  was_correct?: boolean
}

function extractOptionKey(item: string | { key?: string }) {
  return typeof item === 'string' ? item : (item?.key ?? '')
}

function extractServerState(question: PracticeQuestionDto) {
  const hidden = question.hidden_fields as BackendHiddenFields | undefined
  const selected = (hidden?.selected_options ?? []).map(extractOptionKey).filter(Boolean)
  if (!question.my_interaction?.answered) {
    return { hidden, selected, result: undefined }
  }
  const derivedCorrect = hidden?.correct_answer ? selected.includes(hidden.correct_answer) : false
  const result: AnswerQuestionResponse = {
    is_correct: hidden?.was_correct ?? derivedCorrect,
    correct_answer: hidden?.correct_answer,
    explanation: hidden?.explanation,
  }
  return { hidden, selected, result }
}

function gradeFromHiddenFields(
  selectedOptions: string[],
  hidden: BackendHiddenFields | undefined
): AnswerQuestionResponse | undefined {
  if (!hidden?.correct_answer) return undefined
  const expected = new Set(
    hidden.correct_answer
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
  )
  const actual = new Set(selectedOptions.map((part) => part.trim()).filter(Boolean))
  const isCorrect =
    expected.size === actual.size && [...expected].every((value) => actual.has(value))
  return {
    is_correct: isCorrect,
    correct_answer: hidden.correct_answer,
    explanation: hidden.explanation,
  }
}

function PracticeOptionList({
  options,
  selected,
  disabled,
  onChange,
}: Readonly<{
  options: NonNullable<PracticeQuestionDto['options']>
  selected: string[]
  disabled: boolean
  onChange: (next: string[]) => void
}>) {
  const { t } = useTranslation('academic')
  return (
    <Checkbox.Group value={selected} onChange={onChange} aria-label={t('composer.options')}>
      <Stack gap="sm">
        {options.map((option) => {
          const key = option.key ?? ''
          const checked = selected.includes(key)
          return (
            <Checkbox.Card
              key={key}
              value={key}
              p="md"
              disabled={disabled || !key}
              className={interactions.optionCard}
              mod={{ checked }}
            >
              <Group wrap="nowrap" align="flex-start" gap="sm">
                <Checkbox.Indicator />
                <Text size="sm" fw={checked ? 600 : 400}>
                  {option.key}. {option.text}
                </Text>
              </Group>
            </Checkbox.Card>
          )
        })}
      </Stack>
    </Checkbox.Group>
  )
}

function PracticeQuestionFeedback({ result }: Readonly<{ result: AnswerQuestionResponse }>) {
  const { t } = useTranslation('academic')
  const icon = result.is_correct ? (
    <IconCheck size={18} stroke={1.5} aria-hidden="true" />
  ) : (
    <IconX size={18} stroke={1.5} aria-hidden="true" />
  )
  return (
    <Stack gap="sm">
      <Alert
        variant="light"
        color={result.is_correct ? 'success' : 'danger'}
        role="status"
        icon={icon}
        title={t(result.is_correct ? 'practice.correct' : 'practice.incorrect')}
      >
        {result.correct_answer ? (
          <Text size="sm" fw={500}>
            {t('practice.correctAnswer', { answer: result.correct_answer })}
          </Text>
        ) : null}
      </Alert>

      {result.explanation ? (
        <Accordion variant="separated" defaultValue="explanation">
          <Accordion.Item value="explanation">
            <Accordion.Control icon={<IconBulb size={16} stroke={1.5} aria-hidden="true" />}>
              {t('composer.explanation')}
            </Accordion.Control>
            <Accordion.Panel>
              <Text size="sm" className={typography.preWrap}>
                {result.explanation}
              </Text>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ) : null}
    </Stack>
  )
}

function PracticeQuestionActions({
  isHistory,
  hasResult,
  isPending,
  canSubmit,
  questionId,
  sessionId,
  questionIndex,
  onSubmit,
  onPrev,
  onNext,
  onRate,
}: Readonly<{
  isHistory: boolean
  hasResult: boolean
  isPending: boolean
  canSubmit: boolean
  questionId?: number
  sessionId: number
  questionIndex: number
  onSubmit: () => void
  onPrev?: () => void
  onNext: () => void
  onRate: () => void
}>) {
  const { t } = useTranslation('academic')

  if (!isHistory && !hasResult) {
    return (
      <Button color="brand" loading={isPending} disabled={!canSubmit} onClick={onSubmit}>
        {t('practice.submit')}
      </Button>
    )
  }

  return (
    <>
      {isHistory && onPrev ? (
        <Button
          variant="default"
          leftSection={<IconArrowLeft size={16} stroke={1.5} aria-hidden="true" />}
          onClick={onPrev}
        >
          {t('practice.prev')}
        </Button>
      ) : null}
      <Button
        color="brand"
        rightSection={<IconArrowRight size={16} stroke={1.5} aria-hidden="true" />}
        onClick={onNext}
      >
        {t('practice.next')}
      </Button>
      {hasResult ? (
        <>
          <Button
            variant="default"
            leftSection={<IconStar size={16} stroke={1.5} aria-hidden="true" />}
            onClick={onRate}
          >
            {t('practice.rate')}
          </Button>
          <Button
            component={Link}
            variant="subtle"
            color="neutral"
            leftSection={<IconChartBar size={16} stroke={1.5} aria-hidden="true" />}
            to={`/student/questions/${questionId}/analytics?sessionId=${sessionId}&question=${questionIndex}`}
          >
            {t('analytics.title')}
          </Button>
        </>
      ) : null}
    </>
  )
}

export function PracticeQuestion({
  question,
  sessionId,
  onNext,
  onPrev,
  questionIndex = 0,
  mode = 'practice',
}: Readonly<{
  question: PracticeQuestionDto
  sessionId: number
  onNext: () => void
  onPrev?: () => void
  questionIndex?: number
  mode?: 'practice' | 'history'
}>) {
  const { t } = useTranslation('academic')
  const isHistory = mode === 'history'
  const server = extractServerState(question)
  const [selected, setSelected] = useState<string[]>(() => (isHistory ? server.selected : []))
  const [fallbackResult, setFallbackResult] = useState<AnswerQuestionResponse | undefined>(
    undefined
  )
  const [rating, setRating] = useState(false)
  const [reporting, setReporting] = useState(false)
  const answer = useAnswerQuestionMutation(question.question_id ?? 0)
  const result = isHistory ? server.result : (answer.data ?? fallbackResult)
  const optionsDisabled = isHistory || answer.isPending || Boolean(result)

  function handleOptionChange(next: string[]) {
    if (isHistory) return
    answer.reset()
    setFallbackResult(undefined)
    setSelected(next)
  }

  function handleAnswerError() {
    // Fallback to local grading if backend rejects re-answering an already answered question
    if (!question.my_interaction?.answered) return
    const local = gradeFromHiddenFields(selected, server.hidden)
    if (!local) return
    answer.reset()
    setFallbackResult(local)
  }

  function handleSubmit() {
    if (!selected.length || !question.question_id) return
    setFallbackResult(undefined)
    answer.mutate(
      { selected_options: selected, question_updated_at: question.updated_at },
      { onError: handleAnswerError }
    )
  }

  return (
    <Paper component="article" withBorder p="lg">
      <Stack gap="md">
        <Title order={2} size="h4" className={typography.preWrap}>
          {question.content}
        </Title>
        <Text size="sm" c="dimmed">
          {t('practice.select')}
        </Text>

        <PracticeOptionList
          options={question.options ?? []}
          selected={selected}
          disabled={optionsDisabled}
          onChange={handleOptionChange}
        />

        {answer.isError ? (
          <Alert
            variant="light"
            color="danger"
            role="alert"
            icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
          >
            {getApiError(answer.error, t('saveError'))}
          </Alert>
        ) : null}

        {isHistory && !result ? (
          <Text size="sm" c="dimmed">
            {t('practice.notAnsweredYet')}
          </Text>
        ) : null}

        {result ? <PracticeQuestionFeedback result={result} /> : null}

        <Divider />

        <Group gap="xs" wrap="wrap">
          <PracticeQuestionActions
            isHistory={isHistory}
            hasResult={Boolean(result)}
            isPending={answer.isPending}
            canSubmit={Boolean(selected.length && question.question_id)}
            questionId={question.question_id}
            sessionId={sessionId}
            questionIndex={questionIndex}
            onSubmit={handleSubmit}
            onPrev={onPrev}
            onNext={onNext}
            onRate={() => setRating(true)}
          />
          {question.question_id ? (
            <Button
              variant="subtle"
              color="danger"
              size="sm"
              ml="auto"
              leftSection={<IconFlag size={16} stroke={1.5} aria-hidden="true" />}
              onClick={() => setReporting(true)}
            >
              {t('practice.reportError')}
            </Button>
          ) : null}
        </Group>
      </Stack>

      {rating && question.question_id ? (
        <QuestionRatingModal questionId={question.question_id} onClose={() => setRating(false)} />
      ) : null}

      {question.question_id ? (
        <ReportQuestionModal
          questionId={question.question_id}
          opened={reporting}
          onClose={() => setReporting(false)}
        />
      ) : null}
    </Paper>
  )
}
