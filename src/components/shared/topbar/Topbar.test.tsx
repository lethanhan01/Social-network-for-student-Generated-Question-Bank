import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { notificationService } from '@/services/notification.service'
import { Topbar } from './Topbar'

describe('Topbar', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [],
      unread_count: 0,
    })
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('renders Mantine header with brand logo, search, navigation, and user menu', () => {
    render(<Topbar />, { initialEntries: ['/feed'] })

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sqb hust/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /sqb hust/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /menu người dùng/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /thông báo/i })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: /^tìm kiếm$/i })).toBeInTheDocument()
  })

  it('renders notification trigger for teacher role as well', () => {
    useAuthStore.setState({
      user: { user_id: 2, roles: ['LECTURER'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })

    render(<Topbar />, { initialEntries: ['/teacher/dashboard'] })

    expect(screen.getByRole('button', { name: /thông báo/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /tổng quan giảng dạy/i })).toBeInTheDocument()
  })

  it('renders 5 primary navigation links in TopbarNav', () => {
    render(<Topbar />, { initialEntries: ['/feed'] })

    const mainNav = screen.getByRole('navigation', { name: /thanh điều hướng chính/i })
    expect(mainNav).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /mạng xã hội học tập/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /bạn bè & kết nối/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ngân hàng câu hỏi/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /đấu trường minigame/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /cửa hàng & túi đồ/i })).toBeInTheDocument()
  })

  it('renders and toggles mobile burger button when onToggleMobileMenu is provided', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const { rerender } = render(
      <Topbar isMobileMenuOpen={false} onToggleMobileMenu={onToggle} />,
      { initialEntries: ['/feed'] }
    )

    const openBtn = screen.getByRole('button', { name: /mở menu/i })
    expect(openBtn).toHaveAttribute('aria-expanded', 'false')

    await user.click(openBtn)
    expect(onToggle).toHaveBeenCalledTimes(1)

    rerender(<Topbar isMobileMenuOpen={true} onToggleMobileMenu={onToggle} />)

    const closeBtn = screen.getByRole('button', { name: /đóng menu/i })
    expect(closeBtn).toHaveAttribute('aria-expanded', 'true')
  })
})
