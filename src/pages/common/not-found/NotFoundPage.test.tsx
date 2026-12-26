import { describe, expect, it, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen } from '@test-utils'
import NotFoundPage from './NotFoundPage'
import { useAuthStore } from '@/stores/authStore'

describe('NotFoundPage', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth()
  })

  it('renders 404 heading, links unauthenticated users to /login, and passes a11y', async () => {
    const { container } = render(<NotFoundPage />, {
      initialEntries: ['/unknown-route'],
    })

    expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument()
    const backLink = screen.getByRole('link')
    expect(backLink).toHaveAttribute('href', '/login')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('links authenticated students to /feed', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        user_id: 10,
        username: 'student',
        role: 'STUDENT',
        roles: ['STUDENT'],
        fullName: 'Student',
        email: 's@sis.hust.edu.vn',
      },
    })

    render(<NotFoundPage />, { initialEntries: ['/unknown-route'] })
    expect(screen.getByRole('link')).toHaveAttribute('href', '/feed')
  })
})
