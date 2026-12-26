import { Badge, Button, Card, Divider, Group, Stack, Text, Title } from '@mantine/core'
import { IconEye, IconFileUnknown, IconPlayerPlay } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatDateTime } from '@/utils/date'
import { canPracticeSession, readSessionStatus, type AcademicSession } from '@/types/academic.types'
import type { SemanticColor } from '@/theme'
import typography from '@/styles/typography.module.css'

function statusColor(status: string): SemanticColor {
  if (status === 'APPROVED' || status === 'RESOLVED') return 'success'
  if (status === 'REJECTED') return 'danger'
  if (status === 'PENDING') return 'warning'
  if (status === 'REVIEWING') return 'brand'
  return 'neutral'
}

export function ProposalCard({
  session,
  onOpen,
}: Readonly<{
  session: AcademicSession
  onOpen: (id: number) => void
}>) {
  const { t } = useTranslation('academic')
  const status = readSessionStatus(session)

  return (
    <Card component="article" withBorder radius="md" padding="lg">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
          <Stack gap={2}>
            <Text size="sm" fw={600} c="brand">
              {session.subject_name ?? session.subject_code}
            </Text>
            <Text size="xs" c="dimmed">
              {formatDateTime(session.created_at)}
            </Text>
          </Stack>
          <Badge variant="light" color={statusColor(status)} size="sm">
            {t(`status.${status}`)}
          </Badge>
        </Group>

        <Title order={2} size="h5">
          {session.title ?? t('proposals.untitled')}
        </Title>

        {session.content ? (
          <Text size="sm" c="dimmed" className={typography.preWrap}>
            {session.content}
          </Text>
        ) : null}

        <Group gap="xs">
          <IconFileUnknown size={16} stroke={1.5} aria-hidden="true" />
          <Text size="sm" c="dimmed">
            {t('questionCount', { count: session.question_counts ?? 0 })}
          </Text>
        </Group>

        <Divider />

        <Group gap="xs" wrap="wrap">
          {session.session_id ? (
            <Button
              variant="default"
              size="sm"
              leftSection={<IconEye size={16} stroke={1.5} aria-hidden="true" />}
              onClick={() => onOpen(session.session_id!)}
            >
              {t('proposals.detail')}
            </Button>
          ) : null}
          {session.session_id && canPracticeSession(session) ? (
            <Button
              component={Link}
              to={`/student/practice/${session.session_id}`}
              variant="light"
              color="brand"
              size="sm"
              leftSection={<IconPlayerPlay size={16} stroke={1.5} aria-hidden="true" />}
            >
              {t('practice.open')}
            </Button>
          ) : null}
        </Group>
      </Stack>
    </Card>
  )
}
