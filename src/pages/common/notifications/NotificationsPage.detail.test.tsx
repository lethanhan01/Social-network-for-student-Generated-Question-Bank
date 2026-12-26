import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { axe } from 'jest-axe'
import { Text } from '@mantine/core'
import { render, screen, userEvent, waitFor } from '@test-utils'
import i18n from '@/lib/i18n'
import { notificationService } from '@/services/notification.service'
import { useAuthStore } from '@/stores/authStore'
import type { NotificationDto } from '@/types'
import NotificationsPage from './NotificationsPage'

const POST_NOTIFICATION: NotificationDto = {
  notification_id: 101,
  type: 'NEW_COMMENT',
  title: 'Bình luận mới trên bài viết',
  body: 'Nguyễn An vừa bình luận bài viết của bạn',
  created_at: '2026-12-20T09:00:00Z',
  actor: { user_id: 5, full_name: 'Nguyễn An' },
  target: { type: 'POST', target_id: 10 },
}

const RECAP_NOTIFICATION: NotificationDto = {
  notification_id: 202,
  type: 'GAME5_SEMESTER_RECAP',
  title: 'Tổng kết câu hỏi được xác nhận',
  body: 'Bạn đã có câu hỏi được xác nhận trong học kỳ.',
  created_at: '2026-12-21T08:30:00Z',
  read_at: '2026-12-21T09:00:00Z',
  actor: { user_id: 9, full_name: 'Hệ thống SQB' },
  metadata: {
    confirmed_questions: [
      {
        question_id: 501,
        subject_name: 'Cấu trúc dữ liệu & Giải thuật',
        question_snippet: 'Độ phức tạp thời gian của thuật toán QuickSort?',
        points: 15,
      },
    ],
  },
}

describe('NotificationsPage detail modal & navigation', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')

    useAuthStore.setState({
      user: {
        user_id: 1,
        fullName: 'Sinh viên A',
        role: 'STUDENT',
        roles: ['STUDENT'],
      },
      token: 'test-token',
      isAuthenticated: true,
    })

    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [POST_NOTIFICATION, RECAP_NOTIFICATION],
    })
    vi.spyOn(notificationService, 'markAsRead').mockResolvedValue(undefined)
  })

  it('navigates to /posts/10 when clicking a row with POST target and passes axe', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <Routes>
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/posts/:id" element={<Text>Post Detail Target 10</Text>} />
      </Routes>,
      { initialEntries: ['/notifications'] }
    )

    const postRowTitle = await screen.findByText('Bình luận mới trên bài viết')
    expect(await axe(container)).toHaveNoViolations()

    await user.click(postRowTitle)

    expect(await screen.findByText('Post Detail Target 10')).toBeInTheDocument()
    expect(notificationService.markAsRead).toHaveBeenCalledWith(101)
  })

  it('opens detail modal calling getNotificationDetail and renders confirmed_questions when row has no target', async () => {
    const detailSpy = vi
      .spyOn(notificationService, 'getNotificationDetail')
      .mockResolvedValue(RECAP_NOTIFICATION)

    const user = userEvent.setup()
    render(
      <Routes>
        <Route path="/notifications" element={<NotificationsPage />} />
      </Routes>,
      { initialEntries: ['/notifications'] }
    )

    const recapRowTitle = await screen.findByText(
      'Tổng kết câu hỏi được xác nhận'
    )
    await user.click(recapRowTitle)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(detailSpy).toHaveBeenCalledWith(202, expect.any(Object))
    expect(
      await screen.findByText('Câu hỏi đã được xác nhận')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Cấu trúc dữ liệu & Giải thuật')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Độ phức tạp thời gian của thuật toán QuickSort?')
    ).toBeInTheDocument()
    expect(screen.getByText('+15 điểm')).toBeInTheDocument()

    const modalBody = dialog.querySelector('.mantine-Modal-body')
    expect(modalBody).not.toBeNull()
    expect(await axe(modalBody as HTMLElement)).toHaveNoViolations()
  })

  it('opens detail modal without navigating when clicking detail icon on a POST row, then navigates on Go to target', async () => {
    const detailSpy = vi
      .spyOn(notificationService, 'getNotificationDetail')
      .mockResolvedValue(POST_NOTIFICATION)

    const user = userEvent.setup()
    render(
      <Routes>
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/posts/:id" element={<Text>Post Detail Target 10</Text>} />
      </Routes>,
      { initialEntries: ['/notifications'] }
    )

    await screen.findByText('Bình luận mới trên bài viết')
    const detailButtons = screen.getAllByRole('button', {
      name: 'Xem chi tiết thông báo',
    })
    await user.click(detailButtons[0])

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(detailSpy).toHaveBeenCalledWith(101, expect.any(Object))
    expect(screen.queryByText('Post Detail Target 10')).not.toBeInTheDocument()

    const goToTargetBtn = await screen.findByRole('button', {
      name: 'Đi tới nội dung',
    })
    await user.click(goToTargetBtn)

    await waitFor(() => {
      expect(screen.getByText('Post Detail Target 10')).toBeInTheDocument()
    })
  })
})
