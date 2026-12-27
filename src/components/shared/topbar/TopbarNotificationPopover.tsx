import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ActionIcon,
  Avatar,
  Box,
  Button,
  Divider,
  Group,
  Indicator,
  Popover,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { IconBell, IconChecks } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  TOPBAR_NOTIFICATION_LIMIT,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useTopbarNotificationsQuery,
} from '@/queries/usePortalQuery'
import { useAuthStore } from '@/stores/authStore'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { formatDateTime, formatRelativeTime } from '@/utils/date'
import { notificationPath } from '@/utils/notification-target'
import type { NotificationDto } from '@/types'
import interactions from '@/styles/interactions.module.css'
import topbarClasses from './topbar.module.css'

const SKELETON_ROWS = [0, 1, 2] as const

export function TopbarNotificationPopover() {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [opened, setOpened] = useState(false)

  const query = useTopbarNotificationsQuery(isAuthenticated)
  const markRead = useMarkNotificationReadMutation()
  const markAllRead = useMarkAllNotificationsReadMutation()

  const items = useMemo(
    () =>
      [
        ...new Map(
          (query.data?.items ?? []).map((item, idx) => [
            item.notification_id ?? `fallback-${idx}`,
            item,
          ])
        ).values(),
      ].slice(0, TOPBAR_NOTIFICATION_LIMIT),
    [query.data?.items]
  )

  const unreadCount = useMemo(
    () =>
      typeof query.data?.unread_count === 'number'
        ? Math.max(0, query.data.unread_count)
        : items.filter((item) => !item.read_at).length,
    [items, query.data?.unread_count]
  )

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount)
  const isNotificationsActive = pathname.startsWith('/notifications')
  const ariaLabel =
    unreadCount > 0
      ? `${t('notification.ariaLabel')} (${t('notification.unread', { count: unreadCount })})`
      : t('notification.ariaLabel')

  function handleOpenedChange(nextOpened: boolean) {
    setOpened(nextOpened)
    if (nextOpened && (query.isStale || query.isError)) {
      void query.refetch()
    }
  }

  function handleOpenItem(item: NotificationDto) {
    setOpened(false)
    if (!item.read_at && item.notification_id != null) {
      markRead.mutate(item.notification_id, {
        onError: (cause) => toast.error(getApiError(cause, t('notification.loadError'))),
      })
    }
    navigate(notificationPath(item.target) ?? '/notifications')
  }

  function handleMarkAllRead() {
    markAllRead.mutate(undefined, {
      onError: (cause) => toast.error(getApiError(cause, t('notification.loadError'))),
    })
  }

  return (
    <Popover
      opened={opened}
      onChange={handleOpenedChange}
      position="bottom-end"
      shadow="md"
      width={360}
      withinPortal
    >
      <Indicator inline disabled={unreadCount === 0} label={badgeLabel} size={18} color="danger">
        <Popover.Target>
          <ActionIcon
            variant={isNotificationsActive ? 'light' : 'subtle'}
            color={isNotificationsActive ? 'brand' : 'neutral'}
            size={36}
            aria-label={ariaLabel}
            onClick={() => handleOpenedChange(!opened)}
          >
            <IconBell size={18} stroke={1.75} aria-hidden="true" />
          </ActionIcon>
        </Popover.Target>
      </Indicator>

      <Popover.Dropdown p={0} className={topbarClasses.notificationDropdown}>
        <Group justify="space-between" px="sm" py="xs" wrap="nowrap" gap="xs">
          <Text size="sm" fw={600}>
            {t('notification.title')}
          </Text>
          <Button
            variant="subtle"
            color="brand"
            size="compact-xs"
            leftSection={<IconChecks size={14} aria-hidden="true" />}
            loading={markAllRead.isPending}
            disabled={unreadCount === 0 || markAllRead.isPending}
            onClick={handleMarkAllRead}
          >
            {t('notification.markAllRead')}
          </Button>
        </Group>

        <Divider />

        <ScrollArea.Autosize mah={360} type="auto">
          {query.isLoading ? (
            <Stack gap={0}>
              {SKELETON_ROWS.map((row) => (
                <Group key={row} px="sm" py="xs" wrap="nowrap" gap="sm">
                  <Skeleton height={32} circle />
                  <Stack gap={6} flex={1}>
                    <Skeleton height={10} width="70%" />
                    <Skeleton height={10} width="90%" />
                  </Stack>
                </Group>
              ))}
            </Stack>
          ) : null}

          {!query.isLoading && query.isError && items.length === 0 ? (
            <Stack align="center" gap="xs" p="md">
              <Text size="sm" c="danger" ta="center">
                {t('notification.loadError')}
              </Text>
              <Button size="xs" variant="light" color="brand" onClick={() => void query.refetch()}>
                {t('button.retry')}
              </Button>
            </Stack>
          ) : null}

          {!query.isLoading && !query.isError && items.length === 0 ? (
            <Stack align="center" gap="xs" p="lg">
              <IconBell size={24} stroke={1.5} aria-hidden="true" />
              <Text size="sm" c="dimmed" ta="center">
                {t('notification.empty')}
              </Text>
            </Stack>
          ) : null}

          {items.length > 0 ? (
            <Stack gap={0}>
              {items.map((item, index) => {
                const unread = !item.read_at
                return (
                  <Stack key={item.notification_id ?? index} gap={0}>
                    {index > 0 ? <Divider /> : null}
                    <UnstyledButton
                      w="100%"
                      px="sm"
                      py="xs"
                      mod={{ unread }}
                      className={interactions.hoverRow}
                      onClick={() => handleOpenItem(item)}
                    >
                      <Group wrap="nowrap" align="flex-start" gap="sm">
                        <Indicator disabled={!unread} color="brand" size={8}>
                          <Avatar
                            src={item.actor?.avatar_url || item.icon_url || undefined}
                            alt={item.actor?.full_name || item.title || ''}
                            size="sm"
                            color="brand"
                          />
                        </Indicator>
                        <Stack gap={2} flex={1} miw={0}>
                          <Text size="sm" fw={unread ? 600 : 500} lineClamp={1}>
                            {item.title || t('notification.title')}
                          </Text>
                          {item.body ? (
                            <Text size="xs" c="dimmed" lineClamp={2}>
                              {item.body}
                            </Text>
                          ) : null}
                          <Tooltip label={formatDateTime(item.created_at)} withArrow openDelay={300}>
                            <Text span size="xs" c="dimmed">
                              {formatRelativeTime(item.created_at)}
                            </Text>
                          </Tooltip>
                        </Stack>
                      </Group>
                    </UnstyledButton>
                  </Stack>
                )
              })}
            </Stack>
          ) : null}
        </ScrollArea.Autosize>

        <Divider />

        <Box p="xs">
          <Button
            component={Link}
            to="/notifications"
            variant="subtle"
            color="brand"
            size="xs"
            fullWidth
            onClick={() => setOpened(false)}
          >
            {t('button.viewAll')}
          </Button>
        </Box>
      </Popover.Dropdown>
    </Popover>
  )
}
