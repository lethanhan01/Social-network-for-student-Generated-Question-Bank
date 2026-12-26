import { Button, Title } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import {
  NotificationAlert,
  NotificationPanel,
  NotificationToast,
} from './NotificationUI'

describe('NotificationUI', () => {
  it('renders a success toast with optional icon, action, and close control', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <NotificationToast
        tone="success"
        message="Payment complete"
        icon={<IconCheck data-testid="toast-icon" size={16} />}
        action={<Button size="xs">View</Button>}
        onClose={onClose}
      />
    )

    const toastEl = screen.getByRole('status')
    expect(toastEl).toHaveAttribute('data-tone', 'success')
    expect(screen.getByText('Payment complete')).toBeVisible()
    expect(screen.getByTestId('toast-icon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View' })).toBeVisible()

    const closeBtn = toastEl.querySelector('button.mantine-Notification-closeButton')
    expect(closeBtn).toBeInTheDocument()
    await user.click(closeBtn as Element)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses alert semantics for danger alerts', () => {
    render(<NotificationAlert tone="danger" title="Failed" message="Try again" />)

    const alert = screen.getByRole('alert')
    expect(alert).toHaveAttribute('data-tone', 'danger')
    expect(screen.getByText('Failed')).toBeVisible()
    expect(screen.getByText('Try again')).toBeVisible()
  })

  it('renders a labelled notification panel surface', () => {
    render(
      <NotificationPanel titleId="panel-title">
        <Title order={2} id="panel-title">
          Notifications
        </Title>
      </NotificationPanel>
    )

    expect(
      screen.getByRole('region', { name: 'Notifications' })
    ).toBeInTheDocument()
  })
})
