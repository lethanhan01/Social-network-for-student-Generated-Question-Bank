import type { AriaRole, ReactNode } from 'react'
import { Alert, Box, Notification, Paper, Stack } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { SemanticColor } from '@/theme'

export type NotificationTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent'

function defaultRole(tone: NotificationTone): AriaRole {
  return tone === 'danger' || tone === 'warning' ? 'alert' : 'status'
}

function mapToneToSemanticColor(tone: NotificationTone): SemanticColor {
  switch (tone) {
    case 'success':
      return 'success'
    case 'danger':
      return 'danger'
    case 'warning':
      return 'warning'
    case 'neutral':
      return 'neutral'
    default:
      return 'brand'
  }
}

export function NotificationToast({
  tone,
  message,
  icon,
  action,
  onClose,
  role,
}: Readonly<{
  tone: NotificationTone
  message: ReactNode
  icon?: ReactNode
  action?: ReactNode
  onClose?: () => void
  role?: AriaRole
}>) {
  const { t } = useTranslation('common')
  return (
    <Notification
      color={mapToneToSemanticColor(tone)}
      icon={icon}
      withBorder
      withCloseButton={Boolean(onClose)}
      onClose={onClose}
      closeButtonProps={{ 'aria-label': t('actions.close', 'Close notification') }}
      role={role ?? defaultRole(tone)}
      data-tone={tone}
    >
      <Stack gap="xs">
        <Box>{message}</Box>
        {action && <Box>{action}</Box>}
      </Stack>
    </Notification>
  )
}

export function NotificationAlert({
  tone,
  message,
  title,
  action,
  role,
}: Readonly<{
  tone: NotificationTone
  message: ReactNode
  title?: ReactNode
  action?: ReactNode
  role?: AriaRole
}>) {
  return (
    <Alert
      color={mapToneToSemanticColor(tone)}
      title={title}
      role={role ?? defaultRole(tone)}
      data-tone={tone}
      variant="light"
    >
      <Stack gap="xs">
        <Box>{message}</Box>
        {action && <Box>{action}</Box>}
      </Stack>
    </Alert>
  )
}

export function NotificationPanel({
  children,
  titleId,
  className,
}: Readonly<{
  children: ReactNode
  titleId?: string
  className?: string
}>) {
  return (
    <Paper
      component="section"
      withBorder
      shadow="md"
      radius="md"
      p="sm"
      aria-labelledby={titleId}
      className={className}
    >
      {children}
    </Paper>
  )
}
