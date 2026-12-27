import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useForm, schemaResolver } from '@mantine/form'
import {
  Avatar,
  Badge,
  Box,
  Button,
  CloseButton,
  Group,
  Modal,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconCheck, IconSearch, IconUser, IconUsers } from '@tabler/icons-react'
import { useFriendsQuery } from '@/queries/useRelationshipsQuery'
import { createVietnameseMatcher } from '@/utils/vietnamese-search'
import {
  useCreateDirectConversationMutation,
  useCreateGroupConversationMutation,
  useGroupCandidatesQuery,
} from '@/queries/useChatQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { FriendDto, GroupCandidateDto } from '@/types'
import layout from '@/styles/layout.module.css'
import classes from './chat.module.css'

interface NewChatModalProps {
  open: boolean
  onClose: () => void
  onCreated: (conversationId: number) => void
}

function filterFriendsByQuery(friends: FriendDto[], searchQuery: string): FriendDto[] {
  const trimmed = searchQuery.trim()
  if (!trimmed) return friends
  const matches = createVietnameseMatcher(trimmed)
  return friends.filter((f) => matches(f.full_name))
}

function mergeCandidatePages(
  current: GroupCandidateDto[],
  previous: GroupCandidateDto[],
  isSameSearch: boolean,
  activeAfter?: number
): GroupCandidateDto[] {
  const activePrevious = isSameSearch ? previous : []
  if (activeAfter === undefined || activePrevious.length === 0) return current
  const seen = new Set(activePrevious.map((item) => item.user_id))
  return [...activePrevious, ...current.filter((item) => !seen.has(item.user_id))]
}

function toggleIdSelection(prev: number[], id: number): number[] {
  return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
}

function CandidateRelationBadges({
  candidate,
}: Readonly<{ candidate: GroupCandidateDto }>) {
  const { t } = useTranslation('chat')
  if (!candidate.friend && !candidate.following && !candidate.follower) {
    return null
  }
  return (
    <Group gap={4} wrap="wrap">
      {candidate.friend ? (
        <Badge size="xs" variant="light" color="brand">
          {t('candidates.friend')}
        </Badge>
      ) : null}
      {candidate.following ? (
        <Badge size="xs" variant="light" color="success">
          {t('candidates.following')}
        </Badge>
      ) : null}
      {candidate.follower ? (
        <Badge size="xs" variant="light" color="neutral">
          {t('candidates.follower')}
        </Badge>
      ) : null}
    </Group>
  )
}

function GroupCandidateRow({
  candidate,
  isSelected,
  onToggle,
}: Readonly<{
  candidate: GroupCandidateDto
  isSelected: boolean
  onToggle: (id: number) => void
}>) {
  const { t } = useTranslation('chat')
  const candidateId = candidate.user_id ?? 0
  const name = candidate.full_name || t('candidates.defaultMember')

  return (
    <UnstyledButton onClick={() => onToggle(candidateId)} className={classes.chatFriendItem}>
      <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
        <Avatar
          src={candidate.avatar_url ?? undefined}
          name={name}
          size="sm"
          color="brand"
          className={layout.shrink0}
        />
        <Stack gap={4} miw={0} flex={1}>
          <Text size="sm" fw={600} truncate="end">
            {name}
          </Text>
          <CandidateRelationBadges candidate={candidate} />
        </Stack>
      </Group>

      <Box className={classes.chatFriendCheck} mod={{ selected: isSelected }} aria-hidden="true">
        {isSelected ? <IconCheck size={14} /> : null}
      </Box>
    </UnstyledButton>
  )
}

function GroupCandidateList({
  candidates,
  selectedIds,
  isPending,
  isError,
  isFetching,
  error,
  nextAfter,
  onRetry,
  onToggle,
  onLoadMore,
}: Readonly<{
  candidates: GroupCandidateDto[]
  selectedIds: number[]
  isPending: boolean
  isError: boolean
  isFetching: boolean
  error: unknown
  nextAfter?: number
  onRetry: () => unknown
  onToggle: (id: number) => void
  onLoadMore: (after: number) => void
}>) {
  const { t } = useTranslation('chat')
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds])

  if ((isPending || isError) && candidates.length === 0) {
    return <QueryFeedback pending={isPending} error={error} onRetry={onRetry} />
  }

  if (candidates.length === 0) {
    return (
      <Text ta="center" p="md" size="sm" c="dimmed">
        {t('noFriendsFound')}
      </Text>
    )
  }

  return (
    <>
      {candidates.map((candidate) => {
        const candidateId = candidate.user_id ?? 0
        return (
          <GroupCandidateRow
            key={candidateId}
            candidate={candidate}
            isSelected={selectedIdSet.has(candidateId)}
            onToggle={onToggle}
          />
        )
      })}
      {nextAfter != null ? (
        <Box p="xs">
          <Button
            variant="default"
            size="xs"
            fullWidth
            loading={isFetching}
            onClick={() => onLoadMore(nextAfter)}
          >
            {t('candidates.loadMore')}
          </Button>
        </Box>
      ) : null}
    </>
  )
}

function DirectFriendList({
  friends,
  onSelectFriend,
}: Readonly<{
  friends: FriendDto[]
  onSelectFriend: (id: number) => void
}>) {
  const { t } = useTranslation('chat')

  if (friends.length === 0) {
    return (
      <Text ta="center" p="md" size="sm" c="dimmed">
        {t('noFriendsFound')}
      </Text>
    )
  }

  return (
    <>
      {friends.map((friend) => {
        const friendId = friend.user_id ?? 0
        const name = friend.full_name || t('candidates.defaultMember')

        return (
          <UnstyledButton
            key={friendId}
            onClick={() => onSelectFriend(friendId)}
            className={classes.chatFriendItem}
          >
            <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
              <Avatar
                src={friend.avatar_url ?? undefined}
                name={name}
                size="sm"
                color="brand"
                className={layout.shrink0}
              />
              <Stack gap={0} miw={0} flex={1}>
                <Text size="sm" fw={600} truncate="end">
                  {name}
                </Text>
                <Text size="xs" c="dimmed" truncate="end">
                  {friend.mutual_friends_count
                    ? `${friend.mutual_friends_count} bạn chung`
                    : 'Bạn bè HUST'}
                </Text>
              </Stack>
            </Group>
          </UnstyledButton>
        )
      })}
    </>
  )
}

function CreateGroupSubmitButton({
  isPending,
  selectedCount,
}: Readonly<{ isPending: boolean; selectedCount: number }>) {
  const { t } = useTranslation('chat')
  return (
    <Button
      type="submit"
      form="new-group-chat-form"
      color="brand"
      fullWidth
      loading={isPending}
      disabled={isPending || selectedCount < 2}
    >
      {isPending ? t('creating') : `${t('createGroup')} (${selectedCount})`}
    </Button>
  )
}

export function NewChatModal({ open, onClose, onCreated }: Readonly<NewChatModalProps>) {
  const { t } = useTranslation('chat')
  const [mode, setMode] = useState<'DIRECT' | 'GROUP'>('DIRECT')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch] = useDebouncedValue(searchQuery, 300)
  const [selectedFriendIds, setSelectedFriendIds] = useState<number[]>([])
  const [candidatePaging, setCandidatePaging] = useState<{
    search: string
    after?: number
    previous: GroupCandidateDto[]
  }>({ search: '', after: undefined, previous: [] })

  useEffect(() => {
    if (!open) {
      setCandidatePaging({ search: '', after: undefined, previous: [] })
    }
  }, [open])

  const trimmedSearch = debouncedSearch.trim()
  const isSameSearch = candidatePaging.search === trimmedSearch
  const activeAfter = isSameSearch ? candidatePaging.after : undefined

  const groupSchema = useMemo(
    () =>
      z.object({
        groupName: z.string().trim().min(1, t('groupNamePlaceholder')),
      }),
    [t]
  )

  const form = useForm({
    mode: 'uncontrolled',
    initialValues: {
      groupName: '',
    },
    validate: schemaResolver(groupSchema, { sync: true }),
  })

  const friendsQuery = useFriendsQuery(undefined, open)
  const candidatesQuery = useGroupCandidatesQuery(
    {
      search: trimmedSearch || undefined,
      after: activeAfter,
      limit: 20,
    },
    open && mode === 'GROUP'
  )
  const createDirectMutation = useCreateDirectConversationMutation()
  const createGroupMutation = useCreateGroupConversationMutation()

  const friends = useMemo(() => friendsQuery.data?.items ?? [], [friendsQuery.data?.items])

  const filteredFriends = useMemo(
    () => filterFriendsByQuery(friends, debouncedSearch),
    [friends, debouncedSearch]
  )

  const candidates = useMemo(
    () =>
      mergeCandidatePages(
        candidatesQuery.data?.items ?? [],
        candidatePaging.previous,
        isSameSearch,
        activeAfter
      ),
    [activeAfter, candidatePaging.previous, isSameSearch, candidatesQuery.data?.items]
  )

  const nextCandidateAfter = candidatesQuery.data?.pagination?.has_next
    ? candidatesQuery.data?.pagination?.after
    : undefined

  function toggleFriend(id: number) {
    setSelectedFriendIds((prev) => toggleIdSelection(prev, id))
  }

  async function handleDirectChat(friendId: number) {
    try {
      const res = await createDirectMutation.mutateAsync({ target_user_id: friendId })
      if (res.conversation_id) {
        onCreated(res.conversation_id)
        onClose()
      }
    } catch (err) {
      toast.error(getApiError(err))
    }
  }

  async function handleCreateGroup(values: { groupName: string }) {
    if (selectedFriendIds.length < 2) {
      toast.error(t('candidates.minMembersError'))
      return
    }

    try {
      const res = await createGroupMutation.mutateAsync({
        name: values.groupName.trim(),
        member_ids: selectedFriendIds,
      })
      if (res.conversation_id) {
        toast.success(t('createGroupSuccess'))
        form.reset()
        setSelectedFriendIds([])
        onCreated(res.conversation_id)
        onClose()
      }
    } catch (err) {
      toast.error(getApiError(err))
    }
  }

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title={t('newMessage')}
      size="md"
      centered
      closeButtonProps={{ 'aria-label': t('close') }}
    >
      <Stack gap="md">
        <SegmentedControl
          fullWidth
          value={mode}
          onChange={(val) => setMode(val as 'DIRECT' | 'GROUP')}
          data={[
            {
              value: 'DIRECT',
              label: (
                <Group gap={6} justify="center" wrap="nowrap">
                  <IconUser size={16} />
                  <Text span size="sm">
                    {t('newDirect')}
                  </Text>
                </Group>
              ),
            },
            {
              value: 'GROUP',
              label: (
                <Group gap={6} justify="center" wrap="nowrap">
                  <IconUsers size={16} />
                  <Text span size="sm">
                    {t('newGroup')}
                  </Text>
                </Group>
              ),
            },
          ]}
        />

        {mode === 'GROUP' ? (
          <Box
            component="form"
            id="new-group-chat-form"
            onSubmit={form.onSubmit((values) => {
              void handleCreateGroup(values)
            })}
            noValidate
          >
            <TextInput
              id="group-name-input"
              label={t('groupName')}
              aria-label={t('groupName')}
              placeholder={t('groupNamePlaceholder')}
              key={form.key('groupName')}
              {...form.getInputProps('groupName')}
            />
          </Box>
        ) : null}

        <TextInput
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.currentTarget.value)}
          placeholder={t('searchFriends')}
          aria-label={t('searchFriends')}
          leftSection={<IconSearch size={16} />}
          rightSection={
            searchQuery ? (
              <CloseButton
                size="sm"
                onClick={() => setSearchQuery('')}
                aria-label={t('close')}
              />
            ) : null
          }
        />

        <Box className={classes.chatFriendList}>
          {mode === 'GROUP' ? (
            <GroupCandidateList
              candidates={candidates}
              selectedIds={selectedFriendIds}
              isPending={candidatesQuery.isPending}
              isError={candidatesQuery.isError}
              isFetching={candidatesQuery.isFetching}
              error={candidatesQuery.error}
              nextAfter={nextCandidateAfter}
              onRetry={candidatesQuery.refetch}
              onToggle={toggleFriend}
              onLoadMore={(after) =>
                setCandidatePaging({
                  search: trimmedSearch,
                  after,
                  previous: candidates,
                })
              }
            />
          ) : (
            <DirectFriendList
              friends={filteredFriends}
              onSelectFriend={(friendId) => {
                void handleDirectChat(friendId)
              }}
            />
          )}
        </Box>

        {mode === 'GROUP' ? (
          <CreateGroupSubmitButton
            isPending={createGroupMutation.isPending}
            selectedCount={selectedFriendIds.length}
          />
        ) : null}
      </Stack>
    </Modal>
  )
}
