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

  const activeAfter = candidatePaging.key === pagingKey ? candidatePaging.after : undefined

  const searchQuery = useGlobalSearchQuery(
    {
      keyword: debounced,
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

  const candidates = useMemo(() => {
    const current = candidatesQuery.data?.items ?? []
    const activePrevious = candidatePaging.key === pagingKey ? candidatePaging.previous : []
    if (activeAfter === undefined || activePrevious.length === 0) return current
    const seen = new Set(activePrevious.map((item) => item.user_id))
    return [...activePrevious, ...current.filter((item) => !seen.has(item.user_id))]
  }, [activeAfter, candidatePaging.key, candidatePaging.previous, pagingKey, candidatesQuery.data?.items])

  const nextCandidateAfter = candidatesQuery.data?.pagination?.has_next
    ? candidatesQuery.data?.pagination?.after
    : undefined

  const visibleCandidates = candidates.filter(
    (user) => user.user_id && user.user_id !== me && !excluded.includes(user.user_id)
  )

  const visibleSearchUsers = searchUsers.filter(
    (user) => user.user_id && user.user_id !== me && !excluded.includes(user.user_id)
  )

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

      {isCandidateMode ? (
        <QueryFeedback
          loading={candidatesQuery.isPending && candidates.length === 0}
          error={candidatesQuery.error}
          retry={() => void candidatesQuery.refetch()}
        />
      ) : debounced ? (
        <QueryFeedback
          loading={searchQuery.isFetching}
          error={searchQuery.error}
          retry={() => void searchQuery.refetch()}
        />
      ) : (
        <Text size="xs" c="dimmed">
          {t('messages.findHint')}
        </Text>
      )}

      <ScrollArea.Autosize mah={256}>
        <Stack gap={4}>
          {isCandidateMode
            ? visibleCandidates.map((user) => {
                const isSelected = selected.some((item) => item.id === user.user_id)
                return (
                  <UnstyledButton
                    key={user.user_id}
                    aria-pressed={isSelected}
                    mod={{ selected: isSelected }}
                    className={interactions.selectableItem}
                    p="xs"
                    onClick={() => handleToggle(user.user_id ?? 0, user.full_name ?? '')}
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
                          {user.friend || user.following || user.follower ? (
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
                          ) : null}
                        </Stack>
                      </Group>
                      {isSelected ? <IconCheck size={16} /> : null}
                    </Group>
                  </UnstyledButton>
                )
              })
            : visibleSearchUsers.map((user) => {
                const isSelected = selected.some((item) => item.id === user.user_id)
                return (
                  <UnstyledButton
                    key={user.user_id}
                    aria-pressed={isSelected}
                    mod={{ selected: isSelected }}
                    className={interactions.selectableItem}
                    p="xs"
                    onClick={() => handleToggle(user.user_id ?? 0, user.full_name ?? '')}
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

      {isCandidateMode ? (
        !candidatesQuery.isFetching &&
        !candidatesQuery.error &&
        visibleCandidates.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t('messages.noPeople')}
          </Text>
        ) : null
      ) : debounced && !searchQuery.isFetching && !searchQuery.error && searchUsers.length === 0 ? (
        <Text size="sm" c="dimmed">
          {t('messages.noPeople')}
        </Text>
      ) : null}
    </Stack>
  )
}
