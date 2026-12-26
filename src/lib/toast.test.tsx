import { notifications } from '@mantine/notifications'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { toast } from './toast'

describe('toast', () => {
  beforeEach(() => {
    notifications.clean()
  })

  it('shows a Mantine notification with action and dismisses it when clicked', async () => {
    const user = userEvent.setup()
    const retry = vi.fn()
    const hideSpy = vi.spyOn(notifications, 'hide')

    render(<></>)

    const id = toast.error(
      'Không thể cập nhật phản hồi vì máy chủ đang tạm thời không phản hồi.',
      {
        id: 'toast-error-1',
        action: { label: 'Thử lại', onClick: retry },
      }
    )

    expect(id).toBe('toast-error-1')
    expect(
      await screen.findByText(/Không thể cập nhật phản hồi/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(retry).toHaveBeenCalledTimes(1)
    expect(hideSpy).toHaveBeenCalledWith('toast-error-1')

    hideSpy.mockRestore()
  })

  it('renders title and description when description option is provided', async () => {
    render(<></>)

    toast.success('Đăng nhập thành công!', {
      id: 'toast-login-1',
      description: 'Chào mừng trở lại',
    })

    expect(await screen.findByText('Đăng nhập thành công!')).toBeInTheDocument()
    expect(await screen.findByText('Chào mừng trở lại')).toBeInTheDocument()
  })
})
