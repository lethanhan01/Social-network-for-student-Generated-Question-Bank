import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Badge,
  Button,
  Group,
  Pill,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { IconCheck, IconSearch } from '@tabler/icons-react'
import { useGlobalSearchQuery } from '@/queries/useSearchQuery'
import { useGroupCandidatesQuery } from '@/queries/useChatQuery'
import { useDebounceValue } from '@/hooks/useDebounce'
import { useAuthStore } from '@/stores/authStore'
import type { GroupCandidateDto } from '@/types'
import { QueryFeedback } from './QueryFeedback'
import interactions from '@/styles/interactions.module.css'

export interface PickedUser {
  id: number
  name: string
}

interface SearchUserOption {
  user_id?: number
  full_name?: string
  avatar_url?: string | null
}

function mergeCandidatePages(
  current: GroupCandidateDto[],
  previous: GroupCandidateDto[],
  isSameKey: boolean,
  activeAfter?: number
): GroupCandidateDto[] {
  const activePrevious = isSameKey ? previous : []
  if (activeAfter === undefined || activePrevious.length === 0) return current
  const seen = new Set(activePrevious.map((item) => item.user_id))
  return [...activePrevious, ...current.filter((item) => !seen.has(item.user_id))]
}

function filterPickableUsers<T extends { user_id?: number }>(
  users: T[],
  me: number,
  excluded: number[]
): T[] {
  const excludedSet = new Set(excluded)
  return users.filter(
    (user) => user.user_id && user.user_id !== me && !excludedSet.has(user.user_id)
  )
}

function shouldShowEmptyState(params: {
  isCandidateMode: boolean
  isCandidateFetching: boolean
  hasCandidateError: boolean
  visibleCandidateCount: number
  debounced: string
  isSearchFetching: boolean
  hasSearchError: boolean
  searchUserCount: number
}): boolean {
  if (params.isCandidateMode) {
    return (
      !params.isCandidateFetching &&
      !params.hasCandidateError &&
      params.visibleCandidateCount === 0
    )
  }
  return (
    Boolean(params.debounced) &&
    !params.isSearchFetching &&
    !params.hasSearchError &&
    params.searchUserCount === 0
  )
}

function UserPickerFeedback({
  isCandidateMode,
  debounced,
  candidateLoading,
  candidateError,
  onRetryCandidates,
  searchLoading,
  searchError,
  onRetrySearch,
}: Readonly<{
  isCandidateMode: boolean
  debounced: string
  candidateLoading: boolean
  candidateError: unknown
  onRetryCandidates: () => void
  searchLoading: boolean
  searchError: unknown
  onRetrySearch: () => void
}>) {
  const { t } = useTranslation('portal')

  if (isCandidateMode) {
    return (
      <QueryFeedback
        loading={candidateLoading}
        error={candidateError}
        retry={onRetryCandidates}
      />
    )
  }

  if (debounced) {
    return <QueryFeedback loading={searchLoading} error={searchError} retry={onRetrySearch} />
  }

  return (
    <Text size="xs" c="dimmed">
      {t('messages.findHint')}
    </Text>
  )
}

function CandidateBadges({ user }: Readonly<{ user: GroupCandidateDto }>) {
  const { t } = useTranslation('portal')
  if (!user.friend && !user.following && !user.follower) {
    return null
  }
  return (
    <Group gap={4} wrap="wrap">
      {user.friend ? (
        <Badge size="xs" variant="light" color="brand">
          {t('messages.candidateFriend')}
        </Badge>
      ) : null}
      {user.following ? (
        <Badge size="xs" variant="light" color="success">
          {t('messages.candidateFollowing')}
        </Badge>
      ) : null}
      {user.follower ? (
        <Badge size="xs" variant="light" color="neutral">
          {t('messages.candidateFollower')}
        </Badge>
      ) : null}
    </Group>
  )
}

function CandidateOptionList({
  users,
  selected,
  onToggle,
}: Readonly<{
  users: GroupCandidateDto[]
  selected: PickedUser[]
  onToggle: (id: number, name: string) => void
}>) {
  const selectedIdSet = useMemo(() => new Set(selected.map((item) => item.id)), [selected])
  return (
    <>
      {users.map((user) => {
        const isSelected = user.user_id != null && selectedIdSet.has(user.user_id)
        return (
          <UnstyledButton
            key={user.user_id}
            aria-pressed={isSelected}
            mod={{ selected: isSelected }}
            className={interactions.selectableItem}
            p="xs"
            onClick={() => onToggle(user.user_id ?? 0, user.full_name ?? '')}
          >
            <Group justify="space-between" wrap="nowrap">
              <Group gap="sm" wrap="nowrap" miw={0}>
                <Avatar
                  src={user.avatar_url ?? undefined}
                  alt={user.full_name ?? ''}
                  size="sm"
                  color="brand"
                />
                <Stack gap={4} miw={0}>
                  <Text size="sm" truncate>
                    {user.full_name}
                  </Text>
                  <CandidateBadges user={user} />
                </Stack>
              </Group>
              {isSelected ? <IconCheck size={16} /> : null}
            </Group>
          </UnstyledButton>
        )
      })}
    </>
  )
}

function SearchOptionList({
  users,
  selected,
  onToggle,
}: Readonly<{
  users: SearchUserOption[]
  selected: PickedUser[]
  onToggle: (id: number, name: string) => void
}>) {
  const selectedIdSet = useMemo(() => new Set(selected.map((item) => item.id)), [selected])
  return (
    <>
      {users.map((user) => {
        const isSelected = user.user_id != null && selectedIdSet.has(user.user_id)
        return (
          <UnstyledButton
            key={user.user_id}
            aria-pressed={isSelected}
            mod={{ selected: isSelected }}
            className={interactions.selectableItem}
            p="xs"
            onClick={() => onToggle(user.user_id ?? 0, user.full_name ?? '')}
          >
            <Group justify="space-between" wrap="nowrap">
              <Group gap="sm" wrap="nowrap" miw={0}>
                <Avatar
                  src={user.avatar_url ?? undefined}
                  alt={user.full_name ?? ''}
                  size="sm"
                  color="brand"
                />
                <Text size="sm" truncate>
                  {user.full_name}
                </Text>
              </Group>
              {isSelected ? <IconCheck size={16} /> : null}
            </Group>
          </UnstyledButton>
        )
      })}
    </>
  )
}

export function UserPicker({
  selected,
  onChange,
  multiple = true,
  excluded = [],
  conversationId,
}: Readonly<{
  selected: PickedUser[]
  onChange: (users: PickedUser[]) => void
  multiple?: boolean
  excluded?: number[]
  conversationId?: number
}>) {
  const { t } = useTranslation('portal')
  const [keyword, setKeyword] = useState('')
  const debounced = useDebounceValue(keyword, 300)
  const me = useAuthStore((s) => Number(s.user?.user_id ?? s.user?.userId))
  const isCandidateMode = conversationId != null
  const trimmedSearch = debounced.trim()
  const pagingKey = `${conversationId ?? ''}:${trimmedSearch}`
  const [candidatePaging, setCandidatePaging] = useState<{
    key: string
    after?: number
    previous: GroupCandidateDto[]
  }>({ key: '', after: undefined, previous: [] })

  const isSamePagingKey = candidatePaging.key === pagingKey
  const activeAfter = isSamePagingKey ? candidatePaging.after : undefined

  const searchQuery = useGlobalSearchQuery(
    {
      keyword: trimmedSearch,
      type: 'USER',
      limit: 20,
    },
    { enabled: !isCandidateMode }
  )
  const candidatesQuery = useGroupCandidatesQuery(
    {
      conversation_id: conversationId,
      search: trimmedSearch || undefined,
      after: activeAfter,
      limit: 20,
    },
    isCandidateMode
  )

  const searchUsers =
    searchQuery.data?.items?.flatMap((item) => (item.user ? [item.user] : [])) ?? []

  const candidates = useMemo(
    () =>
      mergeCandidatePages(
        candidatesQuery.data?.items ?? [],
        candidatePaging.previous,
        isSamePagingKey,
        activeAfter
      ),
    [activeAfter, candidatePaging.previous, isSamePagingKey, candidatesQuery.data?.items]
  )

  const nextCandidateAfter = candidatesQuery.data?.pagination?.has_next
    ? candidatesQuery.data?.pagination?.after
    : undefined

  const visibleCandidates = filterPickableUsers(candidates, me, excluded)
  const visibleSearchUsers = filterPickableUsers(searchUsers, me, excluded)

  const showEmpty = shouldShowEmptyState({
    isCandidateMode,
    isCandidateFetching: candidatesQuery.isFetching,
    hasCandidateError: Boolean(candidatesQuery.error),
    visibleCandidateCount: visibleCandidates.length,
    debounced,
    isSearchFetching: searchQuery.isFetching,
    hasSearchError: Boolean(searchQuery.error),
    searchUserCount: searchUsers.length,
  })

  function handleToggle(id: number, name: string) {
    if (selected.some((user) => user.id === id)) {
      onChange(selected.filter((user) => user.id !== id))
    } else {
      onChange(multiple ? [...selected, { id, name }] : [{ id, name }])
    }
  }

  return (
    <Stack component="section" gap="sm">
      <TextInput
        aria-label={t('messages.findPeople')}
        leftSection={<IconSearch size={16} />}
        placeholder={t('messages.findPeople')}
        value={keyword}
        onChange={(e) => setKeyword(e.currentTarget.value)}
      />

      {selected.length > 0 ? (
        <Group gap="xs">
          {selected.map((user) => (
            <Pill
              key={user.id}
              withRemoveButton
              onRemove={() =>
                onChange(selected.filter((item) => item.id !== user.id))
              }
            >
              {user.name}
            </Pill>
          ))}
        </Group>
      ) : null}

      <UserPickerFeedback
        isCandidateMode={isCandidateMode}
        debounced={debounced}
        candidateLoading={candidatesQuery.isPending && candidates.length === 0}
        candidateError={candidatesQuery.error}
        onRetryCandidates={() => void candidatesQuery.refetch()}
        searchLoading={searchQuery.isFetching}
        searchError={searchQuery.error}
        onRetrySearch={() => void searchQuery.refetch()}
      />

      <ScrollArea.Autosize mah={256}>
        <Stack gap={4}>
          {isCandidateMode ? (
            <CandidateOptionList
              users={visibleCandidates}
              selected={selected}
              onToggle={handleToggle}
            />
          ) : (
            <SearchOptionList
              users={visibleSearchUsers}
              selected={selected}
              onToggle={handleToggle}
            />
          )}
        </Stack>
      </ScrollArea.Autosize>

      {isCandidateMode && nextCandidateAfter != null ? (
        <Button
          variant="default"
          size="xs"
          fullWidth
          loading={candidatesQuery.isFetching}
          onClick={() =>
            setCandidatePaging({
              key: pagingKey,
              after: nextCandidateAfter,
              previous: candidates,
            })
          }
        >
          {t('more')}
        </Button>
      ) : null}

      {showEmpty ? (
        <Text size="sm" c="dimmed">
          {t('messages.noPeople')}
        </Text>
      ) : null}
    </Stack>
  )
}
