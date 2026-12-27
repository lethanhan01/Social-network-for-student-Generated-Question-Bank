import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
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
import { createVietnameseMatcher } from '@/utils/vietnamese-search'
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

type ClassesTab = 'mine' | 'all' | 'topics'
type AuthUser = ReturnType<typeof useAuthStore.getState>['user']

const CLASS_TABS: ReadonlyArray<{
  value: ClassesTab
  param?: string
  labelKey: 'teacher.classes.tabMine' | 'teacher.classes.tabAll' | 'teacher.classes.tabTopics'
}> = [
  { value: 'mine', labelKey: 'teacher.classes.tabMine' },
  { value: 'all', param: 'all', labelKey: 'teacher.classes.tabAll' },
  { value: 'topics', param: 'topics', labelKey: 'teacher.classes.tabTopics' },
]

function parseClassesTab(rawTab: string | null): ClassesTab {
  if (rawTab === 'all' || rawTab === 'topics') return rawTab
  return 'mine'
}

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

function formatLecturerLabel(item: {
  id?: number
  full_name?: string
  student_lecturer_code?: string
  email?: string
}): string {
  if (item.full_name) {
    return [item.full_name, item.student_lecturer_code].filter(Boolean).join(' · ')
  }
  return item.email ?? String(item.id)
}

function filterVisibleClasses(
  classes: CourseClassResponse[],
  tab: ClassesTab,
  subjectId: number | undefined,
  lecturerId: number | undefined,
  search: string
): CourseClassResponse[] {
  const trimmed = search.trim()
  const matches = trimmed ? createVietnameseMatcher(trimmed) : null
  return classes.filter((cls) => {
    if (subjectId && cls.subject_id !== subjectId) return false
    if (tab === 'all' && lecturerId && cls.lecturer_id !== lecturerId) return false
    if (!matches) return true
    return [cls.class_code, cls.subject_code, cls.subject_name, cls.lecturer_name].some((field) =>
      matches(field)
    )
  })
}

function TeacherClassesTabs({
  tab,
  onSelectTab,
}: Readonly<{
  tab: ClassesTab
  onSelectTab: (param?: string) => void
}>) {
  const { t } = useTranslation('academic')

  return (
    <Group component="nav" aria-label={t('teacher.classes.tabsAria')} gap="xs">
      {CLASS_TABS.map((item) => {
        const active = tab === item.value
        return (
          <Button
            key={item.value}
            size="sm"
            variant={active ? 'light' : 'subtle'}
            color={active ? 'brand' : 'neutral'}
            aria-pressed={active}
            onClick={() => onSelectTab(item.param)}
          >
            {t(item.labelKey)}
          </Button>
        )
      })}
    </Group>
  )
}

function TeacherClassesFilters({
  tab,
  search,
  onSearchChange,
  subjectId,
  subjectOptions,
  onSubjectChange,
  lecturerId,
  lecturerOptions,
  onLecturerChange,
}: Readonly<{
  tab: ClassesTab
  search: string
  onSearchChange: (value: string) => void
  subjectId?: number
  subjectOptions: Array<{ value: string; label: string }>
  onSubjectChange: (value?: string) => void
  lecturerId?: number
  lecturerOptions: Array<{ value: string; label: string }>
  onLecturerChange: (value?: number) => void
}>) {
  const { t } = useTranslation('academic')

  return (
    <Paper component="section" withBorder p="md">
      <SimpleGrid cols={{ base: 1, sm: tab === 'all' ? 3 : 2 }} spacing="sm">
        <TextInput
          value={search}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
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
          onChange={(value) => onSubjectChange(value ?? undefined)}
        />
        {tab === 'all' ? (
          <Select
            aria-label={t('teacher.classes.lecturerFilterAria')}
            placeholder={t('teacher.classes.allLecturers')}
            clearable
            searchable
            data={lecturerOptions}
            value={lecturerId != null ? String(lecturerId) : null}
            onChange={(value) => onLecturerChange(parsePositiveInt(value))}
          />
        ) : null}
      </SimpleGrid>
    </Paper>
  )
}

function TeacherClassCard({
  courseClass,
  manageable,
  onSelect,
}: Readonly<{
  courseClass: CourseClassResponse
  manageable: boolean
  onSelect: (cls: CourseClassResponse) => void
}>) {
  const { t } = useTranslation('academic')

  return (
    <Card component="article" withBorder padding="lg">
      <Stack gap="md" h="100%">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
          <Stack gap={4} flex={1} miw={0}>
            <Badge variant="light" color="brand" size="sm" w="fit-content">
              {[courseClass.class_code, courseClass.subject_code].filter(Boolean).join(' · ')}
            </Badge>
            <Title order={2} size="h4">
              {courseClass.subject_name}
            </Title>
          </Stack>
          {courseClass.semester_name ? (
            <Badge variant="outline" color="neutral" size="sm">
              {courseClass.semester_name}
            </Badge>
          ) : null}
        </Group>

        <Stack gap={4}>
          <Group gap="xs" wrap="wrap">
            <Text size="sm" c="dimmed">
              {t('teacher.classes.lecturerLabel')}
            </Text>
            <Text size="sm" fw={500}>
              {courseClass.lecturer_name}
            </Text>
          </Group>
          <Group gap="xs" wrap="wrap">
            <Text size="sm" c="dimmed">
              {t('teacher.classes.studentsLabel')}
            </Text>
            <Text size="sm" fw={500} className={typography.tabularNums}>
              {t('teacher.classes.studentsCount', { count: courseClass.total_students ?? 0 })}
            </Text>
          </Group>
          {courseClass.created_at ? (
            <Group gap="xs" wrap="wrap">
              <Text size="sm" c="dimmed">
                {t('teacher.classes.createdAtLabel')}
              </Text>
              <Text size="sm" fw={500}>
                {formatDate(courseClass.created_at)}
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
                onClick={() => onSelect(courseClass)}
              >
                {t('teacher.classes.viewStudents', { count: courseClass.total_students ?? 0 })}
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
}

function TeacherClassesContent({
  isPending,
  isError,
  error,
  onRetry,
  visibleClasses,
  tab,
  currentUser,
  onSelectClass,
}: Readonly<{
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  visibleClasses: CourseClassResponse[]
  tab: ClassesTab
  currentUser: AuthUser
  onSelectClass: (cls: CourseClassResponse) => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) {
    return <AcademicFeedback pending />
  }
  if (isError) {
    return <AcademicFeedback error={error} onRetry={onRetry} />
  }
  if (visibleClasses.length === 0) {
    return (
      <AcademicFeedback
        empty={tab === 'mine' ? t('teacher.classes.emptyMine') : t('teacher.classes.emptyAll')}
      />
    )
  }

  return (
    <SimpleGrid
      component="section"
      aria-label={t('teacher.classes.listAria')}
      cols={{ base: 1, md: 2 }}
      spacing="md"
    >
      {visibleClasses.map((cls) => (
        <TeacherClassCard
          key={cls.course_class_id ?? cls.class_code}
          courseClass={cls}
          manageable={tab === 'mine' || canManageCourseClass(cls, currentUser)}
          onSelect={onSelectClass}
        />
      ))}
    </SimpleGrid>
  )
}

export default function TeacherClassesPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const currentUser = useAuthStore((state) => state.user)
  const tab = parseClassesTab(params.get('tab'))
  const subjectId = positiveId(params.get('subjectId'))
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [lecturerId, setLecturerId] = useState<number | undefined>(undefined)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedClass, setSelectedClass] = useState<CourseClassResponse | null>(null)

  const subjectsQuery = useSubjectsQuery()
  const myClassesQuery = useMyClassesQuery(tab === 'mine')
  const allClassesQuery = useCourseClassesQuery(undefined, tab === 'all')
  const lecturersQuery = useLecturersQuery(tab === 'all')
  const activeQuery = tab === 'all' ? allClassesQuery : myClassesQuery

  const subjects = useMemo(() => subjectsQuery.data ?? [], [subjectsQuery.data])

  const subjectOptions = useMemo(
    () =>
      subjects
        .filter((item) => item.subject_id != null)
        .map((item) => ({
          value: String(item.subject_id),
          label: [item.code, item.name].filter(Boolean).join(' · '),
        })),
    [subjects]
  )

  const lecturerOptions = useMemo(
    () =>
      (lecturersQuery.data ?? [])
        .filter((item) => item.id != null)
        .map((item) => ({
          value: String(item.id),
          label: formatLecturerLabel(item),
        })),
    [lecturersQuery.data]
  )

  const visibleClasses = useMemo(
    () =>
      filterVisibleClasses(
        activeQuery.data ?? [],
        tab,
        subjectId,
        lecturerId,
        deferredSearch
      ),
    [activeQuery.data, tab, subjectId, lecturerId, deferredSearch]
  )

  function updateParam(key: string, value?: string) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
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

        <TeacherClassesTabs tab={tab} onSelectTab={(param) => updateParam('tab', param)} />

        {tab === 'topics' ? (
          <TeacherTopicsPanel
            subjects={subjects}
            initialSubjectId={subjectId}
            onSubjectChange={(id) => updateParam('subjectId', id ? String(id) : undefined)}
          />
        ) : (
          <>
            <TeacherClassesFilters
              tab={tab}
              search={search}
              onSearchChange={setSearch}
              subjectId={subjectId}
              subjectOptions={subjectOptions}
              onSubjectChange={(value) => updateParam('subjectId', value)}
              lecturerId={lecturerId}
              lecturerOptions={lecturerOptions}
              onLecturerChange={setLecturerId}
            />

            <TeacherClassesContent
              isPending={activeQuery.isPending}
              isError={activeQuery.isError}
              error={activeQuery.error}
              onRetry={activeQuery.refetch}
              visibleClasses={visibleClasses}
              tab={tab}
              currentUser={currentUser}
              onSelectClass={setSelectedClass}
            />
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
