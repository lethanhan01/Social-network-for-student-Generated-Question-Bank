import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Group,
  Pill,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { IconCheck, IconSearch } from '@tabler/icons-react'
import { useGlobalSearchQuery } from '@/hooks/queries/useSearchQuery'
import { useDebounceValue } from '@/hooks/useDebounce'
import { useAuthStore } from '@/stores/authStore'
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
}: Readonly<{
  selected: PickedUser[]
  onChange: (users: PickedUser[]) => void
  multiple?: boolean
  excluded?: number[]
}>) {
  const { t } = useTranslation('portal')
  const [keyword, setKeyword] = useState('')
  const debounced = useDebounceValue(keyword, 300)
  const me = useAuthStore((s) => Number(s.user?.user_id ?? s.user?.userId))
  const query = useGlobalSearchQuery({
    keyword: debounced,
    type: 'USER',
    limit: 20,
  })
  const users =
    query.data?.items?.flatMap((item) => (item.user ? [item.user] : [])) ?? []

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

      {debounced ? (
        <QueryFeedback
          loading={query.isFetching}
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <Text size="xs" c="dimmed">
          {t('messages.findHint')}
        </Text>
      )}

      <ScrollArea.Autosize mah={256}>
        <Stack gap={4}>
          {users
            .filter(
              (user) =>
                user.user_id &&
                user.user_id !== me &&
                !excluded.includes(user.user_id)
            )
            .map((user) => {
              const isSelected = selected.some(
                (item) => item.id === user.user_id
              )
              return (
                <UnstyledButton
                  key={user.user_id}
                  aria-pressed={isSelected}
                  mod={{ selected: isSelected }}
                  className={interactions.selectableItem}
                  p="xs"
                  onClick={() =>
                    handleToggle(user.user_id ?? 0, user.full_name ?? '')
                  }
                >
                  <Group justify="space-between" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap" miw={0}>
                      <Avatar
                        src={user.avatar_url ?? undefined}
                        alt={user.full_name ?? ''}
                        size="sm"
                        radius="xl"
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

      {debounced && !query.isFetching && !query.error && users.length === 0 ? (
        <Text size="sm" c="dimmed">
          {t('messages.noPeople')}
        </Text>
      ) : null}
    </Stack>
  )
}
