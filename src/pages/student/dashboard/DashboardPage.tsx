import {
  Badge,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconBook,
  IconFileUnknown,
  IconMessageCircle,
  IconPlus,
  IconSearch,
  IconTrendingUp,
} from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/authStore'
import { formatNumber } from '@/utils/formatters'
import type { SemanticColor } from '@/theme'
import typography from '@/styles/typography.module.css'

const RECENT_EXAMS = [
  {
    id: 'ex_1',
    title: 'Đề thi cuối kỳ Giải tích 1 (K68)',
    subject: 'Giải tích 1 (MI1110)',
    questions: 25,
    term: '2023.2',
    downloads: 1420,
  },
  {
    id: 'ex_2',
    title: 'Đề thi giữa kỳ Đại số tuyến tính',
    subject: 'Đại số (MI1120)',
    questions: 20,
    term: '2024.1',
    downloads: 980,
  },
  {
    id: 'ex_3',
    title: 'Ngân hàng câu hỏi trắc nghiệm Tin học đại cương',
    subject: 'Tin học đại cương (IT1110)',
    questions: 120,
    term: '2024.1',
    downloads: 2150,
  },
  {
    id: 'ex_4',
    title: 'Đề ôn tập Cấu trúc dữ liệu & Giải thuật',
    subject: 'CTDL&GT (IT3011)',
    questions: 45,
    term: '2023.1',
    downloads: 1670,
  },
] as const

interface DashboardStatItem {
  key: 'savedExams' | 'contributedQuestions' | 'discussions' | 'reputation'
  value: string
  color: SemanticColor
  icon: typeof IconBook
}

const STAT_ITEMS: readonly DashboardStatItem[] = [
  { key: 'savedExams', value: '18', color: 'brand', icon: IconBook },
  { key: 'contributedQuestions', value: '42', color: 'warning', icon: IconFileUnknown },
  { key: 'discussions', value: '156', color: 'neutral', icon: IconMessageCircle },
  { key: 'reputation', value: '1,240', color: 'success', icon: IconTrendingUp },
]

export default function DashboardPage() {
  const { t } = useTranslation('academic')
  const user = useAuthStore((s) => s.user)

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Paper component="section" withBorder radius="md" p="lg">
          <Group justify="space-between" align="center" wrap="wrap" gap="md">
            <Stack gap="xs">
              <Group gap="xs">
                <Badge variant="light" color="brand" size="sm">
                  {t('studentDashboard.semesterBadge')}
                </Badge>
                <Badge variant="light" color="neutral" size="sm">
                  {t('studentDashboard.roleBadge')}
                </Badge>
              </Group>
              <Title order={1} size="h2">
                {t('studentDashboard.greeting', {
                  name: user?.fullName || t('studentDashboard.defaultName'),
                })}
              </Title>
              <Text size="sm" c="dimmed">
                {t('studentDashboard.subtitle')}
              </Text>
            </Stack>

            <Button
              component={Link}
              to="/student/proposals"
              color="brand"
              leftSection={<IconPlus size={16} stroke={1.5} aria-hidden="true" />}
            >
              {t('studentDashboard.contributeCta')}
            </Button>
          </Group>
        </Paper>

        <SimpleGrid
          component="section"
          aria-label={t('studentDashboard.statsAria')}
          cols={{ base: 1, sm: 2, lg: 4 }}
          spacing="md"
        >
          {STAT_ITEMS.map(({ key, value, color, icon: StatIcon }) => (
            <Paper key={key} withBorder radius="md" p="md">
              <Stack gap="xs">
                <Group justify="space-between" wrap="nowrap">
                  <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                    {t(`studentDashboard.stats.${key}.label`)}
                  </Text>
                  <ThemeIcon variant="light" color={color} size="md" radius="md">
                    <StatIcon size={16} stroke={1.5} aria-hidden="true" />
                  </ThemeIcon>
                </Group>
                <Title order={2} size="h2" className={typography.tabularNums}>
                  {value}
                </Title>
                <Text size="xs" c="dimmed">
                  {t(`studentDashboard.stats.${key}.hint`)}
                </Text>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>

        <Paper component="section" withBorder radius="md" p="lg">
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
              <Stack gap={4}>
                <Title order={2} size="h4">
                  {t('studentDashboard.recentExams.title')}
                </Title>
                <Text size="xs" c="dimmed">
                  {t('studentDashboard.recentExams.subtitle')}
                </Text>
              </Stack>
              <Button
                component={Link}
                to="/student/subjects"
                variant="subtle"
                color="brand"
                size="sm"
                leftSection={<IconSearch size={14} stroke={1.5} aria-hidden="true" />}
                aria-label={t('studentDashboard.recentExams.viewAllAria')}
              >
                {t('studentDashboard.recentExams.viewAll')}
              </Button>
            </Group>

            <Table.ScrollContainer minWidth={640}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('studentDashboard.recentExams.columns.title')}</Table.Th>
                    <Table.Th>{t('studentDashboard.recentExams.columns.subject')}</Table.Th>
                    <Table.Th ta="center">
                      {t('studentDashboard.recentExams.columns.questions')}
                    </Table.Th>
                    <Table.Th ta="center">{t('studentDashboard.recentExams.columns.term')}</Table.Th>
                    <Table.Th ta="right">
                      {t('studentDashboard.recentExams.columns.downloads')}
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {RECENT_EXAMS.map((exam) => (
                    <Table.Tr key={exam.id}>
                      <Table.Td>
                        <Text size="sm" fw={500}>
                          {exam.title}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge variant="light" color="neutral" size="sm">
                          {exam.subject}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="center">
                        <Text size="sm" c="dimmed" className={typography.tabularNums}>
                          {exam.questions}
                        </Text>
                      </Table.Td>
                      <Table.Td ta="center">
                        <Text size="sm" c="dimmed">
                          {exam.term}
                        </Text>
                      </Table.Td>
                      <Table.Td ta="right">
                        <Text size="sm" fw={600} c="brand" className={typography.tabularNums}>
                          {formatNumber(exam.downloads)}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  )
}
