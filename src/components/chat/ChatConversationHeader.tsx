import type { MouseEventHandler } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionIcon, Avatar, Badge, Box, Group, Stack, Text, Tooltip, UnstyledButton } from '@mantine/core'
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
  const badge = status === 'CONNECTED' ? null : (warningStatusBadge[status] ?? warningStatusBadge.DISCONNECTED)
  const controls = detailsOpen ? 'conversation-details' : undefined
  const displayName = conversation?.display_name || t('messengerTitle')
  const avatarSrc = normalizeAvatarUrl(conversation?.display_avatar_url)

  const subtitle =
    conversation?.type === 'GROUP' && conversation.member_count != null
      ? t('memberCount', { count: conversation.member_count })
      : conversation?.type === 'DIRECT'
        ? t('directChat')
        : null

  return (
    <Box component="header" className={classes.chatHeader}>
      <Group gap="xs" wrap="nowrap" miw={0} flex={1}>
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
            key={avatarSrc ?? conversation?.conversation_id ?? 'header'}
            aria-hidden="true"
            src={avatarSrc}
            alt=""
            name={displayName}
            size="md"
            color="brand"
            className={layout.shrink0}
          />
          <Stack gap={0} miw={0}>
            <Text size="sm" fw={600} truncate="end">
              {displayName}
            </Text>
            {subtitle ? (
              <Text size="xs" c="dimmed" truncate="end">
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
            radius="xl"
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
