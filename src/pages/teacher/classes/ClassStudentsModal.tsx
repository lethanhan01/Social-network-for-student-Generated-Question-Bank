import { useDeferredValue, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useAssignStudentsMutation,
  useClassStudentsQuery,
  useCourseClassDetailQuery,
} from '@/queries/useCourseQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { createVietnameseMatcher } from '@/utils/vietnamese-search'
import { formatDate } from '@/utils/date'
import type { AssignStudentsResponse, CourseClassResponse } from '@/types'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import { parseStudentCodes } from './class-utils'

interface ClassStudentsModalProps {
  courseClass: CourseClassResponse
  onClose: () => void
}

export function ClassStudentsModal({ courseClass, onClose }: Readonly<ClassStudentsModalProps>) {
  const { t } = useTranslation('academic')
  const classId = courseClass.course_class_id ?? 0
  const [rawCodes, setRawCodes] = useState('')
  const [assignError, setAssignError] = useState<string | undefined>()
  const [assignResult, setAssignResult] = useState<AssignStudentsResponse | null>(null)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)

  const detailQuery = useCourseClassDetailQuery(classId)
  const studentsQuery = useClassStudentsQuery(classId)
  const assignMutation = useAssignStudentsMutation(classId)

  const detail = detailQuery.data ?? courseClass

  const allStudents = useMemo(() => studentsQuery.data ?? [], [studentsQuery.data])
  const filteredStudents = useMemo(() => {
    const trimmed = deferredSearch.trim()
    if (!trimmed) return allStudents
    const matches = createVietnameseMatcher(trimmed)
    return allStudents.filter((student) =>
      [student.student_code, student.full_name, student.email, student.class_name].some((field) =>
        matches(field)
      )
    )
  }, [allStudents, deferredSearch])

  async function handleAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const codes = parseStudentCodes(rawCodes)
    if (codes.length === 0) {
      setAssignError(t('teacher.classes.studentsModal.codesRequired'))
      return
    }
    setAssignError(undefined)
    try {
      const response = await assignMutation.mutateAsync({ student_codes: codes })
      setAssignResult(response)
      setRawCodes('')
      toast.success(
        t('teacher.classes.studentsModal.assignSuccess', { enrolled: response.total_enrolled ?? 0 })
      )
    } catch (error) {
      toast.error(getApiError(error, t('teacher.classes.studentsModal.assignError')))
    }
  }

  let studentsContent: ReactNode
  if (studentsQuery.isPending) {
    studentsContent = <AcademicFeedback pending />
  } else if (studentsQuery.isError) {
    studentsContent = (
      <AcademicFeedback error={studentsQuery.error} onRetry={studentsQuery.refetch} />
    )
  } else if (filteredStudents.length === 0) {
    const emptyMsg =
      allStudents.length === 0
        ? t('teacher.classes.studentsModal.empty')
        : t('teacher.classes.studentsModal.emptySearch')
    studentsContent = <AcademicFeedback empty={emptyMsg} />
  } else {
    studentsContent = (
      <ScrollArea.Autosize mah={360}>
        <Stack gap="xs">
          {filteredStudents.map((student) => (
            <Paper
              key={student.user_id ?? student.student_code}
              className={surfaces.subtleSurface}
              withBorder
              p="sm"
            >
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <Stack gap={2} flex={1} miw={0}>
                  <Text size="sm" fw={600} truncate>
                    {student.full_name}
                  </Text>
                  <Text size="xs" c="dimmed" truncate className={typography.tabularNums}>
                    {[student.student_code, student.email, student.class_name]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </Stack>
                {student.enrolled_at ? (
                  <Text size="xs" c="dimmed">
                    {t('teacher.classes.studentsModal.enrolledAt', {
                      date: formatDate(student.enrolled_at),
                    })}
                  </Text>
                ) : null}
              </Group>
            </Paper>
          ))}
        </Stack>
      </ScrollArea.Autosize>
    )
  }

  const subjectSummary = [detail.subject_code, detail.subject_name].filter(Boolean).join(' · ')

  return (
    <Modal
      opened
      onClose={onClose}
      title={t('teacher.classes.studentsModal.title', { code: detail.class_code ?? '' })}
      closeButtonProps={{ 'aria-label': t('common.back') }}
      size="xl"
      centered
    >
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Stack gap={4} flex={1} miw={0}>
            {subjectSummary ? (
              <Text size="sm" fw={500}>
                {subjectSummary}
              </Text>
            ) : null}
            {detail.lecturer_name ? (
              <Group gap="xs" wrap="wrap">
                <Text size="xs" c="dimmed">
                  {t('teacher.classes.lecturerLabel')}
                </Text>
                <Text size="xs" fw={500}>
                  {detail.lecturer_name}
                </Text>
              </Group>
            ) : null}
          </Stack>
          <Group gap="xs" wrap="wrap">
            {detail.semester_name ? (
              <Badge variant="outline" color="neutral" size="sm">
                {detail.semester_name}
              </Badge>
            ) : null}
            <Badge variant="light" color="brand" size="sm" className={typography.tabularNums}>
              {t('teacher.classes.studentsCount', { count: detail.total_students ?? 0 })}
            </Badge>
          </Group>
        </Group>

        <Paper className={surfaces.subtleSurface} withBorder p="md">
          <Stack gap="sm">
            <Box
              component="form"
              onSubmit={(event) => {
                void handleAssign(event)
              }}
              noValidate
            >
              <Stack gap="sm">
                <Textarea
                  label={t('teacher.classes.studentsModal.assignLabel')}
                  description={t('teacher.classes.studentsModal.assignHint')}
                  placeholder={t('teacher.classes.studentsModal.assignPlaceholder')}
                  autosize
                  minRows={2}
                  value={rawCodes}
                  error={assignError}
                  onChange={(event) => {
                    setRawCodes(event.currentTarget.value)
                    if (assignError) setAssignError(undefined)
                  }}
                />
                <Group justify="flex-end">
                  <Button type="submit" color="brand" size="sm" loading={assignMutation.isPending}>
                    {t('teacher.classes.studentsModal.assignSubmit')}
                  </Button>
                </Group>
              </Stack>
            </Box>

            {assignResult ? (
              <>
                <Divider />
                <Group gap="xs" wrap="wrap" role="status">
                  <Badge variant="light" color="success" size="sm">
                    {t('teacher.classes.studentsModal.resultEnrolled', {
                      count: assignResult.total_enrolled ?? 0,
                    })}
                  </Badge>
                  <Badge variant="light" color="neutral" size="sm">
                    {t('teacher.classes.studentsModal.resultExisting', {
                      count: assignResult.already_enrolled_count ?? 0,
                    })}
                  </Badge>
                  {(assignResult.not_found_count ?? 0) > 0 ? (
                    <Badge variant="light" color="warning" size="sm">
                      {t('teacher.classes.studentsModal.resultNotFound', {
                        count: assignResult.not_found_count ?? 0,
                        codes: (assignResult.not_found_codes ?? []).join(', '),
                      })}
                    </Badge>
                  ) : null}
                </Group>
              </>
            ) : null}
          </Stack>
        </Paper>

        <Stack
          component="section"
          gap="sm"
          aria-label={t('teacher.classes.studentsModal.studentListAria')}
        >
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            aria-label={t('teacher.classes.studentsModal.searchAria')}
            placeholder={t('teacher.classes.studentsModal.searchPlaceholder')}
            leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
          />

          {studentsContent}
        </Stack>

        <Divider />

        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t('close')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
