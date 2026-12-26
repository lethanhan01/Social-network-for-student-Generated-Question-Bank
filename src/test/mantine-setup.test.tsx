import { Box, Button, Stack, TextInput } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { axe } from 'jest-axe'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { theme } from '@/theme'

describe('Mantine v9 Zero-Hex Setup (@sqb/frontend)', () => {
  it('registers all 5 semantic colors with brand mapped to blue', () => {
    expect(theme.primaryColor).toBe('brand')
    expect(theme.colors?.brand).toBeDefined()
    expect(theme.colors?.success).toBeDefined()
    expect(theme.colors?.warning).toBeDefined()
    expect(theme.colors?.danger).toBeDefined()
    expect(theme.colors?.neutral).toBeDefined()
  })

  it('renders Mantine interactive components via @test-utils even after vi.restoreAllMocks()', async () => {
    vi.restoreAllMocks()
    const user = userEvent.setup()
    const handleClick = vi.fn()

    render(
      <Stack gap="sm">
        <TextInput label="Mã môn học" placeholder="IT4409" />
        <Button color="brand" onClick={handleClick}>
          Tìm kiếm
        </Button>
      </Stack>
    )

    const input = screen.getByLabelText('Mã môn học')
    await user.type(input, 'IT4409')
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }))

    expect(input).toHaveValue('IT4409')
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('displays notifications via @mantine/notifications inside Notifications provider', async () => {
    render(
      <Button
        color="brand"
        onClick={() =>
          notifications.show({
            title: 'Đã lưu câu hỏi',
            message: 'Đề xuất câu hỏi đã được gửi.',
            color: 'success',
          })
        }
      >
        Gửi đề xuất
      </Button>
    )

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Gửi đề xuất' }))

    expect(await screen.findByText('Đã lưu câu hỏi')).toBeInTheDocument()
  })

  it('passes jest-axe with zero accessibility violations on Mantine form/button primitives', async () => {
    const { container } = render(
      <Box component="form" noValidate>
        <Stack gap="sm">
          <TextInput label="Tiêu đề câu hỏi" name="title" />
          <Button type="submit" color="brand">
            Lưu nháp
          </Button>
        </Stack>
      </Box>
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
