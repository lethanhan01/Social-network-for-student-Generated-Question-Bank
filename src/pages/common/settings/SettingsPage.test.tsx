import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent } from '@test-utils'
import i18n from '@/lib/i18n'
import SettingsPage from './SettingsPage'

describe('SettingsPage', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('renders Mantine Tabs, switches to security tab, and passes a11y', async () => {
    const user = userEvent.setup()
    const { container } = render(<SettingsPage />, {
      initialEntries: ['/settings'],
    })

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('tablist')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()

    const securityTab = screen.getByRole('tab', { name: /bảo mật/i })
    await user.click(securityTab)
    expect(
      await screen.findByRole('heading', { name: /đổi mật khẩu/i })
    ).toBeInTheDocument()
  })
})
