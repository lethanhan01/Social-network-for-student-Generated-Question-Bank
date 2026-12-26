import { Title } from '@mantine/core'
import { within } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import DashboardLayout from './DashboardLayout'

describe('DashboardLayout — Mantine AppShell & Responsive Navigation', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  function renderLayout() {
    return render(
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Title order={1}>Trang tổng quan</Title>} />
        </Route>
      </Routes>,
      { initialEntries: ['/dashboard'] }
    )
  }

  it('renders Mantine AppShell header, skip link, main content, and mobile BottomNavBar', () => {
    renderLayout()

    expect(
      screen.getByRole('link', { name: /chuyển đến nội dung chính/i })
    ).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    expect(screen.getByRole('heading', { name: 'Trang tổng quan' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /điều hướng di động/i })).toBeInTheDocument()
  })

  it('toggles MobileNavDrawer via Topbar burger button', async () => {
    const user = userEvent.setup()
    renderLayout()

    const toggleBtn = screen.getByRole('button', { name: /mở menu/i })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(toggleBtn)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /đóng/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
