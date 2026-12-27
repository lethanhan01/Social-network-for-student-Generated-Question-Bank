import { useMemo, useState, type ReactNode } from 'react'
import { IconSearch } from '@tabler/icons-react'
import { useDebouncedValue } from '@mantine/hooks'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Card,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useMyClassesQuery } from '@/queries/useCourseQuery'
import {
  useErrorReportCountsQuery,
  useErrorReportGroupsQuery,
} from '@/queries/useGamificationQuery'
import typography from '@/styles/typography.module.css'
import type { Game5ReportStatus } from '@/types'
import { formatDateTime } from '@/utils/date'
import { ErrorReportDetailModal } from './ErrorReportDetailModal'

function isReportStatus(value: string): value is Game5ReportStatus {
  return value === 'PENDING' || value === 'CONFIRMED' || value === 'REJECTED'
}

export function ErrorReportsPanel() {
  const { t } = useTranslation('academic')
  const [status, setStatus] = useState<Game5ReportStatus>('PENDING')
  const [classId, setClassId] = useState<number | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [debouncedQ] = useDebouncedValue(search.trim(), 300)
  const [page, setPage] = useState(0)
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null)

  const countsQuery = useErrorReportCountsQuery()
  const myClassesQuery = useMyClassesQuery()
  const groupsQuery = useErrorReportGroupsQuery({
    status,
    class_id: classId,
    q: debouncedQ || undefined,
    page,
  })

  const counts = countsQuery.data
  const items = groupsQuery.data?.items ?? []
  const hasMore = Boolean(groupsQuery.data?.has_more)

  const classOptions = useMemo(
    () =>
      (myClassesQuery.data ?? [])
        .filter((cls) => cls.course_class_id != null)
        .map((cls) => ({
          value: String(cls.course_class_id),
          label: [cls.class_code, cls.subject_name].filter(Boolean).join(' · '),
        })),
    [myClassesQuery.data]
  )

  const statusOptions = useMemo(
    () => [
      {
        value: 'PENDING',
        label: t('teacher.reviews.errorReports.statusPending', { count: counts?.pending ?? 0 }),
      },
      {
        value: 'CONFIRMED',
        label: t('teacher.reviews.errorReports.statusConfirmed', {
          count: counts?.confirmed ?? 0,
        }),
      },
      {
        value: 'REJECTED',
        label: t('teacher.reviews.errorReports.statusRejected', { count: counts?.rejected ?? 0 }),
      },
    ],
    [counts?.confirmed, counts?.pending, counts?.rejected, t]
  )

  let listContent: ReactNode
  if (groupsQuery.isPending) {
    listContent = <AcademicFeedback pending />
  } else if (groupsQuery.isError) {
    listContent = <AcademicFeedback error={groupsQuery.error} onRetry={groupsQuery.refetch} />
  } else if (items.length === 0) {
    listContent = <AcademicFeedback empty={t('teacher.reviews.errorReports.empty')} />
  } else {
    listContent = (
      <Stack component="section" gap="sm">
        {items.map((item, idx) => (
          <Card
            key={item.question_id ?? `report-group-${idx}`}
            component="article"
            withBorder
            padding="md"
          >
            <Stack gap="sm">
              <Group component="header" justify="space-between" gap="xs" wrap="wrap">
                <Group gap="xs" wrap="wrap">
                  {item.subject_name ? (
                    <Badge variant="light" color="brand" size="sm">
                      {item.subject_name}
                    </Badge>
                  ) : null}
                  {item.class_code ? (
                    <Badge variant="outline" color="neutral" size="sm">
                      {item.class_code}
                    </Badge>
                  ) : null}
                </Group>

                <Badge variant="light" color="danger" size="sm" className={typography.tabularNums}>
                  {t('teacher.reviews.errorReports.reportCount', {
                    count: item.report_count ?? 0,
                  })}
                </Badge>
              </Group>

              <Text size="sm" fw={600} lineClamp={2}>
                {item.content}
              </Text>

              <Group component="footer" justify="space-between" align="center" gap="xs" wrap="wrap">
                <Text size="xs" c="dimmed">
                  {item.last_activity
                    ? t('teacher.reviews.errorReports.lastActivity', {
                        date: formatDateTime(item.last_activity),
                      })
                    : ''}
                </Text>

                <Button
                  type="button"
                  variant="light"
                  color="brand"
                  size="sm"
                  mih={44}
                  disabled={item.question_id == null}
                  onClick={() => {
                    if (item.question_id != null) {
                      setSelectedQuestionId(item.question_id)
                    }
                  }}
                >
                  {t('teacher.reviews.errorReports.openDetail')}
                </Button>
              </Group>
            </Stack>
          </Card>
        ))}

        {page > 0 || hasMore ? (
          <Group component="nav" justify="space-between" align="center" gap="sm" pt="xs">
            <Button
              type="button"
              variant="default"
              size="sm"
              mih={44}
              disabled={page === 0}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
            >
              {t('teacher.reviews.errorReports.prevPage')}
            </Button>

            <Text size="xs" c="dimmed" className={typography.tabularNums}>
              {t('teacher.reviews.errorReports.pageIndicator', { page: page + 1 })}
            </Text>

            <Button
              type="button"
              variant="default"
              size="sm"
              mih={44}
              disabled={!hasMore}
              onClick={() => setPage((prev) => prev + 1)}
            >
              {t('teacher.reviews.errorReports.nextPage')}
            </Button>
          </Group>
        ) : null}
      </Stack>
    )
  }

  return (
    <Stack component="section" gap="md">
      <Group justify="space-between" align="flex-end" gap="sm" wrap="wrap">
        <SegmentedControl
          value={status}
          data={statusOptions}
          onChange={(nextValue) => {
            if (isReportStatus(nextValue)) {
              setStatus(nextValue)
              setPage(0)
            }
          }}
        />

        <Group gap="sm" wrap="wrap" flex={1} justify="flex-end">
          <Select
            aria-label={t('teacher.reviews.errorReports.classPlaceholder')}
            placeholder={t('teacher.reviews.errorReports.classPlaceholder')}
            clearable
            value={classId != null ? String(classId) : null}
            data={classOptions}
            onChange={(value) => {
              setClassId(value ? Number(value) : undefined)
              setPage(0)
            }}
          />

          <TextInput
            aria-label={t('teacher.reviews.errorReports.searchPlaceholder')}
            placeholder={t('teacher.reviews.errorReports.searchPlaceholder')}
            leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value)
              setPage(0)
            }}
          />
        </Group>
      </Group>

      {listContent}

      <ErrorReportDetailModal
        questionId={selectedQuestionId}
        onClose={() => setSelectedQuestionId(null)}
      />
    </Stack>
  )
}
