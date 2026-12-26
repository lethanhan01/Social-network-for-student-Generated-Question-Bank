import { describe, expect, it, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import DashboardPage from './DashboardPage'

describe('DashboardPage', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        userId: '1',
        email: 'an.lt@sis.hust.edu.vn',
        fullName: 'Lê Thành An',
        role: 'STUDENT',
        roles: ['STUDENT'],
      },
      isAuthenticated: true,
    })
  })

  it('renders welcome banner, stats grid, recent exams table, and passes a11y', async () => {
    const { container } = render(<DashboardPage />, { initialEntries: ['/student/dashboard'] })

    expect(
      screen.getByRole('heading', { level: 1, name: /Xin chào, Lê Thành An!/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Đóng góp đề thi/i })).toHaveAttribute(
      'href',
      '/student/proposals'
    )
    expect(screen.getByText('Đề thi cuối kỳ Giải tích 1 (K68)')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
