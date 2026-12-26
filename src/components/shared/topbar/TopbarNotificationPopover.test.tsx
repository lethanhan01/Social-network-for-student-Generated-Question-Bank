import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Text } from '@mantine/core'
import { Route, Routes } from 'react-router-dom'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { notificationService } from '@/services/notification.service'
import { toast } from '@/lib/toast'
import i18n from '@/lib/i18n'
import { TopbarNotificationPopover } from './TopbarNotificationPopover'

function renderWithRoutes(initialPath = '/feed') {
  return render(
    <>
      <TopbarNotificationPopover />
      <Routes>
        <Route path="/feed" element={<Text>Feed Route</Text>} />
        <Route path="/posts/:id" element={<Text>Post Detail Route</Text>} />
        <Route path="/notifications" element={<Text>Notifications Route</Text>} />
      </Routes>
    </>,
    { initialEntries: [initialPath] }
  )
}

describe('TopbarNotificationPopover', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('displays unread badge count, caps at 99+, and falls back to item count when unread_count is missing', async () => {
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [
        { notification_id: 1, title: 'N1', created_at: new Date().toISOString() },
      ],
      unread_count: 3,
    })

    const { unmount } = render(<TopbarNotificationPopover />, {
      initialEntries: ['/feed'],
    })

    expect(await screen.findByText('3')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /thông báo \(3 chưa đọc\)/i })
    ).toBeInTheDocument()
    unmount()

    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [],
      unread_count: 120,
    })
    const capRender = render(<TopbarNotificationPopover />, {
      initialEntries: ['/feed'],
    })
    expect(await screen.findByText('99+')).toBeInTheDocument()
    capRender.unmount()

    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [
        { notification_id: 1, title: 'Unread A', created_at: new Date().toISOString() },
        {
          notification_id: 2,
          title: 'Read B',
          read_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
      ],
    })
    render(<TopbarNotificationPopover />, { initialEntries: ['/feed'] })
    expect(await screen.findByText('1')).toBeInTheDocument()
  })

  it('opens popover, shows empty state, and links to /notifications', async () => {
    const user = userEvent.setup()
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [],
      unread_count: 0,
    })

    const { container } = render(<TopbarNotificationPopover />, {
      initialEntries: ['/feed'],
    })

    const trigger = screen.getByRole('button', { name: /^thông báo$/i })
    await user.click(trigger)

    expect(await screen.findByText('Chưa có thông báo')).toBeInTheDocument()
    const viewAll = screen.getByRole('link', { name: /xem tất cả/i })
    expect(viewAll).toHaveAttribute('href', '/notifications')
    expect(
      screen.getByRole('button', { name: /đánh dấu tất cả đã đọc/i })
    ).toBeDisabled()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders error state with retry button when loading fails', async () => {
    const user = userEvent.setup()
    const spy = vi
      .spyOn(notificationService, 'getNotifications')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ items: [], unread_count: 0 })

    render(<TopbarNotificationPopover />, { initialEntries: ['/feed'] })
    await user.click(screen.getByRole('button', { name: /thông báo/i }))

    expect(await screen.findByText('Không thể tải thông báo')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /thử lại/i }))

    expect(await screen.findByText('Chưa có thông báo')).toBeInTheDocument()
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it('marks unread item as read optimistically and navigates to target path', async () => {
    const user = userEvent.setup()
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [
        {
          notification_id: 10,
          title: 'Bình luận mới',
          body: 'Ai đó đã bình luận bài viết của bạn',
          created_at: new Date().toISOString(),
          target: { type: 'POST', target_id: 42 },
        },
      ],
      unread_count: 1,
    })
    const markSpy = vi
      .spyOn(notificationService, 'markAsRead')
      .mockResolvedValue(undefined)

    renderWithRoutes('/feed')
    const trigger = await screen.findByRole('button', {
      name: /thông báo \(1 chưa đọc\)/i,
    })
    await user.click(trigger)

    await user.click(await screen.findByText('Bình luận mới'))

    expect(markSpy).toHaveBeenCalledWith(10)
    expect(await screen.findByText('Post Detail Route')).toBeInTheDocument()
  })

  it('falls back to /notifications when target has no mapped route', async () => {
    const user = userEvent.setup()
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [
        {
          notification_id: 11,
          title: 'Câu hỏi được duyệt',
          created_at: new Date().toISOString(),
          target: { type: 'QUESTION', target_id: 99 },
        },
      ],
      unread_count: 1,
    })
    vi.spyOn(notificationService, 'markAsRead').mockResolvedValue(undefined)

    renderWithRoutes('/feed')
    await user.click(
      await screen.findByRole('button', { name: /thông báo \(1 chưa đọc\)/i })
    )
    await user.click(await screen.findByText('Câu hỏi được duyệt'))

    expect(await screen.findByText('Notifications Route')).toBeInTheDocument()
  })

  it('marks all notifications as read and rolls back with toast on error', async () => {
    const user = userEvent.setup()
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [
        {
          notification_id: 21,
          title: 'Thông báo A',
          created_at: new Date().toISOString(),
        },
      ],
      unread_count: 2,
    })
    const toastSpy = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const markAllSpy = vi
      .spyOn(notificationService, 'markAllAsRead')
      .mockRejectedValueOnce(new Error('Server error'))

    render(<TopbarNotificationPopover />, { initialEntries: ['/feed'] })
    await user.click(
      await screen.findByRole('button', { name: /thông báo \(2 chưa đọc\)/i })
    )
    await user.click(
      screen.getByRole('button', { name: /đánh dấu tất cả đã đọc/i })
    )

    expect(markAllSpy).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(toastSpy).toHaveBeenCalled()
    })
    expect(await screen.findByText('2')).toBeInTheDocument()
  })
})
