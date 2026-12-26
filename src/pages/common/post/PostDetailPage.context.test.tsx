import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes, useLocation } from 'react-router-dom'
import { axe } from 'jest-axe'
import { Text } from '@mantine/core'
import { render, screen, userEvent, waitFor } from '@test-utils'
import i18n from '@/lib/i18n'
import { postService } from '@/services/post.service'
import { commentService } from '@/services/comment.service'
import PostDetailPage from './PostDetailPage'

function LocationSearchProbe() {
  const location = useLocation()
  return <Text data-testid="location-search">{location.search || 'empty'}</Text>
}

describe('PostDetailPage comment context deep-link', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')

    vi.spyOn(postService, 'getPostById').mockResolvedValue({
      post_id: 10,
      content: 'Nội dung bài viết số 10 về giải thuật',
      author: { user_id: 1, full_name: 'Nguyễn Văn A' },
      react_count: 3,
      comment_count: 2,
      created_at: '2026-12-20T10:00:00Z',
    })
  })

  it('loads comment context for ?commentId=99, highlights comment 99, dismisses it, and has 0 axe violations', async () => {
    const contextSpy = vi
      .spyOn(commentService, 'getCommentContext')
      .mockResolvedValue([
        {
          comment_id: 98,
          content: 'Bình luận cha để cung cấp ngữ cảnh',
          author: { user_id: 2, full_name: 'Trần Minh B' },
          created_at: '2026-12-20T10:05:00Z',
        },
        {
          comment_id: 99,
          parent_comment_id: 98,
          content: 'Bình luận đích được nhắc tới trong thông báo',
          author: { user_id: 3, full_name: 'Lê Thị C' },
          created_at: '2026-12-20T10:10:00Z',
        },
      ])

    const user = userEvent.setup()
    const { container } = render(
      <>
        <LocationSearchProbe />
        <Routes>
          <Route path="/posts/:id" element={<PostDetailPage />} />
        </Routes>
      </>,
      { initialEntries: ['/posts/10?commentId=99'] }
    )

    expect(
      await screen.findByText('Ngữ cảnh bình luận được nhắc tới')
    ).toBeInTheDocument()
    expect(contextSpy).toHaveBeenCalledWith(99, expect.any(Object))
    expect(
      await screen.findByText('Bình luận cha để cung cấp ngữ cảnh')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Bình luận đích được nhắc tới trong thông báo')
    ).toBeInTheDocument()
    expect(screen.getByText('Bình luận đích')).toBeInTheDocument()
    expect(screen.getByTestId('location-search')).toHaveTextContent(
      '?commentId=99'
    )

    expect(await axe(container)).toHaveNoViolations()

    await user.click(screen.getByRole('button', { name: 'Đóng ngữ cảnh' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('empty')
    })
    expect(
      screen.queryByText('Ngữ cảnh bình luận được nhắc tới')
    ).not.toBeInTheDocument()
  })

  it('shows not-found message when comment context is empty', async () => {
    vi.spyOn(commentService, 'getCommentContext').mockResolvedValue([])

    render(
      <Routes>
        <Route path="/posts/:id" element={<PostDetailPage />} />
      </Routes>,
      { initialEntries: ['/posts/10?commentId=99'] }
    )

    expect(
      await screen.findByText(
        'Bình luận này không còn tồn tại hoặc đã bị xóa.'
      )
    ).toBeInTheDocument()
  })
})
