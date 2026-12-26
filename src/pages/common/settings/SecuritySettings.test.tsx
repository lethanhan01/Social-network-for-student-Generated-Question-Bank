import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { AxiosError, AxiosHeaders } from 'axios'
import { render, screen, userEvent, waitFor } from '@test-utils'
import i18n from '@/lib/i18n'
import { authService } from '@/services/auth.service'
import { userService } from '@/services/user.service'
import { useAuthStore } from '@/stores/authStore'
import { SecuritySettings } from './SecuritySettings'

vi.mock('@/services/user.service', () => ({
  userService: {
    getMyProfile: vi.fn(),
    getAccountDeletionStatus: vi.fn(),
    deleteMyProfile: vi.fn(),
    cancelAccountDeletion: vi.fn(),
  },
}))

vi.mock('@/services/auth.service', () => ({
  authService: {
    changePassword: vi.fn(),
    requestEmailVerification: vi.fn(),
    confirmEmailVerification: vi.fn(),
  },
}))

function createNotFoundError(): AxiosError {
  return new AxiosError(
    'Not Found',
    'ERR_BAD_REQUEST',
    undefined,
    undefined,
    {
      status: 404,
      statusText: 'Not Found',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { message: 'No pending deletion' },
    }
  )
}

describe('SecuritySettings', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('vi')

    useAuthStore.setState({
      user: {
        user_id: 100,
        email: 'student@sis.hust.edu.vn',
        fullName: 'Nguyễn Văn An',
        role: 'STUDENT',
        roles: ['STUDENT'],
      },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })

    vi.mocked(userService.getMyProfile).mockResolvedValue({
      user_id: 100,
      email: 'student@sis.hust.edu.vn',
      full_name: 'Nguyễn Văn An',
      verified: false,
    })
    vi.mocked(userService.getAccountDeletionStatus).mockRejectedValue(
      createNotFoundError()
    )
    vi.mocked(authService.requestEmailVerification).mockResolvedValue(undefined)
    vi.mocked(authService.confirmEmailVerification).mockResolvedValue(undefined)
  })

  it('displays verified badge and email when profile.verified is true', async () => {
    vi.mocked(userService.getMyProfile).mockResolvedValue({
      user_id: 100,
      email: 'verified@sis.hust.edu.vn',
      full_name: 'Nguyễn Văn An',
      verified: true,
    })

    render(<SecuritySettings />)

    expect(await screen.findByText('Đã xác thực')).toBeInTheDocument()
    expect(screen.getByText('verified@sis.hust.edu.vn')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /gửi mã xác thực/i })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText(/mã xác thực otp/i)
    ).not.toBeInTheDocument()
  })

  it('sends verification code with cooldown, validates invalid OTP, and submits valid 6-digit OTP', async () => {
    const user = userEvent.setup()
    render(<SecuritySettings />)

    expect(await screen.findByText('student@sis.hust.edu.vn')).toBeInTheDocument()
    expect(screen.getByText('Chưa xác thực')).toBeInTheDocument()

    const otpInput = screen.getByLabelText(/mã xác thực otp/i)
    expect(otpInput).toBeInTheDocument()

    const sendButton = screen.getByRole('button', {
      name: /gửi mã xác thực/i,
    })
    await user.click(sendButton)

    await waitFor(() => {
      expect(authService.requestEmailVerification).toHaveBeenCalledTimes(1)
    })

    const cooldownButton = await screen.findByRole('button', {
      name: /gửi lại mã \(\d+s\)/i,
    })
    expect(cooldownButton).toBeDisabled()

    await user.type(otpInput, '123')
    await user.click(screen.getByRole('button', { name: /xác nhận email/i }))

    expect(
      await screen.findByText(/vui lòng nhập đúng mã otp gồm 6 chữ số/i)
    ).toBeInTheDocument()
    expect(authService.confirmEmailVerification).not.toHaveBeenCalled()

    await user.clear(otpInput)
    await user.type(otpInput, '654321')
    await user.click(screen.getByRole('button', { name: /xác nhận email/i }))

    await waitFor(() => {
      expect(authService.confirmEmailVerification).toHaveBeenCalledWith({
        verify_code: '654321',
      })
    })
  })

  it('requires acknowledgement to request account deletion, displays scheduled banner, and allows cancellation', async () => {
    const user = userEvent.setup()
    vi.mocked(userService.deleteMyProfile).mockResolvedValue({
      scheduled_for: '2026-07-15T10:00:00Z',
      can_cancel: true,
    })
    vi.mocked(userService.cancelAccountDeletion).mockResolvedValue({})

    render(<SecuritySettings />)

    const requestButton = await screen.findByRole('button', {
      name: /yêu cầu xóa tài khoản/i,
    })
    await user.click(requestButton)

    expect(
      await screen.findByRole('dialog', {
        name: /xác nhận yêu cầu xóa tài khoản/i,
      })
    ).toBeInTheDocument()

    const confirmButton = screen.getByRole('button', {
      name: /xác nhận xóa tài khoản/i,
    })
    expect(confirmButton).toBeDisabled()

    const ackCheckbox = screen.getByRole('checkbox', {
      name: /tôi hiểu rằng tài khoản và dữ liệu của tôi sẽ bị xóa/i,
    })
    await user.click(ackCheckbox)
    expect(confirmButton).toBeEnabled()

    await user.click(confirmButton)

    await waitFor(() => {
      expect(userService.deleteMyProfile).toHaveBeenCalledTimes(1)
    })
    expect(useAuthStore.getState().isAuthenticated).toBe(true)

    expect(
      await screen.findByText(/tài khoản của bạn được lên lịch xóa vào/i)
    ).toBeInTheDocument()

    const cancelButton = screen.getByRole('button', {
      name: /hủy yêu cầu xóa/i,
    })
    await user.click(cancelButton)

    await waitFor(() => {
      expect(userService.cancelAccountDeletion).toHaveBeenCalledTimes(1)
    })
    expect(
      await screen.findByRole('button', { name: /yêu cầu xóa tài khoản/i })
    ).toBeInTheDocument()
  })

  it('passes accessibility audit with no violations', async () => {
    const { container } = render(<SecuritySettings />)

    expect(await screen.findByText('student@sis.hust.edu.vn')).toBeInTheDocument()
    expect(screen.getByText('Chưa xác thực')).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: /yêu cầu xóa tài khoản/i })
    ).toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })
})
