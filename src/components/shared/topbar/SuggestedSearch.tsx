import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Box,
  Group,
  Popover,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  UnstyledButton,
} from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useDebounceValue } from '@/hooks/useDebounce'
import { normalizeSearchQuery } from '@/utils/vietnamese-search'
import {
  useInfiniteSearchQuery,
  type SearchType,
} from '@/queries/useSocialListsQuery'
import type { SearchResultItemDto } from '@/types'
import interactions from '@/styles/interactions.module.css'

function destination({
  user,
  post,
  question,
  subject,
  session,
}: SearchResultItemDto): [string, string] | [] {
  if (user?.user_id && user.full_name) {
    return [user.full_name, `/profile/${user.user_id}`]
  }
  if (post?.post_id) {
    const label = post.content || post.author_name || ''
    if (label) return [label, `/posts/${post.post_id}`]
  }
  if (question?.question_id && question.content) {
    return [question.content, `/student/questions/${question.question_id}/analytics`]
  }
  if (subject?.subject_id && subject.subject_name) {
    return [subject.subject_name, `/student/practice?subjectId=${subject.subject_id}`]
  }
  if (session?.session_id && session.title) {
    return [session.title, `/student/practice/${session.session_id}`]
  }
  return []
}

function SuggestionList({
  keyword,
  type,
  close,
}: Readonly<{
  keyword: string
  type: SearchType
  close: () => void
}>) {
  const { t } = useTranslation()
  const query = useInfiniteSearchQuery(keyword, type)
  const links = (query.data?.pages[0]?.items ?? [])
    .map(destination)
    .filter((entry): entry is [string, string] => entry.length === 2)
    .slice(0, 5)

  if (!links.length) return null

  return (
    <Popover.Dropdown p="xs">
      <Stack component="nav" aria-label={t('common.suggestions')} gap={4}>
        {links.map(([label, path]) => (
          <UnstyledButton
            key={path}
            component={Link}
            to={path}
            onClick={close}
            className={interactions.hoverRow}
            px="xs"
            py="xs"
          >
            <Group gap="xs" wrap="nowrap">
              <ThemeIcon variant="subtle" color="brand" size="sm">
                <IconSearch size={14} />
              </ThemeIcon>
              <Text size="sm" fw={500} truncate>
                {label}
              </Text>
            </Group>
          </UnstyledButton>
        ))}
      </Stack>
    </Popover.Dropdown>
  )
}

export function SuggestedSearch({
  value,
  onChange,
  label,
  type = 'ALL',
}: Readonly<{
  value: string
  onChange: (value: string) => void
  label: string
  type?: SearchType
}>) {
  const [open, setOpen] = useState(false)
  const term = normalizeSearchQuery(value)
  const keyword = useDebounceValue(term, 300)
  const showSuggestions = open && keyword === term && keyword.length >= 2

  return (
    <Box
      flex={1}
      miw={0}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false)
        }
      }}
    >
      <Popover
        opened={showSuggestions}
        width="target"
        position="bottom-start"
        shadow="md"
        withinPortal={false}
      >
        <Popover.Target>
          <TextInput
            type="search"
            value={value}
            autoComplete="off"
            aria-label={label}
            placeholder={label}
            leftSection={<IconSearch size={16} />}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setOpen(true)
              onChange(event.currentTarget.value)
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return
              if (event.key === 'Escape' || event.key === 'Enter') {
                setOpen(false)
              }
            }}
          />
        </Popover.Target>

        {showSuggestions ? (
          <SuggestionList
            keyword={keyword}
            type={type}
            close={() => setOpen(false)}
          />
        ) : null}
      </Popover>
    </Box>
  )
}
