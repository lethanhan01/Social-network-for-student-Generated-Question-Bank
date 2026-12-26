import type { MouseEventHandler } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Group,
  Indicator,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { IconArrowLeft, IconInfoCircle } from '@tabler/icons-react'
import type { WsConnectionStatus } from '@/services/websocket.service'
import type { ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import { normalizeAvatarUrl } from './chat-utils'
import classes from './chat.module.css'

const warningStatusBadge = {
  CONNECTING: { tone: 'warning', key: 'reconnecting', label: 'Đang kết nối lại…' },
  DISCONNECTED: { tone: 'danger', key: 'disconnected', label: 'Mất kết nối' },
} as const

export function ChatConversationHeader({
  conversation,
  status,
  isOnline,
  onBack,
  detailsOpen,
  onToggleDetails,
}: Readonly<{
  conversation?: ConversationDto
  status: WsConnectionStatus
  isOnline?: boolean
  onBack?: () => void
  detailsOpen: boolean
  onToggleDetails: MouseEventHandler<HTMLButtonElement>
}>) {
  const { t } = useTranslation('chat')
  const { t: tp } = useTranslation('portal')
  const badge = status === 'CONNECTED' ? null : (warningStatusBadge[status] ?? warningStatusBadge.DISCONNECTED)
  const controls = detailsOpen ? 'conversation-details' : undefined
  const displayName = conversation?.display_name || t('messengerTitle')
  const avatarSrc = normalizeAvatarUrl(conversation?.display_avatar_url)
  const isDirect = conversation?.type === 'DIRECT'

  let subtitle: string | null = null
  if (conversation?.type === 'GROUP' && conversation.member_count != null) {
    subtitle = t('memberCount', { count: conversation.member_count })
  } else if (isDirect) {
    subtitle = isOnline ? t('presence.online') : t('directChat')
  }

  const avatarNode = (
    <Avatar
      key={avatarSrc ?? conversation?.conversation_id ?? 'header'}
      aria-hidden="true"
      src={avatarSrc}
      alt=""
      name={displayName}
      size="md"
      color="brand"
      className={layout.shrink0}
    />
  )

  return (
    <Box component="header" className={classes.chatHeader}>
      <Group gap="xs" wrap="nowrap" miw={0} flex={1}>
        {onBack ? (
          <ActionIcon
            variant="subtle"
            color="neutral"
            size="lg"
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
          {isDirect ? (
            <Indicator
              disabled={!isOnline}
              inline
              size={10}
              offset={4}
              position="bottom-end"
              color="success"
              withBorder
              className={layout.shrink0}
            >
              {avatarNode}
            </Indicator>
          ) : (
            avatarNode
          )}
          <Stack gap={0} miw={0}>
            <Text size="sm" fw={600} truncate="end">
              {displayName}
            </Text>
            {subtitle ? (
              <Text size="xs" c={isDirect && isOnline ? 'success' : 'dimmed'} truncate="end">
                {subtitle}
              </Text>
            ) : null}
          </Stack>
        </UnstyledButton>
      </Group>
      <Group gap="xs" wrap="nowrap" className={layout.shrink0}>
        {badge ? (
          <Badge color={badge.tone} variant="light" size="xs" className={classes.chatHeaderBadge}>
            {t(badge.key, badge.label)}
          </Badge>
        ) : null}
        <Tooltip label={tp('messages.details')} withArrow>
          <ActionIcon
            variant={detailsOpen ? 'light' : 'subtle'}
            color={detailsOpen ? 'brand' : 'neutral'}
            size="lg"
            aria-label={tp('messages.details')}
            aria-expanded={detailsOpen}
            aria-controls={controls}
            onClick={onToggleDetails}
          >
            <IconInfoCircle size={19} />
          </ActionIcon>
        </Tooltip>
      </Group>
    </Box>
  )
}
