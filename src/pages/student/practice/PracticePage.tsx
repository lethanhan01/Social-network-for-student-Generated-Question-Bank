import {
  Badge,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconList, IconPlayerPlay, IconRefresh, IconTrophy } from '@tabler/icons-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useAcademicSessionsQuery, useSessionQuestionsQuery } from '@/hooks/queries/useAcademicQuery'
import { canPracticeSession, positiveId, type AcademicSession } from '@/types/academic.types'
import { PracticeQuestion } from './PracticeQuestion'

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
  const rawIndex = Number(params.get('question'))
  const index = Number.isSafeInteger(rawIndex) && rawIndex >= 0 ? rawIndex : 0
  const validIndex =
    /^\d+$/.test(params.get('question') ?? '0') && Number.isSafeInteger(rawIndex) && rawIndex >= 0
  const current = validIndex ? questions[index] : undefined
  const list = (sessions.data?.pages.flatMap((page) => page.contents ?? []) ?? []).filter(
    (session) =>
      (!subjectId || session.subject_id === subjectId) &&
      (!('status' in session) || canPracticeSession(session as AcademicSession))
  )

  const isCompleted =
    questions.length > 0 && validIndex && index === questions.length && params.get('completed') === '1'
  const progressValue = questions.length > 0 ? Math.round(((index + 1) / questions.length) * 100) : 0

  function handleRestart() {
    questions.forEach((question) =>
      client.removeQueries({
        queryKey: queryKeys.practice.answer(question.question_id ?? 0, question.updated_at),
      })
    )
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('question', '0')
      next.delete('completed')
      return next
    })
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

        {rawId && !id ? (
          <AcademicFeedback empty={t('practice.invalid')} />
        ) : !id ? (
          sessions.isPending ? (
            <AcademicFeedback pending />
          ) : sessions.isError ? (
            <AcademicFeedback error={sessions.error} onRetry={sessions.refetch} />
          ) : list.length === 0 ? (
            <AcademicFeedback empty={t('practice.empty')} />
          ) : (
            <Stack component="section" gap="md">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                {list.map((session) => (
                  <Card
                    component="article"
                    key={session.session_id}
                    withBorder
                    radius="md"
                    padding="lg"
                  >
                    <Stack gap="sm" h="100%">
                      {session.subject_name ? (
                        <Badge variant="light" color="brand" size="sm" w="fit-content">
                          {session.subject_name}
                        </Badge>
                      ) : null}
                      <Title order={2} size="h5">
                        {session.title}
                      </Title>
                      <Stack gap="sm" mt="auto">
                        <Divider />
                        {session.session_id ? (
                          <Button
                            component={Link}
                            to={`/student/practice/${session.session_id}`}
                            color="brand"
                            variant="light"
                            size="sm"
                            w="fit-content"
                            leftSection={<IconPlayerPlay size={16} stroke={1.5} aria-hidden="true" />}
                          >
                            {t('practice.open')}
                          </Button>
                        ) : null}
                      </Stack>
                    </Stack>
                  </Card>
                ))}
              </SimpleGrid>

              {sessions.hasNextPage ? (
                <Group justify="center">
                  <Button
                    variant="default"
                    loading={sessions.isFetchingNextPage}
                    onClick={() => {
                      void sessions.fetchNextPage()
                    }}
                  >
                    {t('loadMore')}
                  </Button>
                </Group>
              ) : null}
            </Stack>
          )
        ) : query.isPending ? (
          <AcademicFeedback pending />
        ) : query.isError ? (
          <AcademicFeedback error={query.error} onRetry={query.refetch} />
        ) : !current ? (
          isCompleted ? (
            <Paper component="section" withBorder radius="md" p="xl">
              <Stack align="center" gap="md">
                <ThemeIcon variant="light" color="success" size={56} radius="xl">
                  <IconTrophy size={28} stroke={1.5} aria-hidden="true" />
                </ThemeIcon>
                <Title order={2} size="h3" ta="center">
                  {t('practice.completed')}
                </Title>
                <Group gap="sm" wrap="wrap" justify="center">
                  <Button
                    color="brand"
                    leftSection={<IconRefresh size={16} stroke={1.5} aria-hidden="true" />}
                    onClick={handleRestart}
                  >
                    {t('practice.restart')}
                  </Button>
                  <Button
                    component={Link}
                    to="/student/practice"
                    variant="default"
                    leftSection={<IconList size={16} stroke={1.5} aria-hidden="true" />}
                  >
                    {t('practice.choose')}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          ) : (
            <Stack component="section" gap="md">
              <AcademicFeedback empty={t(questions.length ? 'practice.invalid' : 'practice.empty')} />
              {questions.length > 0 ? (
                <Group>
                  <Button
                    color="brand"
                    leftSection={<IconRefresh size={16} stroke={1.5} aria-hidden="true" />}
                    onClick={handleRestart}
                  >
                    {t('practice.restart')}
                  </Button>
                </Group>
              ) : null}
            </Stack>
          )
        ) : (
          <Stack component="section" gap="md">
            <Paper withBorder radius="md" p="md">
              <Stack gap="xs">
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Badge variant="light" color="brand" size="md">
                    {t('practice.progress', { current: index + 1, total: questions.length })}
                  </Badge>
                  <Button
                    component={Link}
                    to="/student/practice"
                    variant="subtle"
                    color="neutral"
                    size="xs"
                    leftSection={<IconList size={14} stroke={1.5} aria-hidden="true" />}
                  >
                    {t('practice.choose')}
                  </Button>
                </Group>
                <Progress
                  value={progressValue}
                  color="brand"
                  radius="xl"
                  size="sm"
                  aria-label={t('practice.progress', { current: index + 1, total: questions.length })}
                />
              </Stack>
            </Paper>

            <PracticeQuestion
              key={`${id}-${index}-${current.question_id}-${current.updated_at}`}
              question={current}
              sessionId={id}
              questionIndex={index}
              onNext={() =>
                setParams((previous) => {
                  const next = new URLSearchParams(previous)
                  next.set('question', String(index + 1))
                  if (index + 1 === questions.length) next.set('completed', '1')
                  return next
                })
              }
            />
          </Stack>
        )}

        {id && !current && !isCompleted ? (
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
