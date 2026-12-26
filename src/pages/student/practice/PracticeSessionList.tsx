import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
  VisuallyHidden,
} from '@mantine/core'
import { IconHeart, IconMessageCircle, IconPlayerPlay } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import type { AcademicSession } from '@/types/academic.types'

export type SessionItem = Pick<AcademicSession, 'session_id' | 'title' | 'subject_name'> & {
  subject_code?: string
  question_counts?: number
  content?: string
  react_count?: number
  comment_count?: number
  created_at?: string
}

export function PracticeSessionList({
  sessions,
  isPending,
  isError,
  error,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: Readonly<{
  sessions: SessionItem[]
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) return <AcademicFeedback pending />
  if (isError) return <AcademicFeedback error={error} onRetry={onRetry} />
  if (sessions.length === 0) return <AcademicFeedback empty={t('practice.empty')} />

  return (
    <Stack component="section" gap="md">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        {sessions.map((session) => {
          const subjectLabel =
            session.subject_code && session.subject_name
              ? `${session.subject_code} · ${session.subject_name}`
              : session.subject_name ?? session.subject_code
          const hasMetaCounts = session.react_count != null || session.comment_count != null

          return (
            <Card component="article" key={session.session_id} withBorder padding="lg">
              <Stack gap="sm" h="100%">
                {subjectLabel || session.question_counts != null ? (
                  <Group gap="xs" wrap="wrap">
                    {subjectLabel ? (
                      <Badge variant="light" color="brand" size="sm">
                        {subjectLabel}
                      </Badge>
                    ) : null}
                    {session.question_counts != null ? (
                      <Badge variant="light" color="neutral" size="sm">
                        {t('practice.catalog.questionCount', { count: session.question_counts })}
                      </Badge>
                    ) : null}
                  </Group>
                ) : null}

                <Title order={2} size="h5">
                  {session.title}
                </Title>

                {session.content ? (
                  <Text size="sm" c="dimmed" lineClamp={2}>
                    {session.content}
                  </Text>
                ) : null}

                {hasMetaCounts ? (
                  <Group gap="md" c="dimmed">
                    {session.react_count != null ? (
                      <Group gap={4}>
                        <IconHeart size={14} stroke={1.5} aria-hidden="true" />
                        <VisuallyHidden>{t('proposals.card.reactions')}</VisuallyHidden>
                        <Text size="xs" c="dimmed">
                          {session.react_count}
                        </Text>
                      </Group>
                    ) : null}
                    {session.comment_count != null ? (
                      <Group gap={4}>
                        <IconMessageCircle size={14} stroke={1.5} aria-hidden="true" />
                        <VisuallyHidden>{t('proposals.card.comments')}</VisuallyHidden>
                        <Text size="xs" c="dimmed">
                          {session.comment_count}
                        </Text>
                      </Group>
                    ) : null}
                  </Group>
                ) : null}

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
          )
        })}
      </SimpleGrid>

      {hasNextPage ? (
        <Group justify="center">
          <Button variant="default" loading={isFetchingNextPage} onClick={onLoadMore}>
            {t('loadMore')}
          </Button>
        </Group>
      ) : null}
    </Stack>
  )
}
