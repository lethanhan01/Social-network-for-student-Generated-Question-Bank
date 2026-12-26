import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { MobileNavDrawer } from './MobileNavDrawer'

describe('MobileNavDrawer', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('renders drawer content when open and handles close trigger', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const { rerender } = render(
      <MobileNavDrawer isOpen={false} onClose={onClose} />,
      { initialEntries: ['/feed'] }
    )

    expect(screen.queryByRole('img', { name: 'SQB HUST' })).not.toBeInTheDocument()

    rerender(<MobileNavDrawer isOpen={true} onClose={onClose} />)

    expect(await screen.findByRole('img', { name: 'SQB HUST' })).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /đóng/i }))
    expect(onClose).toHaveBeenCalled()
  })

  it('renders primary modules and secondary shortcuts inside drawer when open', async () => {
    render(<MobileNavDrawer isOpen={true} onClose={vi.fn()} />, {
      initialEntries: ['/feed'],
    })

    expect(
      await screen.findByRole('link', { name: /mạng xã hội học tập/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /tổng quan học tập/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /luyện đề thi/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /cài đặt hệ thống/i })).toBeInTheDocument()
  })
})
