import { describe, expect, it } from 'vitest'
import { axe } from 'jest-axe'
import { Button, Stack, useMantineColorScheme } from '@mantine/core'
import { render, screen, userEvent } from '@test-utils'
import logoLightSvg from '@/assets/logo-light.svg'
import logoDarkSvg from '@/assets/logo-dark.svg'
import { BrandLogo } from './BrandLogo'

function BrandLogoThemeHarness() {
  const { setColorScheme } = useMantineColorScheme()

  return (
    <Stack>
      <BrandLogo />
      <Button type="button" onClick={() => setColorScheme('dark')}>
        Switch to dark
      </Button>
      <Button type="button" onClick={() => setColorScheme('light')}>
        Switch to light
      </Button>
    </Stack>
  )
}

describe('BrandLogo', () => {
  it('renders light logo by default with accessible alt text and zero axe violations', async () => {
    const { container } = render(<BrandLogo />)

    const img = screen.getByRole('img', { name: 'SQB HUST' })
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', logoLightSvg)

    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('switches between dark and light SVG assets when Mantine color scheme changes', async () => {
    const user = userEvent.setup()
    render(<BrandLogoThemeHarness />)

    const img = screen.getByRole('img', { name: 'SQB HUST' })
    expect(img).toHaveAttribute('src', logoLightSvg)

    await user.click(screen.getByRole('button', { name: 'Switch to dark' }))
    expect(img).toHaveAttribute('src', logoDarkSvg)

    await user.click(screen.getByRole('button', { name: 'Switch to light' }))
    expect(img).toHaveAttribute('src', logoLightSvg)
  })
})
