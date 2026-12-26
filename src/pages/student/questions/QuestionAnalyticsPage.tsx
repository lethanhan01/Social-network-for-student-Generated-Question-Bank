import {
  Badge,
  Button,
  Container,
  Group,
  Paper,
  Progress,
  RingProgress,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconArrowLeft,
  IconMessageCircle,
  IconStar,
  IconUsers,
} from '@tabler/icons-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useQuestionRatingsQuery,
  useQuestionStatisticsQuery,
  useSessionQuestionsQuery,
} from '@/hooks/queries/useAcademicQuery'
import { positiveId } from '@/types/academic.types'
import { formatDateTime } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'

export default function QuestionAnalyticsPage() {
  const { t } = useTranslation('academic')
  const { id: rawId } = useParams()
  const id = positiveId(rawId)
  const [params] = useSearchParams()
  const sessionId = positiveId(params.get('sessionId'))
  const rawIndex = Number(params.get('question'))
  const questionIndex = Number.isSafeInteger(rawIndex) && rawIndex >= 0 ? rawIndex : 0
  const stats = useQuestionStatisticsQuery(id)
  const ratings = useQuestionRatingsQuery(id)
  const session = useSessionQuestionsQuery(sessionId)
  const question = session.data?.questions?.find((item) => item.question_id === id)
  const data = stats.data
  const ratingItems = ratings.data?.pages.flatMap((page) => page.items ?? []) ?? []

  const correctPct = Math.round((data?.correct_rate ?? 0) * 100)
  const ringColor = correctPct >= 70 ? 'success' : correctPct >= 40 ? 'warning' : 'danger'
  const totalAnswers = data?.total_answer ?? 0
  const totalRatings = data?.rating_summary?.total_ratings ?? 0
  const backUrl = sessionId
    ? `/student/practice/${sessionId}?question=${questionIndex}`
    : '/student/practice'

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Stack component="header" gap={4}>
          <Text size="xs" fw={600} c="brand" tt="uppercase">
            {t('hub')}
          </Text>
          <Title order={1} size="h2">
            {t('analytics.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('analytics.subtitle', { id: id ?? '' })}
          </Text>
        </Stack>

        <Group>
          <Button
            component={Link}
            to={backUrl}
            variant="subtle"
            color="neutral"
            size="sm"
            leftSection={<IconArrowLeft size={16} stroke={1.5} aria-hidden="true" />}
          >
            {t('practice.title')}
          </Button>
        </Group>

        {question ? (
          <Paper component="article" withBorder radius="md" p="lg">
            <Title order={2} size="h4" className={typography.preWrap}>
              {question.content}
            </Title>
          </Paper>
        ) : null}

        {sessionId && session.isError ? (
          <AcademicFeedback error={session.error} onRetry={session.refetch} />
        ) : null}

        {!id ? (
          <AcademicFeedback empty={t('practice.invalid')} />
        ) : stats.isPending ? (
          <AcademicFeedback pending />
        ) : stats.isError ? (
          <AcademicFeedback error={stats.error} onRetry={stats.refetch} />
        ) : (
          <Stack gap="lg">
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
              <Paper component="section" withBorder radius="md" p="md">
                <Stack gap="xs">
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                      {t('analytics.answers')}
                    </Text>
                    <ThemeIcon variant="light" color="brand" size="md" radius="md">
                      <IconUsers size={16} stroke={1.5} aria-hidden="true" />
                    </ThemeIcon>
                  </Group>
                  <Title order={2} size="h2" className={typography.tabularNums}>
                    {totalAnswers}
                  </Title>
                </Stack>
              </Paper>

              <Paper component="section" withBorder radius="md" p="md">
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap="xs">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                      {t('analytics.correctRate')}
                    </Text>
                    <Title order={2} size="h2" className={typography.tabularNums}>
                      {correctPct}%
                    </Title>
                  </Stack>
                  <RingProgress
                    size={64}
                    thickness={7}
                    roundCaps
                    sections={[{ value: correctPct, color: ringColor }]}
                  />
                </Group>
              </Paper>

              <Paper component="section" withBorder radius="md" p="md">
                <Stack gap="xs">
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                      {t('analytics.average')}
                    </Text>
                    <ThemeIcon variant="light" color="warning" size="md" radius="md">
                      <IconStar size={16} stroke={1.5} aria-hidden="true" />
                    </ThemeIcon>
                  </Group>
                  <Title order={2} size="h2" className={typography.tabularNums}>
                    {data?.rating_summary?.avg_rating ?? '—'}
                  </Title>
                </Stack>
              </Paper>

              <Paper component="section" withBorder radius="md" p="md">
                <Stack gap="xs">
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                      {t('analytics.ratings')}
                    </Text>
                    <ThemeIcon variant="light" color="neutral" size="md" radius="md">
                      <IconMessageCircle size={16} stroke={1.5} aria-hidden="true" />
                    </ThemeIcon>
                  </Group>
                  <Title order={2} size="h2" className={typography.tabularNums}>
                    {totalRatings}
                  </Title>
                </Stack>
              </Paper>
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              <Paper component="section" withBorder radius="md" p="lg" h="100%">
                <Stack gap="md">
                  <Title order={2} size="h4">
                    {t('analytics.distribution')}
                  </Title>
                  <Stack gap="sm">
                    {Object.entries(data?.option_distribution ?? {}).map(([key, value]) => {
                      const count = Number.isFinite(Number(value)) ? Number(value) : 0
                      const pct = totalAnswers > 0 ? Math.round((count / totalAnswers) * 100) : 0
                      return (
                        <Stack key={key} gap={4}>
                          <Group justify="space-between">
                            <Text size="sm" fw={600}>
                              {key}
                            </Text>
                            <Text size="sm" c="dimmed" className={typography.tabularNums}>
                              {count}
                            </Text>
                          </Group>
                          <Progress
                            value={pct}
                            color="brand"
                            radius="xl"
                            size="sm"
                            aria-label={key}
                          />
                        </Stack>
                      )
                    })}
                  </Stack>
                </Stack>
              </Paper>

              <Paper component="section" withBorder radius="md" p="lg" h="100%">
                <Stack gap="md">
                  <Title order={2} size="h4">
                    {t('analytics.ratings')}
                  </Title>
                  <Stack gap="sm">
                    {([0, 1, 2, 3, 4] as const).map((score) => {
                      const rawCount = Number(data?.rating_summary?.distribution?.[String(score)] ?? 0)
                      const count = Number.isFinite(rawCount) ? rawCount : 0
                      const pct = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0
                      return (
                        <Stack key={score} gap={4}>
                          <Group justify="space-between">
                            <Text size="sm" fw={500}>
                              {t(`rating.${score}`)}
                            </Text>
                            <Text size="sm" c="dimmed" className={typography.tabularNums}>
                              {count}
                            </Text>
                          </Group>
                          <Progress
                            value={pct}
                            color="warning"
                            radius="xl"
                            size="sm"
                            aria-label={t(`rating.${score}`)}
                          />
                        </Stack>
                      )
                    })}
                  </Stack>
                </Stack>
              </Paper>
            </SimpleGrid>
          </Stack>
        )}

        {id ? (
          <Paper component="section" withBorder radius="md" p="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                {t('analytics.community')}
              </Title>
              {ratings.isPending ? (
                <AcademicFeedback pending />
              ) : ratings.isError ? (
                <AcademicFeedback error={ratings.error} onRetry={ratings.refetch} />
              ) : ratingItems.length === 0 ? (
                <Text size="sm" c="dimmed">
                  {t('analytics.noRatings')}
                </Text>
              ) : (
                <Stack gap="sm">
                  {ratingItems.map((item, index) => (
                    <Paper
                      component="article"
                      key={`${item.user_id}-${index}`}
                      className={surfaces.subtleSurface}
                      radius="md"
                      p="md"
                    >
                      <Stack gap="xs">
                        <Group justify="space-between" wrap="wrap" gap="xs">
                          <Group gap="xs">
                            <Badge variant="light" color="brand" size="sm">
                              {t('rating.value', { score: item.rating ?? 0 })}
                            </Badge>
                            {item.is_error ? (
                              <Badge variant="light" color="warning" size="sm">
                                {t('rating.report')}
                              </Badge>
                            ) : null}
                          </Group>
                          <Text size="xs" c="dimmed">
                            {formatDateTime(item.created_at)}
                          </Text>
                        </Group>
                        {item.comment ? (
                          <Text size="sm" className={typography.preWrap}>
                            {item.comment}
                          </Text>
                        ) : null}
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
              {ratings.hasNextPage ? (
                <Group>
                  <Button
                    variant="default"
                    loading={ratings.isFetchingNextPage}
                    onClick={() => {
                      void ratings.fetchNextPage()
                    }}
                  >
                    {t('loadMore')}
                  </Button>
                </Group>
              ) : null}
            </Stack>
          </Paper>
        ) : null}
      </Stack>
    </Container>
  )
}
