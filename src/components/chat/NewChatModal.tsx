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
import {
  useCreateDirectConversationMutation,
  useCreateGroupConversationMutation,
  useGroupCandidatesQuery,
} from '@/queries/useChatQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { GroupCandidateDto } from '@/types'
import layout from '@/styles/layout.module.css'
import classes from './chat.module.css'

interface NewChatModalProps {
  open: boolean
  onClose: () => void
  onCreated: (conversationId: number) => void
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
  const activeAfter = candidatePaging.search === trimmedSearch ? candidatePaging.after : undefined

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

  const friendsQuery = useFriendsQuery()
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

  const filteredFriends = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return friends
    return friends.filter((f) => (f.full_name || '').toLowerCase().includes(q))
  }, [friends, searchQuery])

  const candidates = useMemo(() => {
    const current = candidatesQuery.data?.items ?? []
    const activePrevious =
      candidatePaging.search === trimmedSearch ? candidatePaging.previous : []
    if (activeAfter === undefined || activePrevious.length === 0) return current
    const seen = new Set(activePrevious.map((item) => item.user_id))
    return [...activePrevious, ...current.filter((item) => !seen.has(item.user_id))]
  }, [activeAfter, candidatePaging.previous, candidatePaging.search, trimmedSearch, candidatesQuery.data?.items])

  const nextCandidateAfter = candidatesQuery.data?.pagination?.has_next
    ? candidatesQuery.data?.pagination?.after
    : undefined

  function toggleFriend(id: number) {
    setSelectedFriendIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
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
            (candidatesQuery.isPending && candidates.length === 0) ||
            (candidatesQuery.isError && candidates.length === 0) ? (
              <QueryFeedback
                pending={candidatesQuery.isPending}
                error={candidatesQuery.error}
                onRetry={candidatesQuery.refetch}
              />
            ) : candidates.length > 0 ? (
              <>
                {candidates.map((candidate) => {
                  const candidateId = candidate.user_id ?? 0
                  const isSelected = selectedFriendIds.includes(candidateId)
                  const name = candidate.full_name || t('candidates.defaultMember')

                  return (
                    <UnstyledButton
                      key={candidateId}
                      onClick={() => toggleFriend(candidateId)}
                      className={classes.chatFriendItem}
                    >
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
                          {candidate.friend || candidate.following || candidate.follower ? (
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
                          ) : null}
                        </Stack>
                      </Group>

                      <Box
                        className={classes.chatFriendCheck}
                        mod={{ selected: isSelected }}
                        aria-hidden="true"
                      >
                        {isSelected ? <IconCheck size={14} /> : null}
                      </Box>
                    </UnstyledButton>
                  )
                })}
                {nextCandidateAfter != null ? (
                  <Box p="xs">
                    <Button
                      variant="default"
                      size="xs"
                      fullWidth
                      loading={candidatesQuery.isFetching}
                      onClick={() =>
                        setCandidatePaging({
                          search: trimmedSearch,
                          after: nextCandidateAfter,
                          previous: candidates,
                        })
                      }
                    >
                      {t('candidates.loadMore')}
                    </Button>
                  </Box>
                ) : null}
              </>
            ) : (
              <Text ta="center" p="md" size="sm" c="dimmed">
                {t('noFriendsFound')}
              </Text>
            )
          ) : filteredFriends.length > 0 ? (
            filteredFriends.map((friend) => {
              const friendId = friend.user_id ?? 0
              const name = friend.full_name || t('candidates.defaultMember')

              return (
                <UnstyledButton
                  key={friendId}
                  onClick={() => {
                    void handleDirectChat(friendId)
                  }}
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
            })
          ) : (
            <Text ta="center" p="md" size="sm" c="dimmed">
              {t('noFriendsFound')}
            </Text>
          )}
        </Box>

        {mode === 'GROUP' ? (
          <Button
            type="submit"
            form="new-group-chat-form"
            color="brand"
            fullWidth
            loading={createGroupMutation.isPending}
            disabled={createGroupMutation.isPending || selectedFriendIds.length < 2}
          >
            {createGroupMutation.isPending
              ? t('creating')
              : `${t('createGroup')} (${selectedFriendIds.length})`}
          </Button>
        ) : null}
      </Stack>
    </Modal>
  )
}
