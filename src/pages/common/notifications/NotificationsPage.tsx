import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Container,
  Divider,
  Group,
  Indicator,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconBell, IconChecks, IconEye, IconSettings } from '@tabler/icons-react'
import { QueryFeedback } from '@/components/portal/QueryFeedback'
import { isTeacherRole, resolveUserRoles } from '@/config/navigation.config'
import {
  useNotificationsQuery,
  usePortalMutation,
} from '@/queries/usePortalQuery'
import { notificationService } from '@/services/notification.service'
import { useAuthStore } from '@/stores/authStore'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { formatDateTime } from '@/utils/date'
import { notificationPath } from '@/utils/notification-target'
import type { NotificationDto } from '@/types'
import { queryKeys } from '@/lib/query-keys'
import { NotificationDetailModal } from './NotificationDetailModal'
import interactions from '@/styles/interactions.module.css'
import typography from '@/styles/typography.module.css'

export default function NotificationsPage() {
  const { t } = useTranslation('portal')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isTeacher = isTeacherRole(resolveUserRoles(user?.roles, user?.role))
  const [detailId, setDetailId] = useState<number | null>(null)
  const unreadOnly = params.get('filter') === 'unread'
  const query = useNotificationsQuery()
  const notificationInvalidateKeys = useMemo(
    () => [queryKeys.notifications.listPrefix(), queryKeys.notifications.unread()],
    []
  )
  const read = usePortalMutation(
    (id: number) => notificationService.markAsRead(id),
    'notifications',
    notificationInvalidateKeys
  )
  const readAll = usePortalMutation(
    () => notificationService.markAllAsRead(),
    'notifications',
    notificationInvalidateKeys
  )

  const items = useMemo(
    () => [
      ...new Map(
        query.data?.pages
          .flatMap((p) => p.items ?? [])
          .map((item) => [item.notification_id, item])
      ).values(),
    ],
    [query.data?.pages]
  )
  const visible = useMemo(
    () => (unreadOnly ? items.filter((item) => !item.read_at) : items),
    [items, unreadOnly]
  )

  async function handleOpen(item: NotificationDto) {
    try {
      if (!item.read_at && item.notification_id) {
        await read.mutateAsync(item.notification_id)
      }
      const path = notificationPath(item.target, { isTeacher })
      if (path) {
        navigate(path)
      } else if (item.notification_id) {
        setDetailId(item.notification_id)
      }
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  async function handleReadAll() {
    try {
      await readAll.mutateAsync(undefined)
      toast.success(t('notifications.readSuccess'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  return (
    <Container size="md" py="sm">
      <Stack gap="lg">
        <Stack component="header" gap={4}>
          <Text size="xs" fw={600} c="brand" tt="uppercase">
            {t('eyebrow')}
          </Text>
          <Title order={1} size="h2">
            {t('notifications.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('notifications.description')}
          </Text>
        </Stack>

        <Group justify="space-between" wrap="wrap" gap="sm">
          <SegmentedControl
            size="sm"
            value={unreadOnly ? 'unread' : 'all'}
            data={(['all', 'unread'] as const).map((value) => ({
              value,
              label: t(`notifications.${value}`),
            }))}
            onChange={(value) => setParams({ filter: value }, { replace: true })}
          />

          <Group component="nav" gap="xs">
            <Button
              variant="light"
              color="brand"
              size="sm"
              leftSection={<IconChecks size={16} />}
              loading={readAll.isPending}
              disabled={!items.some((item) => !item.read_at)}
              onClick={() => void handleReadAll()}
            >
              {t('notifications.readAll')}
            </Button>

            <ActionIcon
              component={Link}
              to="/settings?tab=notifications"
              variant="default"
              size="lg"
              aria-label={t('notifications.settings')}
            >
              <IconSettings size={18} />
            </ActionIcon>
          </Group>
        </Group>

        <Paper component="section" withBorder>
          <QueryFeedback
            loading={query.isLoading}
            error={query.error}
            retry={() => void query.refetch()}
          />

          {!query.isLoading && !query.error && visible.length === 0 ? (
            <Stack align="center" gap="xs" p="xl">
              <ThemeIcon size="xl" variant="light" color="neutral">
                <IconBell size={24} />
              </ThemeIcon>
              <Title order={2} size="h4" ta="center">
                {t('notifications.empty')}
              </Title>
              <Text size="sm" c="dimmed" ta="center">
                {t('notifications.emptyDescription')}
              </Text>
            </Stack>
          ) : null}

          <Stack gap={0}>
            {visible.map((item, index) => {
              const unread = !item.read_at
              return (
                <Stack key={item.notification_id} gap={0}>
                  {index > 0 ? <Divider /> : null}
                  <Group wrap="nowrap" align="flex-start" gap="xs" pr="sm">
                    <UnstyledButton
                      flex={1}
                      p="md"
                      disabled={read.isPending}
                      mod={{ unread }}
                      className={interactions.hoverRow}
                      onClick={() => void handleOpen(item)}
                    >
                      <Group wrap="nowrap" align="flex-start" gap="md">
                        <Indicator disabled={!unread} color="brand" size={8}>
                          <Avatar
                            src={
                              item.actor?.avatar_url ||
                              item.icon_url ||
                              undefined
                            }
                            alt={item.actor?.full_name || item.title || ''}
                            color="brand"
                          />
                        </Indicator>

                        <Stack gap={2} flex={1} miw={0}>
                          <Text size="sm" fw={700}>
                            {item.title || t('notifications.title')}
                          </Text>
                          <Text
                            size="sm"
                            c="dimmed"
                            className={typography.preLine}
                          >
                            {item.body}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {formatDateTime(item.created_at)}
                          </Text>
                        </Stack>

                        {unread ? (
                          <Badge size="xs" variant="light" color="brand">
                            {t('notifications.new')}
                          </Badge>
                        ) : null}
                      </Group>
                    </UnstyledButton>

                    <ActionIcon
                      variant="subtle"
                      color="neutral"
                      size="md"
                      mt="md"
                      aria-label={t('notifications.viewDetail')}
                      onClick={() => {
                        if (item.notification_id) {
                          setDetailId(item.notification_id)
                        }
                      }}
                    >
                      <IconEye size={16} aria-hidden="true" />
                    </ActionIcon>
                  </Group>
                </Stack>
              )
            })}
          </Stack>
        </Paper>

        {query.hasNextPage ? (
          <Button
            variant="default"
            fullWidth
            loading={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {t('more')}
          </Button>
        ) : null}
      </Stack>

      <NotificationDetailModal
        notificationId={detailId}
        isTeacher={isTeacher}
        onClose={() => setDetailId(null)}
        onNavigate={(path) => navigate(path)}
      />
    </Container>
  )
}
