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
  IconArrowRight,
  IconBulb,
  IconChartBar,
  IconCheck,
  IconStar,
  IconX,
} from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { queryKeys } from '@/lib/query-keys'
import { useAnswerQuestionMutation } from '@/hooks/queries/useAcademicQuery'
import { getApiError } from '@/lib/api-error'
import type { AnswerQuestionResponse, PracticeQuestionDto } from '@/types'
import interactions from '@/styles/interactions.module.css'
import typography from '@/styles/typography.module.css'
import { QuestionRatingModal } from './QuestionRatingModal'

type BackendHiddenFields = PracticeQuestionDto['hidden_fields'] & {
  selected_options?: Array<string | { key?: string }>
  was_correct?: boolean
}

export function PracticeQuestion({
  question,
  sessionId,
  onNext,
  questionIndex = 0,
}: Readonly<{
  question: PracticeQuestionDto
  sessionId: number
  onNext: () => void
  questionIndex?: number
}>) {
  const { t } = useTranslation('academic')
  const client = useQueryClient()
  const hidden = question.hidden_fields as BackendHiddenFields | undefined
  const serverSelected = (hidden?.selected_options ?? [])
    .map((item) => (typeof item === 'string' ? item : item?.key ?? ''))
    .filter(Boolean)
  const serverResult: AnswerQuestionResponse | undefined = question.my_interaction?.answered
    ? {
        is_correct:
          hidden?.was_correct ??
          (hidden?.correct_answer ? serverSelected.includes(hidden.correct_answer) : false),
        correct_answer: hidden?.correct_answer,
        explanation: hidden?.explanation,
      }
    : undefined
  const [saved] = useState(() =>
    client.getQueryData<{ result: AnswerQuestionResponse; selected: string[] }>(
      queryKeys.practice.answer(question.question_id ?? 0, question.updated_at)
    )
  )
  const [selected, setSelected] = useState<string[]>(saved?.selected ?? serverSelected)
  const [rating, setRating] = useState(false)
  const answer = useAnswerQuestionMutation(question.question_id ?? 0)
  const result = answer.data ?? saved?.result ?? serverResult

  return (
    <Paper component="article" withBorder radius="md" p="lg">
      <Stack gap="md">
        <Title order={2} size="h4" className={typography.preWrap}>
          {question.content}
        </Title>
        <Text size="sm" c="dimmed">
          {t('practice.select')}
        </Text>

        <Checkbox.Group
          value={selected}
          onChange={(next) => {
            answer.reset()
            setSelected(next)
          }}
          aria-label={t('composer.options')}
        >
          <Stack gap="sm">
            {(question.options ?? []).map((option) => {
              const key = option.key ?? ''
              const checked = selected.includes(key)
              return (
                <Checkbox.Card
                  key={key}
                  value={key}
                  radius="md"
                  p="md"
                  disabled={answer.isPending || Boolean(result) || !key}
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

        {answer.isError ? (
          <Alert
            variant="light"
            color="danger"
            radius="md"
            role="alert"
            icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
          >
            {getApiError(answer.error, t('saveError'))}
          </Alert>
        ) : null}

        {result ? (
          <Stack gap="sm">
            <Alert
              variant="light"
              color={result.is_correct ? 'success' : 'danger'}
              radius="md"
              role="status"
              icon={
                result.is_correct ? (
                  <IconCheck size={18} stroke={1.5} aria-hidden="true" />
                ) : (
                  <IconX size={18} stroke={1.5} aria-hidden="true" />
                )
              }
              title={t(result.is_correct ? 'practice.correct' : 'practice.incorrect')}
            >
              {result.correct_answer ? (
                <Text size="sm" fw={500}>
                  {t('practice.correctAnswer', { answer: result.correct_answer })}
                </Text>
              ) : null}
            </Alert>

            {result.explanation ? (
              <Accordion variant="separated" radius="md" defaultValue="explanation">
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
        ) : null}

        <Divider />

        <Group gap="xs" wrap="wrap">
          {!result ? (
            <Button
              color="brand"
              loading={answer.isPending}
              disabled={!selected.length || !question.question_id}
              onClick={() =>
                answer.mutate({
                  selected_options: selected,
                  question_updated_at: question.updated_at,
                })
              }
            >
              {t('practice.submit')}
            </Button>
          ) : (
            <>
              <Button
                color="brand"
                rightSection={<IconArrowRight size={16} stroke={1.5} aria-hidden="true" />}
                onClick={onNext}
              >
                {t('practice.next')}
              </Button>
              <Button
                variant="default"
                leftSection={<IconStar size={16} stroke={1.5} aria-hidden="true" />}
                onClick={() => setRating(true)}
              >
                {t('practice.rate')}
              </Button>
              <Button
                component={Link}
                variant="subtle"
                color="neutral"
                leftSection={<IconChartBar size={16} stroke={1.5} aria-hidden="true" />}
                to={`/student/questions/${question.question_id}/analytics?sessionId=${sessionId}&question=${questionIndex}`}
              >
                {t('analytics.title')}
              </Button>
            </>
          )}
        </Group>
      </Stack>

      {rating && question.question_id ? (
        <QuestionRatingModal questionId={question.question_id} onClose={() => setRating(false)} />
      ) : null}
    </Paper>
  )
}
