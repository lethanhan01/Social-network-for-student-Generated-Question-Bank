import type { MouseEventHandler } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionIcon, Avatar, Badge, Box, Group, Text, UnstyledButton } from '@mantine/core'
import { IconArrowLeft, IconInfoCircle } from '@tabler/icons-react'
import type { WsConnectionStatus } from '@/services/websocket.service'
import type { ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import classes from './chat.module.css'

const statusBadge = {
  CONNECTED: { tone: 'success', key: 'connected', label: 'Đã kết nối' },
  CONNECTING: { tone: 'warning', key: 'reconnecting', label: 'Đang kết nối lại…' },
  DISCONNECTED: { tone: 'danger', key: 'disconnected', label: 'Mất kết nối' },
} as const

export function ChatConversationHeader({
  conversation,
  status,
  onBack,
  detailsOpen,
  onToggleDetails,
}: Readonly<{
  conversation?: ConversationDto
  status: WsConnectionStatus
  onBack?: () => void
  detailsOpen: boolean
  onToggleDetails: MouseEventHandler<HTMLButtonElement>
}>) {
  const { t } = useTranslation('chat')
  const { t: tp } = useTranslation('portal')
  const badge = statusBadge[status] ?? statusBadge.DISCONNECTED
  const controls = detailsOpen ? 'conversation-details' : undefined

  return (
    <Box component="header" className={classes.chatHeader}>
      <Group gap="xs" wrap="nowrap" miw={0}>
        {onBack ? (
          <ActionIcon
            variant="subtle"
            color="neutral"
            size="lg"
            radius="xl"
            onClick={onBack}
            aria-label={t('conversationList')}
            className={classes.chatHeaderBack}
          >
            <IconArrowLeft size={19} />
          </ActionIcon>
        ) : null}
        <UnstyledButton
          className={classes.chatHeaderTrigger}
          aria-expanded={detailsOpen}
          aria-controls={controls}
          onClick={onToggleDetails}
        >
          <Avatar
            aria-hidden="true"
            src={conversation?.display_avatar_url ?? undefined}
            name={conversation?.display_name ?? undefined}
            size="sm"
            color="brand"
            className={layout.shrink0}
          />
          <Text size="sm" fw={600} truncate="end">
            {conversation?.display_name || t('messengerTitle')}
          </Text>
        </UnstyledButton>
      </Group>
      <Group gap="xs" wrap="nowrap" className={layout.shrink0}>
        <Badge color={badge.tone} variant="light" size="xs" className={classes.chatHeaderBadge}>
          {t(badge.key, badge.label)}
        </Badge>
        <ActionIcon
          variant="subtle"
          color="neutral"
          size="lg"
          radius="xl"
          aria-label={tp('messages.details')}
          aria-expanded={detailsOpen}
          aria-controls={controls}
          onClick={onToggleDetails}
        >
          <IconInfoCircle size={19} />
        </ActionIcon>
      </Group>
    </Box>
  )
}
