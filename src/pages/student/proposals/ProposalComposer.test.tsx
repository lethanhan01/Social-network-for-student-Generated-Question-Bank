import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { sessionService } from '@/services/session.service'
import i18n from '@/lib/i18n'
import { ProposalComposer } from './ProposalComposer'

describe('Proposal submission', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
    vi.spyOn(sessionService, 'getMyEnrolledCourseClasses').mockResolvedValue([
      {
        course_class_id: 101,
        subject_id: 1,
        subject_code: 'IT',
        subject_name: 'Course',
        class_code: '123',
        semester_name: '20261',
        can_propose: true,
      },
      {
        course_class_id: 102,
        subject_id: 1,
        subject_code: 'IT',
        subject_name: 'Course',
        class_code: '456',
        semester_name: '20261',
        can_propose: true,
      },
    ])
  })

  it('does not allow submitting proposals to historical classes', async () => {
    const send = vi.spyOn(sessionService, 'proposeSession')
    vi.mocked(sessionService.getMyEnrolledCourseClasses).mockResolvedValue([
      { course_class_id: 201, subject_id: 1, can_propose: false, active_semester: false },
    ])
    render(<ProposalComposer onClose={vi.fn()} />)
    expect(
      await screen.findByText('Bạn chưa có lớp học phần được phép gửi đề xuất trong học kỳ hiện tại.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gửi đề xuất' })).not.toBeInTheDocument()
    expect(send).not.toHaveBeenCalled()
  })

  it('selects a subject and submits the chosen correct answer across the 3-step stepper', async () => {
    const send = vi.spyOn(sessionService, 'proposeSession').mockResolvedValue({ session_id: 99 })
    const close = vi.fn()
    const user = userEvent.setup()
    render(<ProposalComposer onClose={close} />)

    // Step 1: Course class & session title
    const select = await screen.findByRole('combobox', { name: /Lớp học phần/ })
    await user.click(select)
    await user.click(await screen.findByRole('option', { name: 'IT · Course · 123 · 20261' }))
    await user.type(screen.getByLabelText(/Tiêu đề phiên/), 'My proposal')
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))

    // Step 2: Draft question
    await user.type(await screen.findByLabelText(/Nội dung câu hỏi/), 'A question')
    for (const key of ['A', 'B', 'C', 'D']) {
      await user.type(screen.getByLabelText(new RegExp(`Phương án ${key}`)), `Option ${key}`)
    }
    await user.click(screen.getByRole('radio', { name: 'B' }))
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))

    // Step 3: Review & submit
    await user.click(await screen.findByRole('button', { name: 'Gửi đề xuất' }))

    expect(close).toHaveBeenCalledOnce()
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        course_class_id: 101,
        questions: [
          expect.objectContaining({
            options: [
              { key: 'A', text: 'Option A', is_correct: false },
              { key: 'B', text: 'Option B', is_correct: true },
              { key: 'C', text: 'Option C', is_correct: false },
              { key: 'D', text: 'Option D', is_correct: false },
            ],
          }),
        ],
      })
    )
    expect(send.mock.calls[0][0]).not.toHaveProperty('subject_id')
  }, 15000)

  it('preserves the draft and keeps the dialog open if the server rejects submission', async () => {
    vi.spyOn(sessionService, 'proposeSession').mockRejectedValue(new Error('Unavailable'))
    const close = vi.fn()
    const user = userEvent.setup()
    vi.mocked(sessionService.getMyEnrolledCourseClasses).mockResolvedValue([
      {
        course_class_id: 101,
        subject_id: 1,
        subject_code: 'IT',
        subject_name: 'Course',
        can_propose: true,
      },
    ])
    render(<ProposalComposer subjectId={1} onClose={close} />)

    await user.type(await screen.findByLabelText(/Tiêu đề phiên/), 'My proposal')
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))

    await user.type(await screen.findByLabelText(/Nội dung câu hỏi/), 'A question')
    for (const key of ['A', 'B', 'C', 'D']) {
      await user.type(screen.getByLabelText(new RegExp(`Phương án ${key}`)), `Option ${key}`)
    }
    await user.click(screen.getByRole('button', { name: 'Tiếp theo' }))
    await user.click(await screen.findByRole('button', { name: 'Gửi đề xuất' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(close).not.toHaveBeenCalled()

    // Navigate back to verify draft values are preserved
    await user.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(screen.getByLabelText(/Nội dung câu hỏi/)).toHaveValue('A question')
    await user.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(screen.getByLabelText(/Tiêu đề phiên/)).toHaveValue('My proposal')
  }, 15000)
})
