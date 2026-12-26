import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { chatService } from '@/services/chat.service'
import { toast } from '@/lib/toast'
import { GroupInvitationsModal } from './GroupInvitationsModal'

describe('GroupInvitationsModal', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders invitations list and supports Load More cursor pagination', async () => {
    const user = userEvent.setup()
    const getInvitationsSpy = vi
      .spyOn(chatService, 'getGroupInvitations')
      .mockResolvedValueOnce({
        items: [
          {
            invitation_id: 101,
            group_name: 'Nhóm Giải Tích 1',
            inviter_name: 'Nguyễn Văn A',
            expires_at: '2026-12-30T10:00:00Z',
          },
        ],
        pagination: { has_next: true, after: 101 },
      })
      .mockResolvedValueOnce({
        items: [
          {
            invitation_id: 102,
            group_name: 'Nhóm Lập Trình Web',
            inviter_name: 'Trần Thị B',
            expires_at: '2026-12-31T10:00:00Z',
          },
        ],
        pagination: { has_next: false },
      })

    render(
      <GroupInvitationsModal opened={true} onClose={vi.fn()} onAccepted={vi.fn()} />
    )

    expect(await screen.findByText('Nhóm Giải Tích 1')).toBeInTheDocument()
    expect(screen.getByText('Được mời bởi Nguyễn Văn A')).toBeInTheDocument()

    const loadMoreBtn = screen.getByRole('button', { name: 'Tải thêm lời mời' })
    await user.click(loadMoreBtn)

    expect(await screen.findByText('Nhóm Lập Trình Web')).toBeInTheDocument()
    expect(screen.getByText('Nhóm Giải Tích 1')).toBeInTheDocument()
    expect(getInvitationsSpy).toHaveBeenNthCalledWith(
      2,
      { after: 101, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
  })

  it('accepts invitation, shows success toast, closes modal, and calls onAccepted with conversationId', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onAccepted = vi.fn()
    const toastSuccessSpy = vi.spyOn(toast, 'success')

    vi.spyOn(chatService, 'getGroupInvitations').mockResolvedValue({
      items: [
        {
          invitation_id: 201,
          group_name: 'Nhóm IT4409',
          inviter_name: 'Lê Minh',
          expires_at: '2026-12-30T12:00:00Z',
        },
      ],
      pagination: { has_next: false },
    })
    const acceptSpy = vi.spyOn(chatService, 'acceptGroupInvitation').mockResolvedValue(888)

    render(
      <GroupInvitationsModal opened={true} onClose={onClose} onAccepted={onAccepted} />
    )

    expect(await screen.findByText('Nhóm IT4409')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chấp nhận' }))

    await waitFor(() => expect(acceptSpy).toHaveBeenCalledWith(201))
    expect(toastSuccessSpy).toHaveBeenCalledWith('Đã tham gia nhóm thành công')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onAccepted).toHaveBeenCalledWith(888)
  })

  it('declines invitation and shows success toast', async () => {
    const user = userEvent.setup()
    const toastSuccessSpy = vi.spyOn(toast, 'success')

    vi.spyOn(chatService, 'getGroupInvitations').mockResolvedValue({
      items: [
        {
          invitation_id: 301,
          group_name: 'Nhóm Vật Lý',
          inviter_name: 'Phạm Hùng',
          expires_at: '2026-12-30T12:00:00Z',
        },
      ],
      pagination: { has_next: false },
    })
    const declineSpy = vi.spyOn(chatService, 'declineGroupInvitation').mockResolvedValue(undefined)

    render(
      <GroupInvitationsModal opened={true} onClose={vi.fn()} onAccepted={vi.fn()} />
    )

    expect(await screen.findByText('Nhóm Vật Lý')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Từ chối' }))

    await waitFor(() => expect(declineSpy).toHaveBeenCalledWith(301))
    expect(toastSuccessSpy).toHaveBeenCalledWith('Đã từ chối lời mời vào nhóm')
  })

  it('shows toast error and invalidates invitations query on 410 expired error', async () => {
    const user = userEvent.setup()
    const toastErrorSpy = vi.spyOn(toast, 'error')

    const getInvitationsSpy = vi
      .spyOn(chatService, 'getGroupInvitations')
      .mockResolvedValueOnce({
        items: [
          {
            invitation_id: 401,
            group_name: 'Nhóm Đã Hết Hạn',
            inviter_name: 'Hoàng Lan',
            expires_at: '2026-12-20T12:00:00Z',
          },
        ],
        pagination: { has_next: false },
      })
      .mockResolvedValueOnce({
        items: [],
        pagination: { has_next: false },
      })

    vi.spyOn(chatService, 'acceptGroupInvitation').mockRejectedValue({
      response: { status: 410, data: { message: 'Lời mời đã hết hạn' } },
    })

    render(
      <GroupInvitationsModal opened={true} onClose={vi.fn()} onAccepted={vi.fn()} />
    )

    expect(await screen.findByText('Nhóm Đã Hết Hạn')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chấp nhận' }))

    await waitFor(() => expect(toastErrorSpy).toHaveBeenCalled())
    await waitFor(() => expect(getInvitationsSpy).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Bạn chưa có lời mời tham gia nhóm nào.')).toBeInTheDocument()
  })

  it('has zero axe accessibility violations', async () => {
    vi.spyOn(chatService, 'getGroupInvitations').mockResolvedValue({
      items: [
        {
          invitation_id: 501,
          group_name: 'Nhóm Học Tập A11y',
          inviter_name: 'Minh Anh',
          expires_at: '2026-12-30T10:00:00Z',
        },
      ],
      pagination: { has_next: false },
    })

    const { container } = render(
      <GroupInvitationsModal opened={true} onClose={vi.fn()} onAccepted={vi.fn()} />
    )

    expect(await screen.findByText('Nhóm Học Tập A11y')).toBeInTheDocument()
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })
})
