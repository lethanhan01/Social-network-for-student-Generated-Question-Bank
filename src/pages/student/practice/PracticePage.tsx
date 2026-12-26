import { type ReactNode, useState } from 'react'
import { Button, Container, Group, Stack, Text, Title } from '@mantine/core'
import { IconList } from '@tabler/icons-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useAcademicSessionsQuery, useSessionQuestionsQuery } from '@/hooks/queries/useAcademicQuery'
import { canPracticeSession, positiveId, type AcademicSession } from '@/types/academic.types'
import { PracticeSessionBody } from './PracticeSessionBody'
import { PracticeSessionList } from './PracticeSessionList'

function parseQuestionIndex(raw: string | null) {
  const num = Number(raw)
  const valid = /^\d+$/.test(raw ?? '0') && Number.isSafeInteger(num) && num >= 0
  return { index: valid ? num : 0, valid }
}

export default function PracticePage() {
  const { t } = useTranslation('academic')
  const client = useQueryClient()
  const { sessionId: rawId } = useParams()
  const id = positiveId(rawId)
  const [params, setParams] = useSearchParams()
  const subjectId = positiveId(params.get('subjectId'))
  const sessions = useAcademicSessionsQuery('RESOLVED', !rawId)
  const query = useSessionQuestionsQuery(id)
  const questions = query.data?.questions ?? []
  const { index, valid: validIndex } = parseQuestionIndex(params.get('question'))
  const current = validIndex ? questions[index] : undefined

  const [mode, setMode] = useState<'practice' | 'history'>('practice')
  const [runKey, setRunKey] = useState(0)
  const [trackedId, setTrackedId] = useState(id)
  if (trackedId !== id) {
    setTrackedId(id)
    setMode('practice')
    setRunKey((key) => key + 1)
  }

  const allSessions = sessions.data?.pages.flatMap((page) => page.contents ?? []) ?? []
  const list = allSessions.filter((session) => {
    const matchesSubject = !subjectId || session.subject_id === subjectId
    const playable = !('status' in session) || canPracticeSession(session as AcademicSession)
    return matchesSubject && playable
  })

  const hasHistory = questions.some((question) => Boolean(question.my_interaction?.answered))
  const isCompleted =
    questions.length > 0 && validIndex && index === questions.length && params.get('completed') === '1'
  const showBackToChoose = Boolean(id && !current && !isCompleted)

  function goToQuestion(nextIndex: number, completed = false) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('question', String(nextIndex))
      if (completed) next.set('completed', '1')
      else next.delete('completed')
      return next
    })
  }

  function handleRestart() {
    questions.forEach((question) =>
      client.removeQueries({
        queryKey: queryKeys.practice.answer(question.question_id ?? 0, question.updated_at),
      })
    )
    setMode('practice')
    setRunKey((key) => key + 1)
    goToQuestion(0)
  }

  function handleViewHistory() {
    setMode('history')
    goToQuestion(0)
  }

  let body: ReactNode
  if (rawId && !id) {
    body = <AcademicFeedback empty={t('practice.invalid')} />
  } else if (!id) {
    body = (
      <PracticeSessionList
        sessions={list}
        isPending={sessions.isPending}
        isError={sessions.isError}
        error={sessions.error}
        onRetry={sessions.refetch}
        hasNextPage={sessions.hasNextPage}
        isFetchingNextPage={sessions.isFetchingNextPage}
        onLoadMore={() => {
          void sessions.fetchNextPage()
        }}
      />
    )
  } else {
    body = (
      <PracticeSessionBody
        sessionId={id}
        questions={questions}
        current={current}
        index={index}
        mode={mode}
        runKey={runKey}
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        isCompleted={isCompleted}
        hasHistory={hasHistory}
        onRetry={query.refetch}
        onRestart={handleRestart}
        onViewHistory={handleViewHistory}
        onGoToQuestion={goToQuestion}
      />
    )
  }

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Stack component="header" gap={4}>
          <Text size="xs" fw={600} c="brand" tt="uppercase">
            {t('hub')}
          </Text>
          <Title order={1} size="h2">
            {query.data?.title ?? t('practice.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('practice.subtitle')}
          </Text>
        </Stack>

        {body}

        {showBackToChoose ? (
          <Group>
            <Button
              component={Link}
              to="/student/practice"
              variant="subtle"
              color="neutral"
              size="sm"
              leftSection={<IconList size={16} stroke={1.5} aria-hidden="true" />}
            >
              {t('practice.choose')}
            </Button>
          </Group>
        ) : null}
      </Stack>
    </Container>
  )
}
