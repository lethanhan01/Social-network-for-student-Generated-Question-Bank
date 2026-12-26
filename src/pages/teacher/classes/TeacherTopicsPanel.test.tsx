import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import i18n from '@/lib/i18n'
import { courseService } from '@/services/course.service'
import { toast } from '@/lib/toast'
import type { ManagedTopicResponse, SubjectResponse } from '@/types'
import { TeacherTopicsPanel } from './TeacherTopicsPanel'

const SUBJECTS: SubjectResponse[] = [
  { subject_id: 1, code: 'IT4788', name: 'Đa nền tảng' },
  { subject_id: 2, code: 'IT4409', name: 'Công nghệ Web' },
]

const TOPICS_SUBJECT_1: ManagedTopicResponse[] = [
  { id: 10, name: 'Chương 1 - Widget Tree', active: true, version: 2 },
  { id: 11, name: 'Chương 2 - State', active: false, version: 0 },
]

const TOPICS_SUBJECT_2: ManagedTopicResponse[] = [
  { id: 20, name: 'Chương 1 - HTTP & REST', active: true, version: 3 },
]

describe('TeacherTopicsPanel', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')

    vi.spyOn(toast, 'success').mockImplementation(() => '')
    vi.spyOn(toast, 'error').mockImplementation(() => '')

    vi.spyOn(courseService, 'getManagedSubjectTopics').mockImplementation(async (subjectId) => {
      if (subjectId === 2) return TOPICS_SUBJECT_2
      return TOPICS_SUBJECT_1
    })
  })

  it('loads managed topics for default subject, switches subject, and passes axe with 0 violations', async () => {
    const user = userEvent.setup()
    const onSubjectChange = vi.fn()

    const { container } = render(
      <TeacherTopicsPanel subjects={SUBJECTS} onSubjectChange={onSubjectChange} />
    )

    expect(await screen.findByText('Chương 1 - Widget Tree')).toBeInTheDocument()
    expect(screen.getByText('v2')).toBeInTheDocument()
    expect(screen.getByText('Hoạt động')).toBeInTheDocument()
    expect(screen.getByText('Đã ẩn')).toBeInTheDocument()
    expect(courseService.getManagedSubjectTopics).toHaveBeenCalledWith(1, expect.any(Object))

    expect(await axe(container)).toHaveNoViolations()

    const subjectInput = screen.getByRole('combobox', {
      name: 'Chọn môn học để quản lý chủ đề',
    })
    await user.click(subjectInput)
    await user.click(await screen.findByRole('option', { name: 'IT4409 · Công nghệ Web' }))

    expect(onSubjectChange).toHaveBeenCalledWith(2)
    expect(await screen.findByText('Chương 1 - HTTP & REST')).toBeInTheDocument()
    expect(courseService.getManagedSubjectTopics).toHaveBeenCalledWith(2, expect.any(Object))
  })

  it('creates a new topic via createSubjectTopic and shows success toast', async () => {
    const user = userEvent.setup()
    const createSpy = vi.spyOn(courseService, 'createSubjectTopic').mockResolvedValue({
      id: 12,
      name: 'Chương 3 - Navigation',
      active: true,
      version: 0,
    })

    render(<TeacherTopicsPanel subjects={SUBJECTS} initialSubjectId={1} />)
    expect(await screen.findByText('Chương 1 - Widget Tree')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Thêm chủ đề' }))
    const dialog = await screen.findByRole('dialog')

    await user.type(within(dialog).getByLabelText(/Tên chủ đề/i), 'Chương 3 - Navigation')
    await user.click(within(dialog).getByRole('button', { name: 'Thêm chủ đề' }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(1, {
        name: 'Chương 3 - Navigation',
        active: true,
      })
    })
    expect(toast.success).toHaveBeenCalledWith('Đã tạo chủ đề mới.')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('edits an existing topic sending its current version', async () => {
    const user = userEvent.setup()
    const updateSpy = vi.spyOn(courseService, 'updateSubjectTopic').mockResolvedValue({
      id: 10,
      name: 'Chương 1 - Widget Tree Updated',
      active: false,
      version: 3,
    })

    render(<TeacherTopicsPanel subjects={SUBJECTS} initialSubjectId={1} />)
    expect(await screen.findByText('Chương 1 - Widget Tree')).toBeInTheDocument()

    const editButtons = screen.getAllByRole('button', { name: 'Chỉnh sửa' })
    await user.click(editButtons[0])
    const dialog = await screen.findByRole('dialog')

    const nameInput = within(dialog).getByLabelText(/Tên chủ đề/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Chương 1 - Widget Tree Updated')
    await user.click(within(dialog).getByRole('switch', { name: 'Đang hoạt động' }))
    await user.click(within(dialog).getByRole('button', { name: 'Chỉnh sửa' }))

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(1, 10, {
        name: 'Chương 1 - Widget Tree Updated',
        active: false,
        version: 2,
      })
    })
    expect(toast.success).toHaveBeenCalledWith('Đã cập nhật chủ đề.')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('handles HTTP 409 optimistic lock conflict by showing conflict toast, refetching managedTopics, and closing modal', async () => {
    const user = userEvent.setup()
    const getTopicsSpy = vi.mocked(courseService.getManagedSubjectTopics)
    vi.spyOn(courseService, 'updateSubjectTopic').mockRejectedValue({
      response: { status: 409 },
    })

    render(<TeacherTopicsPanel subjects={SUBJECTS} initialSubjectId={1} />)
    expect(await screen.findByText('Chương 1 - Widget Tree')).toBeInTheDocument()
    const initialCalls = getTopicsSpy.mock.calls.length

    const editButtons = screen.getAllByRole('button', { name: 'Chỉnh sửa' })
    await user.click(editButtons[0])
    const dialog = await screen.findByRole('dialog')

    await user.click(within(dialog).getByRole('button', { name: 'Chỉnh sửa' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Chủ đề đã được cập nhật bởi phiên khác. Danh sách vừa được tải lại.'
      )
    })
    await waitFor(() => {
      expect(getTopicsSpy.mock.calls.length).toBeGreaterThan(initialCalls)
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
