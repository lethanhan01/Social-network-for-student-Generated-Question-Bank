import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { PortalDialog } from '@/components/portal/PortalDialog'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import { useNotificationDetailQuery } from '@/queries/usePortalQuery'
import { formatDateTime } from '@/utils/date'
import { notificationPath } from '@/utils/notification-target'
import type { NotificationDto } from '@/types'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'

export interface NotificationDetailModalProps {
  notificationId: number | null
  isTeacher?: boolean
  onClose: () => void
  onNavigate: (path: string) => void
}

type ConfirmedQuestionItem = NonNullable<
  NonNullable<NotificationDto['metadata']>['confirmed_questions']
>[number]

function NotificationDetailHeader({
  detail,
}: Readonly<{ detail: NotificationDto }>) {
  return (
    <Group wrap="nowrap" align="center" gap="sm">
      <Avatar
        src={detail.actor?.avatar_url || detail.icon_url || undefined}
        alt={detail.actor?.full_name || detail.title || ''}
        color="brand"
      />
      <Stack gap={2} flex={1} miw={0}>
        {detail.actor?.full_name ? (
          <Text size="sm" fw={600}>
            {detail.actor.full_name}
          </Text>
        ) : null}
        {detail.created_at ? (
          <Text size="xs" c="dimmed">
            {formatDateTime(detail.created_at)}
          </Text>
        ) : null}
      </Stack>
      {detail.type ? (
        <Badge variant="light" color="neutral" size="xs">
          {detail.type}
        </Badge>
      ) : null}
    </Group>
  )
}

function ConfirmedQuestionCard({
  item,
}: Readonly<{ item: ConfirmedQuestionItem }>) {
  const { t } = useTranslation('portal')
  return (
    <Paper withBorder p="sm" className={surfaces.subtleSurface}>
      <Stack gap={4}>
        <Group justify="space-between" align="center" gap="xs" wrap="wrap">
          {item.subject_name ? (
            <Text size="xs" fw={600} c="brand">
              {item.subject_name}
            </Text>
          ) : null}
          {item.points != null ? (
            <Badge variant="light" color="success" size="xs">
              {t('notifications.pointsEarned', {
                points: item.points,
              })}
            </Badge>
          ) : null}
        </Group>
        {item.question_snippet ? (
          <Text size="sm" className={typography.preLine}>
            {item.question_snippet}
          </Text>
        ) : null}
      </Stack>
    </Paper>
  )
}

function ConfirmedQuestionsSection({
  questions,
}: Readonly<{ questions: ConfirmedQuestionItem[] }>) {
  const { t } = useTranslation('portal')
  if (questions.length === 0) return null

  return (
    <>
      <Divider />
      <Stack gap="xs">
        <Title order={3} size="h5">
          {t('notifications.confirmedQuestionsTitle')}
        </Title>
        {questions.map((item, index) => (
          <ConfirmedQuestionCard key={item.question_id ?? index} item={item} />
        ))}
      </Stack>
    </>
  )
}

function NotificationDetailContent({
  detail,
  targetPath,
  onClose,
  onNavigate,
}: Readonly<{
  detail: NotificationDto
  targetPath: string | null
  onClose: () => void
  onNavigate: (path: string) => void
}>) {
  const { t } = useTranslation('portal')
  const confirmedQuestions = detail.metadata?.confirmed_questions ?? []

  return (
    <Stack gap="md">
      <NotificationDetailHeader detail={detail} />

      <Stack gap="xs">
        <Title order={3} size="h5">
          {detail.title || t('notifications.title')}
        </Title>
        {detail.body ? (
          <Text size="sm" className={typography.preLine}>
            {detail.body}
          </Text>
        ) : null}
        <Text size="xs" c="dimmed">
          {detail.read_at
            ? t('notifications.readAt', {
                date: formatDateTime(detail.read_at),
              })
            : t('notifications.unreadLabel')}
        </Text>
      </Stack>

      <ConfirmedQuestionsSection questions={confirmedQuestions} />

      {targetPath ? (
        <Group justify="flex-end" gap="xs">
          <Button
            color="brand"
            onClick={() => {
              onClose()
              onNavigate(targetPath)
            }}
          >
            {t('notifications.goToTarget')}
          </Button>
        </Group>
      ) : null}
    </Stack>
  )
}

export function NotificationDetailModal({
  notificationId,
  isTeacher = false,
  onClose,
  onNavigate,
}: Readonly<NotificationDetailModalProps>) {
  const { t } = useTranslation('portal')
  const query = useNotificationDetailQuery(
    notificationId ?? 0,
    Boolean(notificationId)
  )

  if (!notificationId) return null

  const detail = query.data
  const targetPath = detail
    ? notificationPath(detail.target, { isTeacher })
    : null

  return (
    <PortalDialog
      title={t('notifications.detailTitle')}
      description=""
      onClose={onClose}
    >
      <QueryFeedback
        loading={query.isLoading}
        error={query.error}
        retry={() => void query.refetch()}
      />

      {!query.isLoading && !query.error && detail ? (
        <NotificationDetailContent
          detail={detail}
          targetPath={targetPath}
          onClose={onClose}
          onNavigate={onNavigate}
        />
      ) : null}
    </PortalDialog>
  )
}
