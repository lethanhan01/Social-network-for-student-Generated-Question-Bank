import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen } from '@test-utils'
import { notificationService } from '@/services/notification.service'
import i18n from '@/lib/i18n'
import NotificationsPage from './NotificationsPage'

describe('NotificationsPage', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('renders empty state cleanly and passes a11y', async () => {
    vi.spyOn(notificationService, 'getNotifications').mockResolvedValue({
      items: [],
    })

    const { container } = render(<NotificationsPage />, {
      initialEntries: ['/notifications'],
    })

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(
      await screen.findByRole('link', { name: /cài đặt thông báo/i })
    ).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
