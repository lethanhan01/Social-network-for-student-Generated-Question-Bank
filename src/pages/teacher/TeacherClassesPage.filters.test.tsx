import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import i18n from '@/lib/i18n'
import { useAuthStore } from '@/stores/authStore'
import { courseService } from '@/services/course.service'
import type {
  CourseClassResponse,
  LecturerSummaryResponse,
  SubjectResponse,
} from '@/types'
import TeacherClassesPage from './TeacherClassesPage'

const SUBJECTS: SubjectResponse[] = [
  { subject_id: 1, code: 'IT4788', name: 'Đa nền tảng' },
  { subject_id: 2, code: 'IT4409', name: 'Công nghệ Web' },
]

const LECTURERS: LecturerSummaryResponse[] = [
  { id: 252, full_name: 'TS. Trần Hoàng Hải' },
  { id: 2, full_name: 'Nguyễn Tiến Thành' },
]

const MY_CLASSES: CourseClassResponse[] = [
  {
    course_class_id: 52,
    class_code: '171149',
    subject_id: 1,
    subject_code: 'IT4788',
    subject_name: 'Đa nền tảng',
    semester_name: '20261',
    lecturer_id: 252,
    lecturer_name: 'TS. Trần Hoàng Hải',
    total_students: 8,
  },
]

const ALL_CLASSES: CourseClassResponse[] = [
  ...MY_CLASSES,
  {
    course_class_id: 3,
    class_code: '171146',
    subject_id: 2,
    subject_code: 'IT4409',
    subject_name: 'Công nghệ Web',
    semester_name: '20261',
    lecturer_id: 2,
    lecturer_name: 'Nguyễn Tiến Thành',
    total_students: 100,
  },
  {
    course_class_id: 4,
    class_code: '171155',
    subject_id: 2,
    subject_code: 'IT4409',
    subject_name: 'Công nghệ Web',
    semester_name: '20261',
    lecturer_id: 252,
    lecturer_name: 'TS. Trần Hoàng Hải',
    total_students: 42,
  },
]

describe('TeacherClassesPage filters, topics tab, and ClassStudentsModal detail sync', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')

    useAuthStore.setState({
      user: {
        user_id: 252,
        fullName: 'TS. Trần Hoàng Hải',
        role: 'LECTURER',
        roles: ['LECTURER'],
      },
      token: 'teacher-token',
      isAuthenticated: true,
      hasHydrated: true,
    })

    vi.spyOn(courseService, 'getSubjects').mockResolvedValue(SUBJECTS)
    vi.spyOn(courseService, 'getMyEnrolledClasses').mockResolvedValue(MY_CLASSES)
    vi.spyOn(courseService, 'getCourseClasses').mockResolvedValue(ALL_CLASSES)
    vi.spyOn(courseService, 'getLecturers').mockResolvedValue(LECTURERS)
    vi.spyOn(courseService, 'getClassStudents').mockResolvedValue([])
    vi.spyOn(courseService, 'getCourseClassDetail').mockResolvedValue({
      ...MY_CLASSES[0],
      total_students: 15,
    })
    vi.spyOn(courseService, 'getManagedSubjectTopics').mockResolvedValue([
      { id: 10, name: 'Chương 1 - Widget Tree', active: true, version: 1 },
    ])
  })

  it('calls getLecturers on tab=all and filters classes by lecturer, subject, and keyword', async () => {
    const user = userEvent.setup()

    render(<TeacherClassesPage />, { initialEntries: ['/teacher/classes?tab=all'] })

    expect(await screen.findByText('171149 · IT4788')).toBeInTheDocument()
    expect(screen.getByText('171146 · IT4409')).toBeInTheDocument()
    expect(screen.getByText('171155 · IT4409')).toBeInTheDocument()

    await waitFor(() => {
      expect(courseService.getLecturers).toHaveBeenCalledTimes(1)
    })

    // Filter by subject: IT4409 (keeps 171146 & 171155, hides 171149)
    const subjectSelect = screen.getByRole('combobox', { name: 'Lọc lớp theo môn học' })
    await user.click(subjectSelect)
    await user.click(await screen.findByRole('option', { name: 'IT4409 · Công nghệ Web' }))

    expect(screen.queryByText('171149 · IT4788')).not.toBeInTheDocument()
    expect(screen.getByText('171146 · IT4409')).toBeInTheDocument()
    expect(screen.getByText('171155 · IT4409')).toBeInTheDocument()

    // Filter by lecturer: Nguyễn Tiến Thành (keeps only 171146)
    const lecturerSelect = screen.getByRole('combobox', { name: 'Lọc lớp theo giảng viên' })
    await user.click(lecturerSelect)
    await user.click(await screen.findByRole('option', { name: 'Nguyễn Tiến Thành' }))

    expect(screen.getByText('171146 · IT4409')).toBeInTheDocument()
    expect(screen.queryByText('171155 · IT4409')).not.toBeInTheDocument()

    // Filter by keyword
    const searchInput = screen.getByRole('textbox', { name: 'Tìm kiếm lớp học phần' })
    await user.type(searchInput, '999999')
    expect(screen.queryByText('171146 · IT4409')).not.toBeInTheDocument()

    await user.clear(searchInput)
    await user.type(searchInput, '171146')
    expect(screen.getByText('171146 · IT4409')).toBeInTheDocument()
  })

  it('calls getCourseClassDetail(classId) when opening ClassStudentsModal and renders live detail summary', async () => {
    const user = userEvent.setup()

    render(<TeacherClassesPage />, { initialEntries: ['/teacher/classes'] })
    expect(await screen.findByText('171149 · IT4788')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /danh sách sv/i }))

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => {
      expect(courseService.getCourseClassDetail).toHaveBeenCalledWith(52, expect.any(Object))
    })

    expect(within(dialog).getByText(/171149/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Đa nền tảng/)).toBeInTheDocument()
    expect(within(dialog).getByText(/TS\. Trần Hoàng Hải/)).toBeInTheDocument()
    expect(within(dialog).getByText('20261')).toBeInTheDocument()
    expect(within(dialog).getByText('15 sinh viên')).toBeInTheDocument()
  })

  it('switches to topics tab and renders TeacherTopicsPanel', async () => {
    const user = userEvent.setup()

    render(<TeacherClassesPage />, { initialEntries: ['/teacher/classes'] })
    expect(await screen.findByText('171149 · IT4788')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Chủ đề môn học' }))

    expect(await screen.findByText('Chương 1 - Widget Tree')).toBeInTheDocument()
    expect(courseService.getManagedSubjectTopics).toHaveBeenCalledWith(1, expect.any(Object))
  })
})
