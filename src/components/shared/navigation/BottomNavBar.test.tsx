import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { BottomNavBar } from './BottomNavBar'

describe('BottomNavBar', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('renders mobile navigation bar with 5 accessible icon links', () => {
    render(<BottomNavBar />, { initialEntries: ['/feed'] })

    const nav = screen.getByRole('navigation', { name: /điều hướng di động/i })
    expect(nav).toBeInTheDocument()

    const feedLink = screen.getByRole('link', { name: /mạng xã hội học tập/i })
    expect(feedLink).toHaveAttribute('href', '/feed')
    expect(feedLink).toHaveAttribute('aria-current', 'page')
    expect(feedLink).toHaveAttribute('data-active', 'true')
    expect(feedLink.textContent).toBe('')

    expect(screen.getByRole('link', { name: /bạn bè & kết nối/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ngân hàng câu hỏi/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /đấu trường minigame/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /cửa hàng & túi đồ/i })).toBeInTheDocument()
  })
})
