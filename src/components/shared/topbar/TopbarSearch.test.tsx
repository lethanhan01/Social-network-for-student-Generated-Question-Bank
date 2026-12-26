import { fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@test-utils'
import { TopbarSearch } from './TopbarSearch'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

describe('TopbarSearch', () => {
  it('renders search input with placeholder and navigates on submit', () => {
    mockNavigate.mockClear()

    render(<TopbarSearch />, { initialEntries: ['/feed'] })

    const searchInput = screen.getByRole('searchbox', { name: /^tìm kiếm$/i })
    expect(searchInput).toBeInTheDocument()

    fireEvent.change(searchInput, { target: { value: 'Giải tích 1' } })
    fireEvent.submit(searchInput.closest('form')!)

    expect(mockNavigate).toHaveBeenCalledWith('/search?q=Gi%E1%BA%A3i%20t%C3%ADch%201')
  })

  it('navigates to /search when submitted with empty string', () => {
    mockNavigate.mockClear()

    render(<TopbarSearch />, { initialEntries: ['/feed'] })

    const form = screen.getByRole('form', { name: /tìm kiếm/i })
    fireEvent.submit(form)

    expect(mockNavigate).toHaveBeenCalledWith('/search')
  })
})
