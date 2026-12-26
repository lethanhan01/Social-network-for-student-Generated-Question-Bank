import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useUserProposedSessionsQuery } from '@/queries/useAcademicQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { formatDate } from '@/utils/date'
import { readSessionStatus, type AcademicSession } from '@/types/academic.types'
import type { SemanticColor } from '@/theme'

interface ProfileProposedSessionsProps {
  userId: number
}

function getStatusColor(status: string): SemanticColor {
  if (status === 'APPROVED' || status === 'RESOLVED') return 'success'
  if (status === 'REJECTED') return 'danger'
  if (status === 'PENDING') return 'warning'
  if (status === 'REVIEWING') return 'brand'
  return 'neutral'
}

function mergeSessions(
  previous: AcademicSession[],
  incoming: AcademicSession[]
): AcademicSession[] {
  if (incoming.length === 0) return previous
  if (previous.length === 0) return incoming

  const seenIds = new Set(
    previous
      .map((item) => item.session_id)
      .filter((id): id is number => id != null)
  )
  const merged = [...previous]
  for (const item of incoming) {
    if (item.session_id == null || !seenIds.has(item.session_id)) {
      merged.push(item)
      if (item.session_id != null) {
        seenIds.add(item.session_id)
      }
    }
  }
  return merged
}

export function ProfileProposedSessions({
  userId,
}: Readonly<ProfileProposedSessionsProps>) {
  const { t } = useTranslation()
  const { t: ta } = useTranslation('academic')
  const [trackedUserId, setTrackedUserId] = useState(userId)
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [accumulated, setAccumulated] = useState<AcademicSession[]>([])

  if (trackedUserId !== userId) {
    setTrackedUserId(userId)
    setCursor(undefined)
    setAccumulated([])
  }

  const sessionsQuery = useUserProposedSessionsQuery(userId, {
    cursor,
    limit: 10,
  })

  const currentContents = (sessionsQuery.data?.contents ??
    []) as AcademicSession[]
  const sessions = mergeSessions(accumulated, currentContents)
  const pagination = sessionsQuery.data?.pagination
  const hasNext = Boolean(pagination?.has_next && pagination?.after != null)

  function handleLoadMore() {
    if (!pagination?.has_next || pagination.after == null) return
    setAccumulated(sessions)
    setCursor(String(pagination.after))
  }

  if (sessions.length === 0 && (sessionsQuery.isPending || sessionsQuery.isError)) {
    return (
      <QueryFeedback
        pending={sessionsQuery.isPending}
        error={sessionsQuery.error}
        onRetry={sessionsQuery.refetch}
      />
    )
  }

  if (sessions.length === 0) {
    return (
      <Paper withBorder p="xl">
        <Text size="sm" c="dimmed" ta="center">
          {t('profile.noProposedSessions')}
        </Text>
      </Paper>
    )
  }

  return (
    <Stack gap="md">
      {sessions.map((session, index) => {
        const status = readSessionStatus(session)
        return (
          <Paper
            key={session.session_id ?? `session-${index}`}
            component="article"
            withBorder
            p="md"
          >
            <Stack gap="xs">
              <Group justify="space-between" align="flex-start" gap="xs" wrap="wrap">
                <Title order={3} size="h5">
                  {session.title || session.session_code || `#${session.session_id ?? index + 1}`}
                </Title>
                {status !== 'UNKNOWN' ? (
                  <Badge
                    variant="light"
                    color={getStatusColor(status)}
                    size="sm"
                  >
                    {ta(`status.${status}`)}
                  </Badge>
                ) : null}
              </Group>

              <Group gap="sm" wrap="wrap">
                {session.subject_name ? (
                  <Badge variant="light" color="brand" size="sm">
                    {session.subject_name}
                  </Badge>
                ) : null}
                {session.created_at ? (
                  <Text
                    component="time"
                    dateTime={session.created_at}
                    size="xs"
                    c="dimmed"
                  >
                    {formatDate(session.created_at)}
                  </Text>
                ) : null}
              </Group>

              {session.session_id != null ? (
                <Group justify="flex-end">
                  <Button
                    component={Link}
                    to={`/student/practice/${session.session_id}`}
                    variant="light"
                    color="brand"
                    size="xs"
                  >
                    {t('profile.openPractice')}
                  </Button>
                </Group>
              ) : null}
            </Stack>
          </Paper>
        )
      })}

      {sessionsQuery.isError ? (
        <QueryFeedback
          error={sessionsQuery.error}
          onRetry={sessionsQuery.refetch}
        />
      ) : null}

      {hasNext || sessionsQuery.isFetching ? (
        <Button
          variant="outline"
          color="neutral"
          fullWidth
          mih={44}
          loading={sessionsQuery.isFetching}
          onClick={handleLoadMore}
        >
          {t('social.loadMore')}
        </Button>
      ) : null}
    </Stack>
  )
}
