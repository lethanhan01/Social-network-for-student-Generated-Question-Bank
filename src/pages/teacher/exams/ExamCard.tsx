import { Badge, Box, Button, Card, Divider, Group, Stack, Text, Title } from '@mantine/core'
import { IconDownload, IconEye, IconFileSpreadsheet } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import type { ExamExportFormat } from '@/services/exam.service'
import { formatDateTime } from '@/utils/date'
import type { ExamItem, Statistic } from '@/types'
import typography from '@/styles/typography.module.css'

interface ExamCardProps {
  exam: ExamItem
  exportingKey: string | null
  onPreview: (examId: number) => void
  onExport: (examId: number, format: ExamExportFormat) => void
}

function statEntries(
  stat?: Statistic
): Array<{ key: 'EASY' | 'MEDIUM' | 'HARD' | 'UNCLASSIFIED'; count: number }> {
  if (!stat) return []
  return (
    [
      { key: 'EASY', count: stat.easy_count ?? 0 },
      { key: 'MEDIUM', count: stat.medium_count ?? 0 },
      { key: 'HARD', count: stat.hard_count ?? 0 },
      { key: 'UNCLASSIFIED', count: stat.unclassified_count ?? 0 },
    ] as const
  ).filter((item) => item.count > 0)
}

export function ExamCard({ exam, exportingKey, onPreview, onExport }: Readonly<ExamCardProps>) {
  const { t } = useTranslation('academic')
  const examId = exam.exam_id ?? 0
  const stats = statEntries(exam.statistic)

  return (
    <Card component="article" withBorder radius="md" padding="lg">
      <Stack gap="md" h="100%" justify="space-between">
        <Stack gap="sm">
          <Box component="header">
            <Stack gap="xs">
              {exam.subject_name ? (
                <Badge variant="light" color="brand" size="sm" w="fit-content">
                  {exam.subject_name}
                </Badge>
              ) : null}
              <Title order={2} size="h5">
                {exam.title}
              </Title>
            </Stack>
          </Box>

          <Stack gap="xs">
            <Text size="sm" fw={500} className={typography.tabularNums}>
              {t('questionCount', { count: exam.question_count ?? 0 })}
            </Text>
            {exam.created_at ? (
              <Group gap={4} wrap="wrap">
                <Text size="sm" c="dimmed">
                  {t('teacher.exams.createdAtLabel')}
                </Text>
                <Text size="sm" fw={500} className={typography.tabularNums}>
                  {formatDateTime(exam.created_at)}
                </Text>
              </Group>
            ) : null}
            {stats.length > 0 ? (
              <Group gap="xs" wrap="wrap" pt={4}>
                {stats.map((item) => (
                  <Badge key={item.key} variant="outline" color="neutral" size="sm">
                    {t('teacher.exams.statBadge', {
                      label: t(`teacher.exams.difficulty.${item.key}`),
                      count: item.count,
                    })}
                  </Badge>
                ))}
              </Group>
            ) : null}
          </Stack>
        </Stack>

        <Stack gap="sm">
          <Divider />
          <Box component="footer">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Button
                variant="light"
                color="brand"
                size="xs"
                leftSection={<IconEye size={16} stroke={1.5} aria-hidden="true" />}
                onClick={() => onPreview(examId)}
              >
                {t('teacher.exams.previewButton')}
              </Button>
              <Group gap="xs" wrap="wrap">
                <Button
                  variant="default"
                  size="xs"
                  leftSection={<IconFileSpreadsheet size={16} stroke={1.5} aria-hidden="true" />}
                  loading={exportingKey === `${examId}-EXCEL`}
                  onClick={() => onExport(examId, 'EXCEL')}
                >
                  {t('teacher.exams.exportExcel')}
                </Button>
                <Button
                  variant="default"
                  size="xs"
                  leftSection={<IconDownload size={16} stroke={1.5} aria-hidden="true" />}
                  loading={exportingKey === `${examId}-PDF`}
                  onClick={() => onExport(examId, 'PDF')}
                >
                  {t('teacher.exams.exportPdf')}
                </Button>
              </Group>
            </Group>
          </Box>
        </Stack>
      </Stack>
    </Card>
  )
}
