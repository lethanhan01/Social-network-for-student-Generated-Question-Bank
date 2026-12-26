import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconCheckbox } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Box,
  Button,
  Container,
  Grid,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useSubjectsQuery } from '@/hooks/queries/useCourseQuery'
import { useInfinitePendingSessionsQuery } from '@/hooks/queries/useReviewQuery'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import { positiveId } from '@/types/academic.types'
import { formatDateTime } from '@/utils/date'
import { ReviewSessionPanel } from './reviews/ReviewSessionPanel'

export default function TeacherReviewsPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const subjectId = positiveId(params.get('subjectId'))
  const selectedSessionId = positiveId(params.get('session'))

  const subjectsQuery = useSubjectsQuery()
  const sessionsQuery = useInfinitePendingSessionsQuery(subjectId)
  const sessions = sessionsQuery.data?.pages.flatMap((page) => page.items ?? []) ?? []
  const selectedSummary = sessions.find((item) => item.session_id === selectedSessionId)

  const subjectOptions = [
    { value: '', label: t('teacher.reviews.allSubjects') },
    ...(subjectsQuery.data ?? [])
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

  let sessionsContent: ReactNode
  if (sessionsQuery.isPending) {
    sessionsContent = <AcademicFeedback pending />
  } else if (sessionsQuery.isError) {
    sessionsContent = (
      <AcademicFeedback error={sessionsQuery.error} onRetry={sessionsQuery.refetch} />
    )
  } else if (sessions.length === 0) {
    sessionsContent = <AcademicFeedback empty={t('teacher.reviews.emptySessions')} />
  } else {
    sessionsContent = (
      <Stack component="section" gap="sm">
        {sessions.map((item) => {
          const isSelected = item.session_id === selectedSessionId
          return (
            <Paper
              key={item.session_id}
              component="article"
              withBorder
              radius="md"
              p="md"
              className={interactions.selectableCard}
              mod={{ selected: isSelected }}
            >
              <Stack gap="xs">
                <Group component="header" justify="space-between" gap="xs" wrap="wrap">
                  {item.topic ? (
                    <Badge variant="light" color="brand" size="sm">
                      {item.topic}
                    </Badge>
                  ) : null}
                  <Badge variant="light" color="warning" size="sm">
                    {t(`status.${item.status ?? 'PENDING'}`, {
                      defaultValue: item.status ?? 'PENDING',
                    })}
                  </Badge>
                </Group>

                <Text size="sm" fw={700} lineClamp={2}>
                  {item.title || t('teacher.reviews.sessionHeading', { id: item.session_id ?? 0 })}
                </Text>

                <Text size="xs" c="dimmed">
                  {[
                    item.author?.full_name,
                    item.created_at ? formatDateTime(item.created_at) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>

                <Button
                  type="button"
                  variant={isSelected ? 'light' : 'subtle'}
                  color={isSelected ? 'brand' : 'neutral'}
                  size="sm"
                  fullWidth
                  mih={44}
                  aria-pressed={isSelected}
                  onClick={() => updateParam('session', String(item.session_id ?? ''))}
                >
                  {t('common.details')}
                </Button>
              </Stack>
            </Paper>
          )
        })}

        {sessionsQuery.hasNextPage ? (
          <Button
            type="button"
            variant="outline"
            color="neutral"
            fullWidth
            mih={44}
            loading={sessionsQuery.isFetchingNextPage}
            onClick={() => {
              void sessionsQuery.fetchNextPage()
            }}
          >
            {t('loadMore')}
          </Button>
        ) : null}
      </Stack>
    )
  }

  return (
    <Container component="section" size="xl" px={0}>
      <Stack gap="lg">
        <Stack component="header" gap={4} pb="xs" className={surfaces.borderedBottom}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon variant="light" color="brand" size="lg" radius="md">
              <IconCheckbox size={20} stroke={1.5} aria-hidden="true" />
            </ThemeIcon>
            <Title order={1} size="h2">
              {t('teacher.reviews.title')}
            </Title>
          </Group>
          <Text size="sm" c="dimmed">
            {t('teacher.reviews.subtitle')}
          </Text>
        </Stack>

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 4 }} visibleFrom={selectedSessionId ? 'lg' : undefined}>
            <Stack component="aside" aria-label={t('teacher.reviews.sessionListAria')} gap="sm">
              <Select
                aria-label={t('teacher.reviews.subjectFilterAria')}
                value={subjectId ? String(subjectId) : ''}
                placeholder={t('teacher.reviews.allSubjects')}
                data={subjectOptions}
                allowDeselect={false}
                onChange={(value) => updateParam('subjectId', value || undefined)}
              />

              {sessionsContent}
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, lg: 8 }} visibleFrom={!selectedSessionId ? 'lg' : undefined}>
            <Box component="section">
              {selectedSessionId ? (
                <ReviewSessionPanel
                  key={selectedSessionId}
                  sessionId={selectedSessionId}
                  summary={selectedSummary}
                  onBack={() => updateParam('session')}
                  onCompleted={() => updateParam('session')}
                />
              ) : (
                <AcademicFeedback empty={t('teacher.reviews.selectPrompt')} />
              )}
            </Box>
          </Grid.Col>
        </Grid>
      </Stack>
    </Container>
  )
}
