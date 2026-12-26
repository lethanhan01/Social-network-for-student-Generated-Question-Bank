import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { TopbarNav } from './TopbarNav'

describe('TopbarNav', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('renders all 5 student navigation links with accessible names and active state', () => {
    render(<TopbarNav />, { initialEntries: ['/feed'] })

    const nav = screen.getByRole('navigation', { name: /thanh điều hướng chính/i })
    expect(nav).toBeInTheDocument()

    const feedLink = screen.getByRole('link', { name: /mạng xã hội học tập/i })
    expect(feedLink).toHaveAttribute('href', '/feed')
    expect(feedLink).toHaveAttribute('aria-current', 'page')

    const friendsLink = screen.getByRole('link', { name: /bạn bè & kết nối/i })
    expect(friendsLink).toHaveAttribute('href', '/friends')
    expect(friendsLink).not.toHaveAttribute('aria-current')

    expect(screen.getByRole('link', { name: /ngân hàng câu hỏi/i })).toHaveAttribute(
      'href',
      '/student/subjects'
    )
    expect(screen.getByRole('link', { name: /đấu trường minigame/i })).toHaveAttribute(
      'href',
      '/student/gamification/minigames'
    )
    expect(screen.getByRole('link', { name: /cửa hàng & túi đồ/i })).toHaveAttribute(
      'href',
      '/student/shop'
    )
  })

  it('renders all 5 teacher navigation links when logged in as LECTURER', () => {
    useAuthStore.setState({
      user: { user_id: 2, role: 'LECTURER', roles: ['LECTURER'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })

    render(<TopbarNav />, { initialEntries: ['/teacher/dashboard'] })

    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/feed',
      '/teacher/dashboard',
      '/teacher/classes',
      '/teacher/reviews',
      '/teacher/exams',
    ])
    expect(screen.getByRole('link', { name: /mạng xã hội học tập/i })).toHaveAttribute(
      'href',
      '/feed'
    )
    expect(screen.getByRole('link', { name: /tổng quan giảng dạy/i })).toHaveAttribute(
      'href',
      '/teacher/dashboard'
    )
    expect(screen.getByRole('link', { name: /lớp học phần/i })).toHaveAttribute(
      'href',
      '/teacher/classes'
    )
    expect(screen.getByRole('link', { name: /thẩm định câu hỏi/i })).toHaveAttribute(
      'href',
      '/teacher/reviews'
    )
    expect(screen.getByRole('link', { name: /ngân hàng đề thi/i })).toHaveAttribute(
      'href',
      '/teacher/exams'
    )
  })

  it('renders nothing when unauthenticated', () => {
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      hasHydrated: true,
    })
    render(<TopbarNav />, { initialEntries: ['/feed'] })
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
