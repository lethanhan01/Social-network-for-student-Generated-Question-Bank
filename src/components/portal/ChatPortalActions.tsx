import { useDeferredValue, useMemo, useRef, useState, type RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Accordion,
  Avatar,
  Box,
  Button,
  CloseButton,
  Divider,
  Group,
  Image,
  Modal,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import {
  IconPhoto,
  IconSearch,
  IconSettings,
  IconUserCheck,
  IconUserCircle,
  IconUserOff,
  IconUsers,
} from '@tabler/icons-react'
import { useGroupMembersQuery } from '@/queries/usePortalQuery'
import { resolveCurrentUserId } from '@/queries/useChatQuery'
import {
  useBlockUserMutation,
  useRelationshipStatsQuery,
  useUnblockUserMutation,
} from '@/queries/useRelationshipsQuery'
import { useAuthStore } from '@/stores/authStore'
import { createVietnameseMatcher } from '@/utils/vietnamese-search'
import { formatChatShortTime, normalizeAvatarUrl } from '@/components/chat/chat-utils'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { ConversationDto, MessageDto } from '@/types'
import { GroupSettingsModal } from './GroupSettingsModal'
import { QueryFeedback } from './QueryFeedback'
import layout from '@/styles/layout.module.css'
import surfaces from '@/styles/surfaces.module.css'
import classes from './portal.module.css'

export interface ChatPortalActionsProps {
  conversationId: number
  conversation?: ConversationDto
  onClose: () => void
  messages?: MessageDto[]
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  onLoadMore?: () => void
  onJumpToMessage?: (messageId: number) => void
  onPreviewImages?: (urls: string[], index: number) => void
}

function LoadOlderMessagesButton({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: Readonly<{
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore?: () => void
}>) {
  const { t } = useTranslation('portal')
  if (!hasNextPage || !onLoadMore) return null
  return (
    <Button
      variant="subtle"
      color="brand"
      size="xs"
      fullWidth
      loading={isFetchingNextPage}
      onClick={onLoadMore}
    >
      {t('messages.loadOlderToFindMore')}
    </Button>
  )
}

function ChatSearchSection({
  messages,
  searchQuery,
  onSearchChange,
  searchInputRef,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onJumpToMessage,
}: Readonly<{
  messages: MessageDto[]
  searchQuery: string
  onSearchChange: (value: string) => void
  searchInputRef: RefObject<HTMLInputElement | null>
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore?: () => void
  onJumpToMessage?: (messageId: number) => void
}>) {
  const { t } = useTranslation('portal')
  const deferredSearch = useDeferredValue(searchQuery)
  const trimmedSearch = deferredSearch.trim()

  // shortcut: searches loaded infinite-query pages; switch to server endpoint when backend adds conversation message search
  const results = useMemo(() => {
    if (!trimmedSearch) return []
    const matches = createVietnameseMatcher(trimmedSearch)
    const hits: MessageDto[] = []
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i]
      if (msg.revoked || !msg.message_id || !msg.content) continue
      if (matches(msg.content)) hits.push(msg)
    }
    return hits
  }, [messages, trimmedSearch])

  return (
    <Stack gap="xs">
      <TextInput
        ref={searchInputRef}
        type="search"
        size="xs"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.currentTarget.value)}
        placeholder={t('messages.searchPlaceholder')}
        aria-label={t('messages.searchInConversation')}
        leftSection={<IconSearch size={14} aria-hidden="true" />}
        rightSection={
          searchQuery ? (
            <CloseButton
              size="xs"
              onClick={() => onSearchChange('')}
              aria-label={t('messages.searchClear')}
            />
          ) : null
        }
      />

      {trimmedSearch ? (
        <>
          <Text size="xs" c="dimmed">
            {results.length > 0
              ? t('messages.searchCount', { count: results.length })
              : t('messages.searchEmpty')}
          </Text>
          {results.length > 0 ? (
            <Stack gap={2} className={classes.portalSearchList}>
              {results.map((msg) => {
                const msgId = msg.message_id
                if (msgId == null) return null
                const shortTime = formatChatShortTime(msg.created_at)
                return (
                  <UnstyledButton
                    key={msgId}
                    className={classes.portalSearchResult}
                    onClick={() => onJumpToMessage?.(msgId)}
                  >
                    <Group justify="space-between" gap="xs" wrap="nowrap">
                      <Text size="xs" fw={600} truncate="end">
                        {msg.sender_name || t('messages.untitled')}
                      </Text>
                      {shortTime ? (
                        <Text size="xs" c="dimmed" className={layout.shrink0}>
                          {shortTime}
                        </Text>
                      ) : null}
                    </Group>
                    <Text size="xs" c="dimmed" lineClamp={2}>
                      {msg.content}
                    </Text>
                  </UnstyledButton>
                )
              })}
            </Stack>
          ) : null}
        </>
      ) : (
        <Text size="xs" c="dimmed">
          {t('messages.searchHint')}
        </Text>
      )}

      <LoadOlderMessagesButton
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={onLoadMore}
      />
    </Stack>
  )
}

function ChatMediaSection({
  mediaUrls,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onPreviewImages,
}: Readonly<{
  mediaUrls: string[]
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore?: () => void
  onPreviewImages?: (urls: string[], index: number) => void
}>) {
  const { t } = useTranslation('portal')
  return (
    <Stack gap="xs">
      {mediaUrls.length === 0 ? (
        <Text size="xs" c="dimmed">
          {t('messages.mediaEmpty')}
        </Text>
      ) : (
        <SimpleGrid cols={3} spacing="xs">
          {mediaUrls.map((url, index) => (
            <UnstyledButton
              key={`${url}-${index}`}
              className={classes.portalMediaCell}
              aria-label={t('messages.openMediaAt', {
                current: index + 1,
                total: mediaUrls.length,
              })}
              onClick={() => onPreviewImages?.(mediaUrls, index)}
            >
              <Image
                src={url}
                alt=""
                loading="lazy"
                decoding="async"
                className={classes.portalMediaThumb}
              />
            </UnstyledButton>
          ))}
        </SimpleGrid>
      )}

      <LoadOlderMessagesButton
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={onLoadMore}
      />
    </Stack>
  )
}

function ChatBlockConfirmModal({
  action,
  name,
  busy,
  onClose,
  onConfirm,
}: Readonly<{
  action: 'block' | 'unblock' | null
  name: string
  busy: boolean
  onClose: () => void
  onConfirm: () => void
}>) {
  const { t } = useTranslation('portal')
  const isBlock = action === 'block'
  const title = isBlock
    ? t('messages.blockConfirmTitle', { name })
    : t('messages.unblockConfirmTitle', { name })
  const description = isBlock
    ? t('messages.blockConfirmDesc', { name })
    : t('messages.unblockConfirmDesc', { name })

  return (
    <Modal
      opened={Boolean(action)}
      onClose={() => {
        if (!busy) onClose()
      }}
      title={title}
      size="sm"
      centered
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {description}
        </Text>
        <Group justify="flex-end" gap="xs">
          <Button variant="default" disabled={busy} onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            color={isBlock ? 'danger' : 'brand'}
            loading={busy}
            onClick={onConfirm}
          >
            {t('confirm')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export function ChatPortalActions({
  conversationId,
  conversation,
  onClose,
  messages = [],
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
  onJumpToMessage,
  onPreviewImages,
}: Readonly<ChatPortalActionsProps>) {
  const { t } = useTranslation('portal')
  const navigate = useNavigate()
  const currentUserId = useAuthStore((state) => resolveCurrentUserId(state.user))
  const isGroup = conversation?.type === 'GROUP'
  const isDirect = conversation?.type === 'DIRECT'

  const [isGroupOpen, setIsGroupOpen] = useState(false)
  const [openSections, setOpenSections] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [blockAction, setBlockAction] = useState<'block' | 'unblock' | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const members = useGroupMembersQuery(isGroup || isDirect ? conversationId : 0)
  const count = members.data?.length ?? conversation?.member_count
  const name = conversation?.display_name || t('messages.untitled')
  const convAvatarSrc = normalizeAvatarUrl(conversation?.display_avatar_url)

  const peerUserId = useMemo(() => {
    if (!isDirect || currentUserId == null) return undefined
    const fromMembers = members.data?.find(
      (member) => member.user_id != null && member.user_id !== currentUserId
    )?.user_id
    if (fromMembers != null) return fromMembers
    const fromMessages = messages.find(
      (msg) => msg.sender_id != null && Number(msg.sender_id) !== currentUserId
    )?.sender_id
    return fromMessages != null ? Number(fromMessages) : undefined
  }, [isDirect, members.data, messages, currentUserId])

  const relationshipStats = useRelationshipStatsQuery(peerUserId ?? 0)
  const isBlocked = relationshipStats.data?.relationship_with_me?.blocked === true
  const blockMutation = useBlockUserMutation()
  const unblockMutation = useUnblockUserMutation()
  const isBlockBusy = blockMutation.isPending || unblockMutation.isPending

  // shortcut: extracts media from loaded infinite-query pages; switch to server endpoint when backend adds conversation media API
  const mediaUrls = useMemo(() => {
    const urls: string[] = []
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i]
      if (msg.revoked || !msg.media_urls?.length) continue
      for (const url of msg.media_urls) {
        if (url) urls.push(url)
      }
    }
    return urls
  }, [messages])

  function handleOpenSearch() {
    setOpenSections((prev) => (prev.includes('search') ? prev : [...prev, 'search']))
    requestAnimationFrame(() => searchInputRef.current?.focus())
  }

  async function handleConfirmBlockAction() {
    if (peerUserId == null || !blockAction || isBlockBusy) return
    try {
      if (blockAction === 'block') {
        await blockMutation.mutateAsync(peerUserId)
        toast.success(t('messages.blockSuccess', { name }))
      } else {
        await unblockMutation.mutateAsync(peerUserId)
        toast.success(t('messages.unblockSuccess', { name }))
      }
      setBlockAction(null)
    } catch (err) {
      toast.error(getApiError(err, t('error')))
    }
  }

  const mediaLabel =
    mediaUrls.length > 0
      ? t('messages.mediaSectionCount', { count: mediaUrls.length })
      : t('messages.mediaSection')

  const memberLabel =
    count == null ? t('messages.memberList') : t('group.members', { count })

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

          <Group justify="center" gap="sm" mt="xs">
            {isDirect && peerUserId != null ? (
              <UnstyledButton
                component={Link}
                to={`/profile/${peerUserId}`}
                className={classes.portalQuickAction}
              >
                <ThemeIcon variant="light" color="neutral" size="lg">
                  <IconUserCircle size={20} aria-hidden="true" />
                </ThemeIcon>
                <Text size="xs" fw={500}>
                  {t('messages.viewProfile')}
                </Text>
              </UnstyledButton>
            ) : null}
            <UnstyledButton
              className={classes.portalQuickAction}
              onClick={handleOpenSearch}
            >
              <ThemeIcon variant="light" color="neutral" size="lg">
                <IconSearch size={20} aria-hidden="true" />
              </ThemeIcon>
              <Text size="xs" fw={500}>
                {t('messages.searchShort')}
              </Text>
            </UnstyledButton>
          </Group>
        </Stack>

        <Divider />

        <Accordion
          multiple
          variant="subtle"
          value={openSections}
          onChange={setOpenSections}
        >
          <Accordion.Item value="search">
            <Accordion.Control icon={<IconSearch size={18} aria-hidden="true" />}>
              {t('messages.searchInConversation')}
            </Accordion.Control>
            <Accordion.Panel>
              <ChatSearchSection
                messages={messages}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchInputRef={searchInputRef}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                onLoadMore={onLoadMore}
                onJumpToMessage={onJumpToMessage}
              />
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="media">
            <Accordion.Control icon={<IconPhoto size={18} aria-hidden="true" />}>
              {mediaLabel}
            </Accordion.Control>
            <Accordion.Panel>
              <ChatMediaSection
                mediaUrls={mediaUrls}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                onLoadMore={onLoadMore}
                onPreviewImages={onPreviewImages}
              />
            </Accordion.Panel>
          </Accordion.Item>

          {isGroup ? (
            <Accordion.Item value="members">
              <Accordion.Control icon={<IconUsers size={18} aria-hidden="true" />}>
                {memberLabel}
              </Accordion.Control>
              <Accordion.Panel>
                <Stack component="section" id="conversation-members" gap="xs">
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
                          color="brand"
                        />
                        <Text size="sm" truncate="end">
                          {memberName}
                        </Text>
                      </Group>
                    )
                  })}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          ) : null}
        </Accordion>

        {isGroup ? (
          <Stack component="section" gap="xs" p="sm">
            <Divider />
            <Button
              variant="subtle"
              color="neutral"
              fullWidth
              justify="flex-start"
              leftSection={<IconSettings size={18} aria-hidden="true" />}
              onClick={() => setIsGroupOpen(true)}
            >
              {t('group.title')}
            </Button>
          </Stack>
        ) : null}

        {isDirect && peerUserId != null ? (
          <Stack component="section" gap="xs" p="sm">
            <Divider />
            <Button
              variant="subtle"
              color={isBlocked ? 'neutral' : 'danger'}
              fullWidth
              justify="flex-start"
              leftSection={
                isBlocked ? (
                  <IconUserCheck size={18} aria-hidden="true" />
                ) : (
                  <IconUserOff size={18} aria-hidden="true" />
                )
              }
              disabled={isBlockBusy}
              onClick={() => setBlockAction(isBlocked ? 'unblock' : 'block')}
            >
              {isBlocked ? t('messages.unblockUser') : t('messages.blockUser')}
            </Button>
          </Stack>
        ) : null}
      </ScrollArea>

      <ChatBlockConfirmModal
        action={blockAction}
        name={name}
        busy={isBlockBusy}
        onClose={() => setBlockAction(null)}
        onConfirm={() => void handleConfirmBlockAction()}
      />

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
