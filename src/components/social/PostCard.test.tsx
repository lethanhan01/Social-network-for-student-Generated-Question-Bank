import { describe, it, expect, vi } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { PostCard } from './PostCard'
import type { PostResponseDto } from '@/types'
import { reactionService } from '@/services/reaction.service'

vi.mock('@/services/reaction.service', () => ({
  reactionService: { toggleReact: vi.fn() },
}))

const mockPost: PostResponseDto = {
  post_id: 101,
  content: 'Thảo luận câu hỏi tích phân suy rộng giải tích 1',
  subject_code: 'MI1110',
  react_count: 5,
  comment_count: 2,
  reacted_by_me: false,
  author: {
    user_id: 235,
    full_name: 'Lê Thành An',
  },
  lecturer_note:
    'Lưu ý xét tính hội tụ của hàm số dưới dấu tích phân tại điểm kỳ dị.',
}

describe('PostCard Component', () => {
  it('toggles like on and off directly without a reaction picker menu', async () => {
    const toggle = vi
      .fn()
      .mockResolvedValueOnce({ my_reaction: 'LIKE', total_count: 6 })
      .mockResolvedValueOnce({ my_reaction: undefined, total_count: 5 })
    const user = userEvent.setup()
    render(<PostCard post={mockPost} onToggleReact={toggle} />, {
      initialEntries: ['/feed'],
    })

    expect(
      screen.queryByRole('button', { name: /Chọn cảm xúc khác/i })
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Thích' }))
    expect(screen.getByText('6 lượt thích')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đã thích' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    await user.click(screen.getByRole('button', { name: 'Đã thích' }))
    expect(screen.getByText('5 lượt thích')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thích' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })

  it('renders author, content, subject tag and lecturer note', () => {
    render(<PostCard post={mockPost} />, {
      initialEntries: ['/feed'],
    })

    expect(screen.getByRole('article')).toBeInTheDocument()
    expect(screen.getByText('Lê Thành An')).toBeInTheDocument()
    expect(screen.getByText('MI1110')).toBeInTheDocument()
    expect(
      screen.getByText(/Thảo luận câu hỏi tích phân/i)
    ).toBeInTheDocument()
    expect(screen.getByText(/Lưu ý xét tính hội tụ/i)).toBeInTheDocument()
    expect(screen.getByText('5 lượt thích')).toBeInTheDocument()
    expect(screen.getByText('2 bình luận')).toBeInTheDocument()
  })

  it('hides engagement stats row when react_count and comment_count are both zero', () => {
    render(
      <PostCard post={{ ...mockPost, react_count: 0, comment_count: 0 }} />,
      { initialEntries: ['/feed'] }
    )

    expect(screen.queryByText(/lượt thích/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/0 bình luận/i)).not.toBeInTheDocument()
  })

  it('triggers LIKE reaction in a single click', async () => {
    const handleToggleReact = vi.fn().mockResolvedValue({})

    render(<PostCard post={mockPost} onToggleReact={handleToggleReact} />, {
      initialEntries: ['/feed'],
    })

    const likeBtn = screen.getByRole('button', { name: /^Thích$/i })
    const user = userEvent.setup()
    await user.click(likeBtn)

    expect(screen.getByText('6 lượt thích')).toBeInTheDocument()
    expect(handleToggleReact).toHaveBeenCalledWith(101)
  })

  it('persists reactions when the parent does not provide a callback', async () => {
    vi.mocked(reactionService.toggleReact).mockResolvedValue({})
    render(<PostCard post={mockPost} />, {
      initialEntries: ['/feed'],
    })
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /^Thích$/i }))
    await waitFor(() =>
      expect(reactionService.toggleReact).toHaveBeenCalledWith({
        target_type: 'POST',
        target_id: 101,
        reaction_type: 'LIKE',
      })
    )
  })

  it('rolls back the reaction count when saving fails', async () => {
    const onToggleReact = vi.fn().mockRejectedValue(new Error('Unavailable'))
    render(<PostCard post={mockPost} onToggleReact={onToggleReact} />, {
      initialEntries: ['/feed'],
    })
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /^Thích$/i }))
    await waitFor(() =>
      expect(screen.getByText('5 lượt thích')).toBeInTheDocument()
    )
    expect(screen.getByRole('button', { name: /^Thích$/i })).toBeEnabled()
  })

  it('does not mount ReportModal or ConfirmDialog until opened', () => {
    render(<PostCard post={mockPost} />, {
      initialEntries: ['/feed'],
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
