import { Badge, Button, Card, Divider, Group, SimpleGrid, Stack, Title } from '@mantine/core'
import { IconPlayerPlay } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import type { AcademicSession } from '@/types/academic.types'

type SessionItem = Pick<AcademicSession, 'session_id' | 'title' | 'subject_name'>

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
        {sessions.map((session) => (
          <Card component="article" key={session.session_id} withBorder padding="lg">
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
