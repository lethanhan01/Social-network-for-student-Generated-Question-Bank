import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Box,
  Button,
  CloseButton,
  Divider,
  Group,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconSettings, IconUsers } from '@tabler/icons-react'
import { useGroupMembersQuery } from '@/hooks/queries/usePortalQuery'
import { normalizeAvatarUrl } from '@/components/chat/chat-utils'
import type { ConversationDto } from '@/types'
import { GroupSettingsModal } from './GroupSettingsModal'
import { QueryFeedback } from './QueryFeedback'
import layout from '@/styles/layout.module.css'
import surfaces from '@/styles/surfaces.module.css'

export function ChatPortalActions({
  conversationId,
  conversation,
  onClose,
}: Readonly<{
  conversationId: number
  conversation?: ConversationDto
  onClose: () => void
}>) {
  const { t } = useTranslation('portal')
  const navigate = useNavigate()
  const isGroup = conversation?.type === 'GROUP'
  const [isGroupOpen, setIsGroupOpen] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const members = useGroupMembersQuery(isGroup ? conversationId : 0)
  const count = members.data?.length ?? conversation?.member_count
  const name = conversation?.display_name || t('messages.untitled')
  const convAvatarSrc = normalizeAvatarUrl(conversation?.display_avatar_url)

  return (
    <Box className={layout.panelColumn}>
      <Group
        component="header"
        justify="space-between"
        px="md"
        py="sm"
        className={`${layout.shrink0} ${surfaces.borderedBottom}`}
      >
        <Title order={2} size="h5">
          {t('messages.details')}
        </Title>
        <CloseButton
          onClick={onClose}
          aria-label={t('messages.closeDetails')}
        />
      </Group>

      <ScrollArea flex={1} type="auto">
        <Stack component="section" align="center" gap="xs" p="md">
          <Avatar
            key={convAvatarSrc ?? conversationId}
            src={convAvatarSrc}
            alt=""
            name={name}
            size="lg"
            radius="xl"
            color="brand"
          />
          <Title order={3} size="h5" ta="center">
            {name}
          </Title>
          {conversation?.type ? (
            <Text size="sm" c="dimmed">
              {t(`messages.types.${conversation.type}`)}
            </Text>
          ) : null}
        </Stack>

        {isGroup ? (
          <Stack component="section" gap="xs" p="sm">
            <Divider />
            <Button
              variant="subtle"
              color="neutral"
              fullWidth
              justify="flex-start"
              leftSection={<IconUsers size={18} />}
              aria-expanded={showMembers}
              aria-controls={showMembers ? 'conversation-members' : undefined}
              onClick={() => setShowMembers((value) => !value)}
            >
              {count == null
                ? t('messages.memberList')
                : t('group.members', { count })}
            </Button>

            {showMembers ? (
              <Stack component="section" id="conversation-members" gap="xs" px="xs">
                <QueryFeedback
                  loading={members.isLoading}
                  error={members.error}
                  retry={() => void members.refetch()}
                />
                {members.data?.map((member) => {
                  const memberAvatarSrc = normalizeAvatarUrl(member.avatar_url)
                  const memberName = member.full_name ?? ''
                  return (
                    <Group key={member.user_id} gap="sm" wrap="nowrap" py={4}>
                      <Avatar
                        key={memberAvatarSrc ?? member.user_id}
                        src={memberAvatarSrc}
                        alt=""
                        name={memberName}
                        size="sm"
                        radius="xl"
                        color="brand"
                      />
                      <Text size="sm" truncate="end">
                        {memberName}
                      </Text>
                    </Group>
                  )
                })}
              </Stack>
            ) : null}

            <Button
              variant="subtle"
              color="neutral"
              fullWidth
              justify="flex-start"
              leftSection={<IconSettings size={18} />}
              onClick={() => setIsGroupOpen(true)}
            >
              {t('group.title')}
            </Button>
          </Stack>
        ) : null}
      </ScrollArea>

      {isGroupOpen && conversation ? (
        <GroupSettingsModal
          conversation={conversation}
          onClose={() => setIsGroupOpen(false)}
          onLeft={() => navigate('/messages')}
        />
      ) : null}
    </Box>
  )
}
