import { describe, it, expect, vi } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { CreatePostModal } from './CreatePostModal'
import type { SubjectResponse } from '@/types'

const mockSubjects: SubjectResponse[] = [
  { subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' },
  { subject_id: 2, code: 'MI1110', name: 'Giải tích 1' },
]

describe('CreatePostModal Component', () => {
  it('renders modal with form inputs when open', () => {
    render(
      <CreatePostModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} subjects={mockSubjects} />
    )

    expect(screen.getByRole('heading', { name: /Tạo bài viết thảo luận mới/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/Nội dung bài viết/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Đăng bài viết/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Hủy$/ })).toBeInTheDocument()
  })

  it('displays validation error if content is empty on submit', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn()
    render(
      <CreatePostModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        subjects={mockSubjects}
      />
    )

    const submitBtn = screen.getByRole('button', { name: /Đăng bài viết/i })
    await user.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Vui lòng nhập nội dung hoặc thêm tệp đính kèm/i
      )
      expect(handleSubmit).not.toHaveBeenCalled()
    })
  })

  it('submits form with valid content', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn().mockResolvedValue({})
    const handleClose = vi.fn()

    render(
      <CreatePostModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        subjects={mockSubjects}
      />
    )

    const textarea = screen.getByLabelText(/Nội dung bài viết/i)
    await user.type(textarea, 'Bài tập tuần này khó quá, có ai làm xong chưa?')

    const submitBtn = screen.getByRole('button', { name: /Đăng bài viết/i })
    await user.click(submitBtn)

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Bài tập tuần này khó quá, có ai làm xong chưa?',
          visibility: 'PUBLIC',
          post_type: 'SOCIAL_POST',
        })
      )
      expect(handleSubmit.mock.calls[0][0]).not.toHaveProperty('subject_id')
      expect(handleClose).toHaveBeenCalled()
    })
  })

  it('hides subject selector for STUDENT and omits subject_id from payload', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn().mockResolvedValue({})

    render(
      <CreatePostModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        subjects={mockSubjects}
        authorRole="STUDENT"
      />
    )

    expect(screen.queryByRole('combobox', { name: /Loại bài viết/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: /Chọn học phần/i })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/Nội dung bài viết/i), 'Câu hỏi từ sinh viên')
    await user.click(screen.getByRole('button', { name: /Đăng bài viết/i }))

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        content: 'Câu hỏi từ sinh viên',
        visibility: 'PUBLIC',
        post_type: 'SOCIAL_POST',
      })
      expect(handleSubmit.mock.calls[0][0]).not.toHaveProperty('subject_id')
    })
  })

  it('shows subject selector for LECTURER only when postType is LEARNING_VIDEO and clears it when switching back to SOCIAL_POST', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn().mockResolvedValue({})

    render(
      <CreatePostModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    expect(screen.queryByRole('combobox', { name: /Chọn học phần/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: /Loại bài viết/i }))
    await user.click(await screen.findByRole('option', { name: /Video bài giảng/i }))

    const subjectSelect = screen.getByRole('combobox', { name: /Chọn học phần/i })
    expect(subjectSelect).toBeInTheDocument()
    await user.click(subjectSelect)
    await user.click(await screen.findByRole('option', { name: 'IT4409 · Công nghệ Web' }))

    await user.click(screen.getByRole('combobox', { name: /Loại bài viết/i }))
    await user.click(await screen.findByRole('option', { name: /Hỏi bài tập/i }))

    expect(screen.queryByRole('combobox', { name: /Chọn học phần/i })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/Nội dung bài viết/i), 'Thông báo thảo luận')
    await user.click(screen.getByRole('button', { name: /Đăng bài viết/i }))

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        content: 'Thông báo thảo luận',
        visibility: 'PUBLIC',
        post_type: 'SOCIAL_POST',
      })
      expect(handleSubmit.mock.calls[0][0]).not.toHaveProperty('subject_id')
    })
  })
})
