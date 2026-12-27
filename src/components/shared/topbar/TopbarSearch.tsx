import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ActionIcon, Box, Group } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { SuggestedSearch } from './SuggestedSearch'
import { normalizeSearchQuery } from '@/utils/vietnamese-search'

export function TopbarSearch() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { t } = useTranslation('common')

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmed = normalizeSearchQuery(query)
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/search')
    }
  }

  return (
    <Group gap={0} wrap="nowrap">
      <Box
        component="form"
        onSubmit={handleSubmit}
        noValidate
        aria-label={t('common.search')}
        visibleFrom="xl"
        w={240}
      >
        <SuggestedSearch
          value={query}
          onChange={setQuery}
          label={t('common.searchPlaceholder')}
        />
      </Box>

      <ActionIcon
        component={Link}
        to="/search"
        variant="default"
        size={36}
        hiddenFrom="xl"
        aria-label={t('common.search')}
      >
        <IconSearch size={18} stroke={1.75} aria-hidden="true" />
      </ActionIcon>
    </Group>
  )
}
