import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconPlus, IconSearch, IconUsers } from '@tabler/icons-react'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useCourseClassesQuery,
  useLecturersQuery,
  useMyClassesQuery,
  useSubjectsQuery,
} from '@/queries/useCourseQuery'
import { useAuthStore } from '@/stores/authStore'
import { positiveId } from '@/types/academic.types'
import type { CourseClassResponse } from '@/types'
import { formatDate } from '@/utils/date'
import typography from '@/styles/typography.module.css'
import { canManageCourseClass } from './classes/class-utils'
import { TeacherTopicsPanel } from './classes/TeacherTopicsPanel'

const LazyCreateCourseClassModal = lazy(() =>
  import('./classes/CreateCourseClassModal').then((m) => ({ default: m.CreateCourseClassModal }))
)
const LazyClassStudentsModal = lazy(() =>
  import('./classes/ClassStudentsModal').then((m) => ({ default: m.ClassStudentsModal }))
)

export default function TeacherClassesPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const currentUser = useAuthStore((state) => state.user)
  const rawTab = params.get('tab')
  const tab: 'mine' | 'all' | 'topics' =
    rawTab === 'all' ? 'all' : rawTab === 'topics' ? 'topics' : 'mine'
  const subjectId = positiveId(params.get('subjectId'))
  const [search, setSearch] = useState('')
  const [lecturerId, setLecturerId] = useState<number | undefined>(undefined)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedClass, setSelectedClass] = useState<CourseClassResponse | null>(null)

  const subjectsQuery = useSubjectsQuery()
  const myClassesQuery = useMyClassesQuery(tab === 'mine')
  const allClassesQuery = useCourseClassesQuery(undefined, tab === 'all')
  const lecturersQuery = useLecturersQuery(tab === 'all')
  const activeQuery = tab === 'all' ? allClassesQuery : myClassesQuery

  const subjects = subjectsQuery.data ?? []

  const subjectOptions = subjects
    .filter((item) => item.subject_id != null)
    .map((item) => ({
      value: String(item.subject_id),
      label: [item.code, item.name].filter(Boolean).join(' · '),
    }))

  const lecturerOptions = (lecturersQuery.data ?? [])
    .filter((item) => item.id != null)
    .map((item) => ({
      value: String(item.id),
      label: item.full_name
        ? [item.full_name, item.student_lecturer_code].filter(Boolean).join(' · ')
        : (item.email ?? String(item.id)),
    }))

  const keyword = search.trim().toLowerCase()
  const visibleClasses = (activeQuery.data ?? []).filter((cls) => {
    if (subjectId && cls.subject_id !== subjectId) return false
    if (tab === 'all' && lecturerId && cls.lecturer_id !== lecturerId) return false
    if (!keyword) return true
    return [cls.class_code, cls.subject_code, cls.subject_name, cls.lecturer_name]
      .filter(Boolean)
      .some((field) => field!.toLowerCase().includes(keyword))
  })

  function updateParam(key: string, value?: string) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
  }

  let classesContent: ReactNode
  if (activeQuery.isPending) {
    classesContent = <AcademicFeedback pending />
  } else if (activeQuery.isError) {
    classesContent = <AcademicFeedback error={activeQuery.error} onRetry={activeQuery.refetch} />
  } else if (visibleClasses.length === 0) {
    classesContent = (
      <AcademicFeedback
        empty={tab === 'mine' ? t('teacher.classes.emptyMine') : t('teacher.classes.emptyAll')}
      />
    )
  } else {
    classesContent = (
      <SimpleGrid
        component="section"
        aria-label={t('teacher.classes.listAria')}
        cols={{ base: 1, md: 2 }}
        spacing="md"
      >
        {visibleClasses.map((cls) => {
          const manageable = tab === 'mine' || canManageCourseClass(cls, currentUser)
          return (
            <Card
              key={cls.course_class_id ?? cls.class_code}
              component="article"
              withBorder
              padding="lg"
            >
              <Stack gap="md" h="100%">
                <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                  <Stack gap={4} flex={1} miw={0}>
                    <Badge variant="light" color="brand" size="sm" w="fit-content">
                      {[cls.class_code, cls.subject_code].filter(Boolean).join(' · ')}
                    </Badge>
                    <Title order={2} size="h4">
                      {cls.subject_name}
                    </Title>
                  </Stack>
                  {cls.semester_name ? (
                    <Badge variant="outline" color="neutral" size="sm">
                      {cls.semester_name}
                    </Badge>
                  ) : null}
                </Group>

                <Stack gap={4}>
                  <Group gap="xs" wrap="wrap">
                    <Text size="sm" c="dimmed">
                      {t('teacher.classes.lecturerLabel')}
                    </Text>
                    <Text size="sm" fw={500}>
                      {cls.lecturer_name}
                    </Text>
                  </Group>
                  <Group gap="xs" wrap="wrap">
                    <Text size="sm" c="dimmed">
                      {t('teacher.classes.studentsLabel')}
                    </Text>
                    <Text size="sm" fw={500} className={typography.tabularNums}>
                      {t('teacher.classes.studentsCount', { count: cls.total_students ?? 0 })}
                    </Text>
                  </Group>
                  {cls.created_at ? (
                    <Group gap="xs" wrap="wrap">
                      <Text size="sm" c="dimmed">
                        {t('teacher.classes.createdAtLabel')}
                      </Text>
                      <Text size="sm" fw={500}>
                        {formatDate(cls.created_at)}
                      </Text>
                    </Group>
                  ) : null}
                </Stack>

                <Stack gap="sm" mt="auto">
                  <Divider />
                  <Group justify="space-between" align="center" gap="xs">
                    {manageable ? (
                      <Button
                        variant="light"
                        color="brand"
                        size="sm"
                        leftSection={<IconUsers size={16} stroke={1.5} aria-hidden="true" />}
                        onClick={() => setSelectedClass(cls)}
                      >
                        {t('teacher.classes.viewStudents', { count: cls.total_students ?? 0 })}
                      </Button>
                    ) : (
                      <Badge variant="outline" color="neutral" size="sm">
                        {t('teacher.classes.readOnlyBadge')}
                      </Badge>
                    )}
                  </Group>
                </Stack>
              </Stack>
            </Card>
          )
        })}
      </SimpleGrid>
    )
  }

  return (
    <Container size="lg" px={0}>
      <Stack component="section" gap="lg">
        <Group component="header" justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Group gap="sm" align="center" wrap="nowrap">
              <ThemeIcon variant="light" color="brand" size="lg">
                <IconUsers size={20} stroke={1.5} aria-hidden="true" />
              </ThemeIcon>
              <Title order={1} size="h2">
                {t('teacher.classes.title')}
              </Title>
            </Group>
            <Text size="sm" c="dimmed">
              {t('teacher.classes.subtitle')}
            </Text>
          </Stack>

          <Button
            color="brand"
            size="sm"
            leftSection={<IconPlus size={16} stroke={1.5} aria-hidden="true" />}
            onClick={() => setCreateOpen(true)}
          >
            {t('teacher.classes.createButton')}
          </Button>
        </Group>

        <Divider />

        <Group component="nav" aria-label={t('teacher.classes.tabsAria')} gap="xs">
          <Button
            size="sm"
            variant={tab === 'mine' ? 'light' : 'subtle'}
            color={tab === 'mine' ? 'brand' : 'neutral'}
            aria-pressed={tab === 'mine'}
            onClick={() => updateParam('tab')}
          >
            {t('teacher.classes.tabMine')}
          </Button>
          <Button
            size="sm"
            variant={tab === 'all' ? 'light' : 'subtle'}
            color={tab === 'all' ? 'brand' : 'neutral'}
            aria-pressed={tab === 'all'}
            onClick={() => updateParam('tab', 'all')}
          >
            {t('teacher.classes.tabAll')}
          </Button>
          <Button
            size="sm"
            variant={tab === 'topics' ? 'light' : 'subtle'}
            color={tab === 'topics' ? 'brand' : 'neutral'}
            aria-pressed={tab === 'topics'}
            onClick={() => updateParam('tab', 'topics')}
          >
            {t('teacher.classes.tabTopics')}
          </Button>
        </Group>

        {tab === 'topics' ? (
          <TeacherTopicsPanel
            subjects={subjects}
            initialSubjectId={subjectId}
            onSubjectChange={(id) => updateParam('subjectId', id ? String(id) : undefined)}
          />
        ) : (
          <>
            <Paper component="section" withBorder p="md">
              <SimpleGrid cols={{ base: 1, sm: tab === 'all' ? 3 : 2 }} spacing="sm">
                <TextInput
                  value={search}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                  placeholder={t('teacher.classes.searchPlaceholder')}
                  aria-label={t('teacher.classes.searchAria')}
                  leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
                />
                <Select
                  aria-label={t('teacher.classes.subjectFilterAria')}
                  placeholder={t('teacher.classes.allSubjects')}
                  clearable
                  searchable
                  data={subjectOptions}
                  value={subjectId != null ? String(subjectId) : null}
                  onChange={(value) => updateParam('subjectId', value ?? undefined)}
                />
                {tab === 'all' ? (
                  <Select
                    aria-label={t('teacher.classes.lecturerFilterAria')}
                    placeholder={t('teacher.classes.allLecturers')}
                    clearable
                    searchable
                    data={lecturerOptions}
                    value={lecturerId != null ? String(lecturerId) : null}
                    onChange={(value) => {
                      const parsed = value ? Number(value) : undefined
                      setLecturerId(
                        parsed && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
                      )
                    }}
                  />
                ) : null}
              </SimpleGrid>
            </Paper>

            {classesContent}
          </>
        )}

        {createOpen ? (
          <Suspense fallback={null}>
            <LazyCreateCourseClassModal
              open
              subjects={subjects}
              onClose={() => setCreateOpen(false)}
            />
          </Suspense>
        ) : null}

        {selectedClass ? (
          <Suspense fallback={null}>
            <LazyClassStudentsModal
              key={selectedClass.course_class_id}
              courseClass={selectedClass}
              onClose={() => setSelectedClass(null)}
            />
          </Suspense>
        ) : null}
      </Stack>
    </Container>
  )
}
