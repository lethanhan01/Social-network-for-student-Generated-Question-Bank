import { useTranslation } from 'react-i18next'
import { ActionIcon, Button, Card, Group, Stack, ThemeIcon, Title } from '@mantine/core'
import { IconHistory, IconTrendingUp, IconX } from '@tabler/icons-react'
import {
  useSavedAndTrendingSearchesQuery,
  useDeleteSavedSearchMutation,
} from '@/hooks/queries/useSearchQuery'

interface SearchHistorySectionProps {
  onSelectKeyword: (keyword: string) => void
}

export function SearchHistorySection({ onSelectKeyword }: Readonly<SearchHistorySectionProps>) {
  const { t } = useTranslation()
  const { data } = useSavedAndTrendingSearchesQuery()
  const deleteMutation = useDeleteSavedSearchMutation()

  const savedSearches = data?.saved_searches || []
  const trendingSearches = data?.trending_searches || []

  if (savedSearches.length === 0 && trendingSearches.length === 0) {
    return null
  }

  return (
    <Stack gap="sm">
      {savedSearches.length > 0 ? (
        <Card component="section" withBorder radius="md" padding="md">
          <Stack gap="sm">
            <Group component="header" gap="xs" align="center">
              <ThemeIcon variant="subtle" color="brand" size="sm">
                <IconHistory size={16} />
              </ThemeIcon>
              <Title order={2} size="sm">
                {t('search.recentHistory')}
              </Title>
            </Group>
            <Group gap="xs" wrap="wrap">
              {savedSearches.map((item) => (
                <Button.Group key={item.saved_search_id || item.query_text}>
                  <Button
                    variant="light"
                    color="neutral"
                    size="sm"
                    radius="xl"
                    onClick={() => item.query_text && onSelectKeyword(item.query_text)}
                  >
                    {item.query_text}
                  </Button>
                  {item.saved_search_id ? (
                    <ActionIcon
                      variant="light"
                      color="neutral"
                      size="input-sm"
                      radius="xl"
                      aria-label={t('button.delete')}
                      onClick={() =>
                        item.saved_search_id && deleteMutation.mutate(item.saved_search_id)
                      }
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  ) : null}
                </Button.Group>
              ))}
            </Group>
          </Stack>
        </Card>
      ) : null}

      {trendingSearches.length > 0 ? (
        <Card component="section" withBorder radius="md" padding="md">
          <Stack gap="sm">
            <Group component="header" gap="xs" align="center">
              <ThemeIcon variant="subtle" color="warning" size="sm">
                <IconTrendingUp size={16} />
              </ThemeIcon>
              <Title order={2} size="sm">
                {t('search.trendingTitle')}
              </Title>
            </Group>
            <Group gap="xs" wrap="wrap">
              {trendingSearches.map((term, idx) => (
                <Button
                  key={`${term}-${idx}`}
                  variant="default"
                  size="sm"
                  radius="xl"
                  onClick={() => onSelectKeyword(term)}
                >
                  #{term}
                </Button>
              ))}
            </Group>
          </Stack>
        </Card>
      ) : null}
    </Stack>
  )
}
