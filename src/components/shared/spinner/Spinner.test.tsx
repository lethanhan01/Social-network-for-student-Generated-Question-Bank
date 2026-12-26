import { describe, expect, it } from 'vitest'
import { render, screen } from '@test-utils'
import { Spinner, PageLoader, FullScreenLoader } from './Spinner'

describe('Spinner components', () => {
  it('renders inline Spinner as Mantine Loader with aria-hidden', () => {
    const { container } = render(<Spinner />)
    const loader = container.querySelector('.mantine-Loader-root')

    expect(loader).toBeInTheDocument()
    expect(loader).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders Spinner with custom size and custom className', () => {
    const { container } = render(
      <Spinner size={40} className="custom-spinner-class" />
    )
    const loader = container.querySelector('.mantine-Loader-root')

    expect(loader).toHaveClass('custom-spinner-class')
  })

  it('renders PageLoader inside an accessible output element with localized label', () => {
    render(<PageLoader minHeight="50vh" className="test-loader-class" />)

    const output = screen.getByRole('status')
    expect(output).toBeInTheDocument()
    expect(output).toHaveClass('test-loader-class')
  })

  it('renders FullScreenLoader inside full-screen output container', () => {
    render(<FullScreenLoader />)

    const output = screen.getByRole('status')
    expect(output).toBeInTheDocument()
  })
})
