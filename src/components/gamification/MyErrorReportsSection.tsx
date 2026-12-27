import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconArrowRight, IconFlag, IconRefresh } from '@tabler/icons-react'
import { useMyErrorReportsQuery } from '@/queries/useGamificationQuery'
import { getApiError } from '@/lib/api-error'
import { formatDateTime } from '@/utils/date'
import typography from '@/styles/typography.module.css'

export function MyErrorReportsSection({ hideHeader = false }: Readonly<{ hideHeader?: boolean }>) {
  const { t } = useTranslation('gamification')
  const { t: tCommon } = useTranslation('common')
  const [page, setPage] = useState(0)
  const reportsQuery = useMyErrorReportsQuery({ page })

  const items = reportsQuery.data?.items ?? []
  const hasMore = Boolean(reportsQuery.data?.has_more)
  const showPagination = page > 0 || hasMore

  function renderBody() {
    if (reportsQuery.isLoading) {
      return (
        <Stack gap="sm">
          <Skeleton height={88} />
          <Skeleton height={88} />
          <Skeleton height={88} />
        </Stack>
      )
    }

    if (reportsQuery.isError) {
      return (
        <Alert
          color="danger"
          variant="light"
          icon={<IconAlertCircle size={18} stroke={1.5} />}
          role="status"
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Text size="sm">{getApiError(reportsQuery.error, t('minigames.history.error'))}</Text>
            <Button
              variant="light"
              color="danger"
              size="xs"
              leftSection={<IconRefresh size={14} stroke={1.5} />}
              onClick={() => void reportsQuery.refetch()}
            >
              {tCommon('button.retry')}
            </Button>
          </Group>
        </Alert>
      )
    }

    if (items.length === 0) {
      return (
        <Paper withBorder p="xl">
          <Stack align="center" gap="xs">
            <ThemeIcon size="xl" variant="light" color="neutral" aria-hidden="true">
              <IconFlag size={22} stroke={1.5} />
            </ThemeIcon>
            <Text size="sm" c="dimmed" ta="center">
              {t('minigames.game5.empty')}
            </Text>
            <Button
              component={Link}
              to="/student/practice"
              variant="light"
              color="danger"
              size="xs"
              rightSection={<IconArrowRight size={14} stroke={1.5} />}
            >
              {t('minigames.game5.cta')}
            </Button>
          </Stack>
        </Paper>
      )
    }

    return (
      <Stack gap="sm">
        {items.map((item, index) => (
          <Paper
            key={`${item.question_id ?? 'q'}-${item.submitted_at ?? index}`}
            component="article"
            withBorder
            p="md"
          >
            <Stack gap="xs">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Text size="xs" fw={600} c="brand">
                  {item.subject_name ?? '—'}
                </Text>
                <Badge
                  variant="light"
                  color={item.reviewed ? 'success' : 'warning'}
                  size="sm"
                >
                  {item.reviewed
                    ? t('minigames.game5.statusReviewed')
                    : t('minigames.game5.statusPending')}
                </Badge>
              </Group>

              {item.content ? (
                <Text size="sm" fw={500} lineClamp={2}>
                  {item.content}
                </Text>
              ) : null}

              {item.description ? (
                <Text size="sm" c="dimmed">
                  <Text component="span" fw={600}>
                    {t('minigames.game5.reportContent')}
                  </Text>{' '}
                  {item.description}
                </Text>
              ) : null}

              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Text size="xs" c="dimmed">
                  {t('minigames.game5.submittedAt', {
                    date: formatDateTime(item.submitted_at),
                  })}
                </Text>
                {item.session_id ? (
                  <Button
                    component={Link}
                    to={'/student/practice/' + item.session_id}
                    variant="subtle"
                    color="brand"
                    size="xs"
                  >
                    {t('minigames.game5.openSession')}
                  </Button>
                ) : null}
              </Group>
            </Stack>
          </Paper>
        ))}

        {showPagination ? (
          <Group justify="space-between" align="center" gap="sm">
            <Button
              variant="default"
              size="xs"
              disabled={page === 0 || reportsQuery.isFetching}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
            >
              {t('minigames.game5.prevPage')}
            </Button>
            <Text size="xs" c="dimmed" className={typography.tabularNums}>
              {t('minigames.game5.pageIndicator', { page: page + 1 })}
            </Text>
            <Button
              variant="default"
              size="xs"
              disabled={!hasMore || reportsQuery.isFetching}
              onClick={() => setPage((prev) => prev + 1)}
            >
              {t('minigames.game5.nextPage')}
            </Button>
          </Group>
        ) : null}
      </Stack>
    )
  }

  if (hideHeader) {
    return (
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          {t('minigames.game5.description')}
        </Text>
        {renderBody()}
      </Stack>
    )
  }

  return (
    <Stack component="section" aria-labelledby="my-error-reports-heading" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h4" id="my-error-reports-heading">
          {t('minigames.game5.title')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('minigames.game5.description')}
        </Text>
      </Stack>
      {renderBody()}
    </Stack>
  )
}
