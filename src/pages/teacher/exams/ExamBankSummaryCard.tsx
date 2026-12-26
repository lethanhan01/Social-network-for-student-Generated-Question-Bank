import { Alert, Badge, Button, Group, Paper, Skeleton, Stack, Text } from '@mantine/core'
import { IconAlertCircle, IconAlertTriangle, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useExamBankSummaryQuery } from '@/queries/useExamQuery'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'

export interface ExamBankSummaryCardProps {
  subjectId?: number
  requestedCount?: number
}

const DIFFICULTY_ITEMS = [
  { key: 'EASY', field: 'easy_count', color: 'success' },
  { key: 'MEDIUM', field: 'medium_count', color: 'warning' },
  { key: 'HARD', field: 'hard_count', color: 'danger' },
  { key: 'UNCLASSIFIED', field: 'unclassified_count', color: 'neutral' },
] as const

type ExamBankSummaryData = ReturnType<typeof useExamBankSummaryQuery>['data']

function BankCapacityWarning({
  totalQuestions,
  requestedCount,
}: Readonly<{
  totalQuestions: number
  requestedCount?: number
}>) {
  const { t } = useTranslation('academic')

  if (totalQuestions === 0) {
    return (
      <Alert
        variant="light"
        color="warning"
        role="status"
        icon={<IconAlertTriangle size={18} stroke={1.5} aria-hidden="true" />}
      >
        {t('teacher.exams.bankSummary.emptyBankWarning')}
      </Alert>
    )
  }

  if (requestedCount != null && requestedCount > totalQuestions) {
    return (
      <Alert
        variant="light"
        color="warning"
        role="status"
        icon={<IconAlertTriangle size={18} stroke={1.5} aria-hidden="true" />}
      >
        {t('teacher.exams.bankSummary.insufficientWarning', {
          requested: requestedCount,
          available: totalQuestions,
        })}
      </Alert>
    )
  }

  return null
}

function ExamBankSummaryContent({
  isPending,
  isError,
  data,
  requestedCount,
  onRetry,
}: Readonly<{
  isPending: boolean
  isError: boolean
  data: ExamBankSummaryData
  requestedCount?: number
  onRetry: () => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) {
    return (
      <Stack gap="xs" aria-busy="true" aria-label={t('loading')}>
        <Group justify="space-between" align="center" gap="xs">
          <Skeleton height={16} width="45%" radius="sm" />
          <Skeleton height={20} width={140} radius="sm" />
        </Group>
        <Group gap="xs" wrap="wrap">
          <Skeleton height={20} width={64} radius="sm" />
          <Skeleton height={20} width={96} radius="sm" />
          <Skeleton height={20} width={64} radius="sm" />
          <Skeleton height={20} width={120} radius="sm" />
        </Group>
      </Stack>
    )
  }

  if (isError || !data) {
    return (
      <Alert
        variant="light"
        color="danger"
        role="alert"
        icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
      >
        <Stack gap="xs" align="flex-start">
          <Text size="sm">{t('teacher.exams.bankSummary.loadError')}</Text>
          <Button
            type="button"
            variant="default"
            size="xs"
            leftSection={<IconRefresh size={14} stroke={1.5} aria-hidden="true" />}
            onClick={onRetry}
          >
            {t('retry')}
          </Button>
        </Stack>
      </Alert>
    )
  }

  const totalQuestions = data.total_questions ?? 0
  const topics = data.topics ?? []

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
        <Text size="xs" fw={600} tt="uppercase" c="dimmed">
          {t('teacher.exams.bankSummary.title')}
        </Text>
        <Badge color="brand" variant="light" className={typography.tabularNums}>
          {t('teacher.exams.bankSummary.totalQuestions', { count: totalQuestions })}
        </Badge>
      </Group>

      <Group gap="xs" wrap="wrap">
        {DIFFICULTY_ITEMS.map(({ key, field, color }) => (
          <Badge
            key={key}
            variant="light"
            color={color}
            size="sm"
            className={typography.tabularNums}
          >
            {t('teacher.exams.statBadge', {
              label: t(`teacher.exams.difficulty.${key}`),
              count: data.statistic?.[field] ?? 0,
            })}
          </Badge>
        ))}
      </Group>

      {topics.length > 0 ? (
        <Stack gap="xs">
          <Text size="xs" fw={600} c="dimmed">
            {t('teacher.exams.bankSummary.topicsHeading')}
          </Text>
          <Group gap="xs" wrap="wrap">
            {topics.map((topic, index) => (
              <Badge
                key={topic.topic_id ?? `${topic.topic_name ?? 'topic'}-${index}`}
                variant="outline"
                color="neutral"
                size="sm"
                className={typography.tabularNums}
              >
                {`${topic.topic_name ?? ''}: ${topic.total_questions ?? 0}`}
              </Badge>
            ))}
          </Group>
        </Stack>
      ) : null}

      <BankCapacityWarning totalQuestions={totalQuestions} requestedCount={requestedCount} />
    </Stack>
  )
}

export function ExamBankSummaryCard({
  subjectId,
  requestedCount,
}: Readonly<ExamBankSummaryCardProps>) {
  const hasValidSubject = subjectId != null && Number.isFinite(subjectId) && subjectId > 0
  const summaryQuery = useExamBankSummaryQuery(subjectId, hasValidSubject)

  if (!hasValidSubject) {
    return null
  }

  return (
    <Paper className={surfaces.subtleSurface} withBorder p="md">
      <ExamBankSummaryContent
        isPending={summaryQuery.isPending}
        isError={summaryQuery.isError}
        data={summaryQuery.data}
        requestedCount={requestedCount}
        onRetry={() => {
          void summaryQuery.refetch()
        }}
      />
    </Paper>
  )
}
