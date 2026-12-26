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

function getConnectionBadge(status: WsConnectionStatus) {
  if (status === 'CONNECTED') return null
  return warningStatusBadge[status] ?? warningStatusBadge.DISCONNECTED
}

function ChatHeaderAvatar({
  avatarKey,
  avatarSrc,
  displayName,
  isDirect,
  isOnline,
}: Readonly<{
  avatarKey: string | number
  avatarSrc?: string
  displayName: string
  isDirect: boolean
  isOnline?: boolean
}>) {
  const avatarNode = (
    <Avatar
      key={avatarKey}
      aria-hidden="true"
      src={avatarSrc}
      alt=""
      name={displayName}
      size="md"
      color="brand"
      className={layout.shrink0}
    />
  )

  if (!isDirect) {
    return avatarNode
  }

  return (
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
  )
}

function ChatHeaderSubtitle({
  conversation,
  isOnline,
}: Readonly<{
  conversation?: ConversationDto
  isOnline?: boolean
}>) {
  const { t } = useTranslation('chat')
  const isDirect = conversation?.type === 'DIRECT'

  let subtitle: string | null = null
  if (conversation?.type === 'GROUP' && conversation.member_count != null) {
    subtitle = t('memberCount', { count: conversation.member_count })
  } else if (isDirect) {
    subtitle = isOnline ? t('presence.online') : t('directChat')
  }

  if (!subtitle) return null

  const color = isDirect && isOnline ? 'success' : 'dimmed'

  return (
    <Text size="xs" c={color} truncate="end">
      {subtitle}
    </Text>
  )
}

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
  const badge = getConnectionBadge(status)
  const controls = detailsOpen ? 'conversation-details' : undefined
  const displayName = conversation?.display_name || t('messengerTitle')
  const avatarSrc = normalizeAvatarUrl(conversation?.display_avatar_url)
  const avatarKey = avatarSrc ?? conversation?.conversation_id ?? 'header'
  const isDirect = conversation?.type === 'DIRECT'
  const detailsVariant = detailsOpen ? 'light' : 'subtle'
  const detailsColor = detailsOpen ? 'brand' : 'neutral'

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
          <ChatHeaderAvatar
            avatarKey={avatarKey}
            avatarSrc={avatarSrc}
            displayName={displayName}
            isDirect={isDirect}
            isOnline={isOnline}
          />
          <Stack gap={0} miw={0}>
            <Text size="sm" fw={600} truncate="end">
              {displayName}
            </Text>
            <ChatHeaderSubtitle conversation={conversation} isOnline={isOnline} />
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
            variant={detailsVariant}
            color={detailsColor}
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
