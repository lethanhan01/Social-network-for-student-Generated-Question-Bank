import type { MouseEvent, ReactNode } from 'react'
import { Button, Group, Text } from '@mantine/core'
import { notifications, type NotificationData } from '@mantine/notifications'
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCheck,
  IconInfoCircle,
} from '@tabler/icons-react'
import type { SemanticColor } from '@/theme'

type ToastTone = 'success' | 'danger' | 'warning' | 'info'

export interface ToastAction {
  label: string
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
}

export interface ToastOptions {
  id?: string | number
  description?: ReactNode
  duration?: number
  icon?: ReactNode
  action?: ToastAction
  onDismiss?: (id: string | number) => void
  onAutoClose?: (id: string | number) => void
  className?: string
}

const TONE_COLOR: Record<ToastTone, SemanticColor> = {
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  info: 'brand',
}

function getToneIcon(tone: ToastTone): ReactNode {
  switch (tone) {
    case 'success':
      return <IconCheck size={16} />
    case 'danger':
      return <IconAlertCircle size={16} />
    case 'warning':
      return <IconAlertTriangle size={16} />
    case 'info':
      return <IconInfoCircle size={16} />
  }
}

const DEDUPE_WINDOW_MS = 1500
const recentToasts = new Map<string, number>()

function getDedupeKey(message: ReactNode, tone: ToastTone, options?: ToastOptions): string {
  if (options?.id !== undefined) {
    return String(options.id)
  }
  if (typeof message === 'string' || typeof message === 'number') {
    return `${tone}:${message}`
  }
  return `${tone}:${String(message)}`
}

function shouldDedupe(key: string): boolean {
  const now = Date.now()
  const lastTime = recentToasts.get(key)
  if (lastTime && now - lastTime < DEDUPE_WINDOW_MS) {
    return true
  }
  recentToasts.set(key, now)
  if (recentToasts.size > 50) {
    for (const [k, time] of recentToasts.entries()) {
      if (now - time > DEDUPE_WINDOW_MS * 2) {
        recentToasts.delete(k)
      }
    }
  }
  return false
}

function showMantineToast(
  message: ReactNode,
  tone: ToastTone,
  options?: ToastOptions
): string {
  const dedupeKey = getDedupeKey(message, tone, options)
  if (options?.id === undefined && shouldDedupe(dedupeKey)) {
    return dedupeKey
  }

  const notificationId =
    options?.id !== undefined ? String(options.id) : `${dedupeKey}:${Date.now()}`

  const body = options?.description ?? message
  const title = options?.description !== undefined ? message : undefined

  const content: ReactNode = options?.action ? (
    <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
      <Text size="sm">{body}</Text>
      <Button
        variant="subtle"
        color="brand"
        size="compact-xs"
        onClick={(e) => {
          options.action?.onClick(e)
          notifications.hide(notificationId)
        }}
      >
        {options.action.label}
      </Button>
    </Group>
  ) : (
    body
  )

  const payload: NotificationData = {
    id: notificationId,
    title,
    message: content,
    color: TONE_COLOR[tone],
    icon: options?.icon ?? getToneIcon(tone),
    autoClose: options?.duration ?? 4000,
    withCloseButton: true,
    onClose: () => {
      options?.onDismiss?.(notificationId)
      options?.onAutoClose?.(notificationId)
    },
  }

  return notifications.show(payload)
}

function loadingToast(message: ReactNode, options?: ToastOptions): string {
  const notificationId =
    options?.id !== undefined ? String(options.id) : `loading:${Date.now()}`
  return notifications.show({
    id: notificationId,
    message,
    color: 'brand',
    loading: true,
    autoClose: false,
    withCloseButton: false,
  })
}

function dismissToast(id?: string | number): void {
  if (id === undefined) {
    notifications.clean()
    return
  }
  notifications.hide(String(id))
}

function promiseToast<T>(
  promise: Promise<T>,
  messages: {
    loading: ReactNode
    success: ReactNode | ((data: T) => ReactNode)
    error: ReactNode | ((err: unknown) => ReactNode)
  }
): Promise<T> {
  const id = loadingToast(messages.loading)
  return promise
    .then((data) => {
      const msg =
        typeof messages.success === 'function' ? messages.success(data) : messages.success
      notifications.update({
        id,
        message: msg,
        color: 'success',
        icon: getToneIcon('success'),
        loading: false,
        autoClose: 4000,
        withCloseButton: true,
      })
      return data
    })
    .catch((err) => {
      const msg =
        typeof messages.error === 'function' ? messages.error(err) : messages.error
      notifications.update({
        id,
        message: msg,
        color: 'danger',
        icon: getToneIcon('danger'),
        loading: false,
        autoClose: 4000,
        withCloseButton: true,
      })
      throw err
    })
}

const toastFn = (message: string | ReactNode, options?: ToastOptions) =>
  showMantineToast(message, 'info', options)

export const toast = Object.assign(toastFn, {
  success: (message: string | ReactNode, options?: ToastOptions) =>
    showMantineToast(message, 'success', options),
  error: (message: string | ReactNode, options?: ToastOptions) =>
    showMantineToast(message, 'danger', options),
  danger: (message: string | ReactNode, options?: ToastOptions) =>
    showMantineToast(message, 'danger', options),
  warning: (message: string | ReactNode, options?: ToastOptions) =>
    showMantineToast(message, 'warning', options),
  info: (message: string | ReactNode, options?: ToastOptions) =>
    showMantineToast(message, 'info', options),
  loading: loadingToast,
  dismiss: dismissToast,
  promise: promiseToast,
})
