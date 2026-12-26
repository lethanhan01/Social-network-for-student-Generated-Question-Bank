import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconBook, IconCalendar, IconChecklist, IconSchool, IconUsers } from '@tabler/icons-react'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useMyClassesQuery } from '@/hooks/queries/useCourseQuery'
import { usePendingSessionsQuery } from '@/hooks/queries/useReviewQuery'
import { useMyExamsQuery } from '@/hooks/queries/useExamQuery'
import { formatDateTime } from '@/utils/date'
import type { SemanticColor } from '@/theme'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import interactions from '@/styles/interactions.module.css'

function formatCount(isPending: boolean, count: number, hasNext?: boolean): string {
  if (isPending) return '—'
  return hasNext ? `${count}+` : String(count)
}

interface DashboardStat {
  key: string
  title: string
  value: string
  description: string
  color: SemanticColor
  icon: typeof IconUsers
  link: string
  isError: boolean
  onRetry: () => unknown
}

export default function TeacherDashboardPage() {
  const { t } = useTranslation('academic')
  const myClasses = useMyClassesQuery()
  const pendingSessions = usePendingSessionsQuery({ limit: 5 })
  const myExams = useMyExamsQuery({ limit: 5 })

  const classesList = myClasses.data ?? []
  const totalStudents = classesList.reduce((sum, item) => sum + (item.total_students ?? 0), 0)
  const activeSemester = classesList.find((item) => item.semester_name)?.semester_name

  const pendingItems = pendingSessions.data?.items ?? []
  const pendingCountText = formatCount(
    pendingSessions.isPending,
    pendingItems.length,
    pendingSessions.data?.pagination?.has_next
  )

  const examItems = myExams.data?.items ?? []
  const examCountText = formatCount(
    myExams.isPending,
    examItems.length,
    myExams.data?.pagination?.has_next
  )

  const stats: DashboardStat[] = [
    {
      key: 'classes',
      title: t('teacher.dashboard.classesTitle'),
      value: myClasses.isPending ? '—' : String(classesList.length),
      description: t('teacher.dashboard.totalStudents', { count: totalStudents }),
      color: 'brand',
      icon: IconUsers,
      link: '/teacher/classes',
      isError: myClasses.isError,
      onRetry: myClasses.refetch,
    },
    {
      key: 'reviews',
      title: t('teacher.dashboard.reviewsTitle'),
      value: pendingCountText,
      description:
        pendingItems.length > 0
          ? t('teacher.dashboard.reviewsPendingHint')
          : t('teacher.dashboard.reviewsEmptyHint'),
      color: 'warning',
      icon: IconChecklist,
      link: '/teacher/reviews',
      isError: pendingSessions.isError,
      onRetry: pendingSessions.refetch,
    },
    {
      key: 'exams',
      title: t('teacher.dashboard.examsTitle'),
      value: examCountText,
      description: t('teacher.dashboard.examsHint'),
      color: 'success',
      icon: IconBook,
      link: '/teacher/exams',
      isError: myExams.isError,
      onRetry: myExams.refetch,
    },
  ]

  const quickLinks = [
    {
      to: '/teacher/classes',
      label: t('teacher.dashboard.linkClasses'),
      icon: IconUsers,
    },
    {
      to: '/teacher/reviews',
      label: t('teacher.dashboard.linkReviews'),
      icon: IconChecklist,
    },
    {
      to: '/teacher/exams',
      label: t('teacher.dashboard.linkExams'),
      icon: IconBook,
    },
    {
      to: '/feed',
      label: t('teacher.dashboard.linkFeed'),
      icon: IconSchool,
    },
  ]

  let priorityContent: ReactNode
  if (pendingSessions.isPending) {
    priorityContent = <AcademicFeedback pending />
  } else if (pendingSessions.isError) {
    priorityContent = (
      <AcademicFeedback error={pendingSessions.error} onRetry={pendingSessions.refetch} />
    )
  } else if (pendingItems.length === 0) {
    priorityContent = (
      <Text size="sm" c="dimmed" py="sm">
        {t('teacher.dashboard.priorityEmpty')}
      </Text>
    )
  } else {
    priorityContent = (
      <Stack gap="sm">
        {pendingItems.slice(0, 3).map((item) => (
          <Paper
            key={item.session_id}
            className={surfaces.subtleSurface}
            withBorder
            radius="md"
            p="sm"
          >
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Stack gap={2} flex={1} miw={0}>
                <Text size="sm" fw={600} truncate>
                  {item.title ||
                    t('teacher.dashboard.untitledSession', { id: item.session_id ?? 0 })}
                </Text>
                <Text size="xs" c="dimmed">
                  {[
                    item.topic,
                    item.author?.full_name,
                    item.created_at ? formatDateTime(item.created_at) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Stack>
              <Button
                component={Link}
                to={`/teacher/reviews?session=${item.session_id ?? ''}`}
                variant="light"
                color="brand"
                size="xs"
              >
                {t('teacher.dashboard.reviewNow')}
              </Button>
            </Group>
          </Paper>
        ))}
      </Stack>
    )
  }

  return (
    <Container size="lg" px={0}>
      <Stack component="section" gap="lg">
        <Group component="header" justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Group gap="sm" align="center" wrap="nowrap">
              <ThemeIcon variant="light" color="brand" size="lg" radius="md">
                <IconSchool size={20} stroke={1.5} aria-hidden="true" />
              </ThemeIcon>
              <Title order={1} size="h2">
                {t('teacher.dashboard.title')}
              </Title>
            </Group>
            <Text size="sm" c="dimmed">
              {t('teacher.dashboard.subtitle')}
            </Text>
          </Stack>

          {activeSemester ? (
            <Badge
              variant="light"
              color="brand"
              size="md"
              leftSection={<IconCalendar size={14} stroke={1.5} aria-hidden="true" />}
            >
              {t('teacher.dashboard.semesterBadge', { name: activeSemester })}
            </Badge>
          ) : null}
        </Group>

        <Divider />

        <SimpleGrid
          component="section"
          aria-label={t('teacher.dashboard.statsAria')}
          cols={{ base: 1, sm: 3 }}
          spacing="md"
        >
          {stats.map((stat) => {
            const StatIcon = stat.icon
            return (
              <Card key={stat.key} component="article" withBorder radius="md" padding="lg">
                <Stack gap="md" justify="space-between" h="100%">
                  <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                    <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                      {stat.title}
                    </Text>
                    <ThemeIcon variant="light" color={stat.color} size="lg" radius="md">
                      <StatIcon size={20} stroke={1.5} aria-hidden="true" />
                    </ThemeIcon>
                  </Group>

                  {stat.isError ? (
                    <Stack gap="xs" align="flex-start">
                      <Text size="xs" c="danger" role="alert">
                        {t('loadError')}
                      </Text>
                      <Button
                        variant="outline"
                        color="neutral"
                        size="xs"
                        onClick={() => {
                          void stat.onRetry()
                        }}
                      >
                        {t('retry')}
                      </Button>
                    </Stack>
                  ) : (
                    <Stack gap={4}>
                      <Text size="xl" fw={700} className={typography.tabularNums}>
                        {stat.value}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {stat.description}
                      </Text>
                    </Stack>
                  )}

                  <Stack gap="xs" mt="auto">
                    <Divider />
                    <Box
                      component="nav"
                      aria-label={t('teacher.dashboard.accessAria', { title: stat.title })}
                    >
                      <Button
                        component={Link}
                        to={stat.link}
                        variant="subtle"
                        color="brand"
                        size="xs"
                        fullWidth
                      >
                        {t('common.details')}
                      </Button>
                    </Box>
                  </Stack>
                </Stack>
              </Card>
            )
          })}
        </SimpleGrid>

        <SimpleGrid
          component="section"
          aria-label={t('teacher.dashboard.shortcutsAria')}
          cols={{ base: 1, md: 2 }}
          spacing="lg"
        >
          <Card component="section" withBorder radius="md" padding="lg">
            <Stack gap="md">
              <Stack component="header" gap={4}>
                <Title order={2} size="h4">
                  {t('teacher.dashboard.priorityTitle')}
                </Title>
                <Text size="sm" c="dimmed">
                  {t('teacher.dashboard.prioritySubtitle')}
                </Text>
              </Stack>

              {priorityContent}
            </Stack>
          </Card>

          <Card component="section" withBorder radius="md" padding="lg">
            <Stack gap="md">
              <Stack component="header" gap={4}>
                <Title order={2} size="h4">
                  {t('teacher.dashboard.quickLinksTitle')}
                </Title>
                <Text size="sm" c="dimmed">
                  {t('teacher.dashboard.quickLinksSubtitle')}
                </Text>
              </Stack>

              <SimpleGrid
                component="nav"
                aria-label={t('teacher.dashboard.quickLinksTitle')}
                cols={2}
                spacing="sm"
              >
                {quickLinks.map((item) => {
                  const LinkIcon = item.icon
                  return (
                    <UnstyledButton
                      key={item.to}
                      component={Link}
                      to={item.to}
                      className={`${interactions.cardLink} ${interactions.focusRing}`}
                    >
                      <Paper withBorder radius="md" p="md" className={interactions.interactiveCard}>
                        <Stack align="center" gap="xs">
                          <ThemeIcon variant="light" color="brand" size="md" radius="md">
                            <LinkIcon size={18} stroke={1.5} aria-hidden="true" />
                          </ThemeIcon>
                          <Text size="xs" fw={600} ta="center">
                            {item.label}
                          </Text>
                        </Stack>
                      </Paper>
                    </UnstyledButton>
                  )
                })}
              </SimpleGrid>
            </Stack>
          </Card>
        </SimpleGrid>
      </Stack>
    </Container>
  )
}
