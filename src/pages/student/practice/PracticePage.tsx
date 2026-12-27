import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  CloseButton,
  Container,
  Group,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconList, IconSearch } from '@tabler/icons-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useAcademicSessionsQuery, useSessionQuestionsQuery } from '@/queries/useAcademicQuery'
import { useSubjectsQuery } from '@/queries/useCourseQuery'
import { useInfinitePracticeCatalogQuery } from '@/queries/useSessionsQuery'
import { canPracticeSession, positiveId, type AcademicSession } from '@/types/academic.types'
import { createVietnameseMatcher, normalizeSearchQuery } from '@/utils/vietnamese-search'
import { PracticeSessionBody } from './PracticeSessionBody'
import { PracticeSessionList } from './PracticeSessionList'

function parseQuestionIndex(raw: string | null) {
  const num = Number(raw)
  const valid = /^\d+$/.test(raw ?? '0') && Number.isSafeInteger(num) && num >= 0
  return { index: valid ? num : 0, valid }
}

function PracticeCatalogSection() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const source = params.get('source') === 'mine' ? 'mine' : 'catalog'
  const subjectId = positiveId(params.get('subjectId'))
  const urlQ = params.get('q') ?? ''
  const [searchInput, setSearchInput] = useState(urlQ)
  const lastSyncedUrlRef = useRef(urlQ)
  const [debouncedQ] = useDebouncedValue(searchInput, 300)
  const normalizedDebouncedQ = normalizeSearchQuery(debouncedQ)

  useEffect(() => {
    if (urlQ !== lastSyncedUrlRef.current) {
      lastSyncedUrlRef.current = urlQ
      setSearchInput(urlQ)
    }
  }, [urlQ])

  useEffect(() => {
    if (normalizedDebouncedQ === lastSyncedUrlRef.current) return
    lastSyncedUrlRef.current = normalizedDebouncedQ
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (normalizedDebouncedQ) next.set('q', normalizedDebouncedQ)
        else next.delete('q')
        return next
      },
      { replace: true }
    )
  }, [normalizedDebouncedQ, setParams])

  const subjectsQuery = useSubjectsQuery()
  const catalogQuery = useInfinitePracticeCatalogQuery(
    { subject_id: subjectId, q: normalizedDebouncedQ || undefined, limit: 12 },
    source === 'catalog'
  )
  const mySessionsQuery = useAcademicSessionsQuery('RESOLVED', source === 'mine')

  const subjectOptions = useMemo(
    () =>
      (subjectsQuery.data ?? [])
        .filter((subject) => subject.subject_id != null)
        .map((subject) => ({
          value: String(subject.subject_id),
          label:
            subject.code && subject.name
              ? `${subject.code} · ${subject.name}`
              : subject.name ?? subject.code ?? String(subject.subject_id),
        })),
    [subjectsQuery.data]
  )

  const catalogSessions = useMemo(
    () => catalogQuery.data?.pages.flatMap((page) => page.contents ?? []) ?? [],
    [catalogQuery.data?.pages]
  )
  const allMySessions = useMemo(
    () => mySessionsQuery.data?.pages.flatMap((page) => page.contents ?? []) ?? [],
    [mySessionsQuery.data?.pages]
  )
  const mySessions = useMemo(() => {
    const matches = createVietnameseMatcher(debouncedQ)
    return allMySessions.filter((session) => {
      const matchesSubject = !subjectId || session.subject_id === subjectId
      const playable = !('status' in session) || canPracticeSession(session as AcademicSession)
      const matchesQuery = matches(
        `${session.title ?? ''} ${session.content ?? ''} ${session.subject_name ?? ''} ${session.subject_code ?? ''}`
      )
      return matchesSubject && playable && matchesQuery
    })
  }, [allMySessions, debouncedQ, subjectId])

  const activeQuery = source === 'catalog' ? catalogQuery : mySessionsQuery
  const visibleSessions = source === 'catalog' ? catalogSessions : mySessions

  function updateParam(key: string, value?: string) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true }
    )
  }

  return (
    <Stack gap="lg">
      <Paper component="section" withBorder p="md">
        <Group justify="space-between" wrap="wrap" gap="sm">
          <SegmentedControl
            size="sm"
            aria-label={t('practice.title')}
            value={source}
            onChange={(value) => updateParam('source', value === 'mine' ? 'mine' : undefined)}
            data={[
              { value: 'catalog', label: t('practice.catalog.tabCatalog') },
              { value: 'mine', label: t('practice.catalog.tabMine') },
            ]}
          />
          <TextInput
            flex={1}
            miw={220}
            aria-label={t('practice.catalog.searchPlaceholder')}
            placeholder={t('practice.catalog.searchPlaceholder')}
            leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
            rightSection={
              searchInput ? (
                <CloseButton
                  size="sm"
                  aria-label={t('close')}
                  onClick={() => setSearchInput('')}
                />
              ) : null
            }
            value={searchInput}
            onChange={(event) => setSearchInput(event.currentTarget.value)}
          />
          <Select
            miw={220}
            aria-label={t('practice.catalog.subjectPlaceholder')}
            placeholder={t('practice.catalog.subjectPlaceholder')}
            clearable
            clearButtonProps={{ 'aria-label': t('practice.catalog.allSubjects') }}
            value={subjectId ? String(subjectId) : null}
            onChange={(value) => updateParam('subjectId', value ?? undefined)}
            data={subjectOptions}
          />
        </Group>
      </Paper>

      <PracticeSessionList
        sessions={visibleSessions}
        isPending={activeQuery.isPending}
        isError={activeQuery.isError}
        error={activeQuery.error}
        onRetry={activeQuery.refetch}
        hasNextPage={activeQuery.hasNextPage}
        isFetchingNextPage={activeQuery.isFetchingNextPage}
        onLoadMore={() => {
          void activeQuery.fetchNextPage()
        }}
      />
    </Stack>
  )
}

export default function PracticePage() {
  const { t } = useTranslation('academic')
  const client = useQueryClient()
  const { sessionId: rawId } = useParams()
  const id = positiveId(rawId)
  const [params, setParams] = useSearchParams()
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
    body = <PracticeCatalogSection />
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
