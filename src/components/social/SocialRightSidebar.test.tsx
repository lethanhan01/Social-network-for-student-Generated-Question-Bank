import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { SocialRightSidebar } from './SocialRightSidebar'
import type { SubjectResponse } from '@/types'
import type { FriendDto } from '@/types/relationship.types'

const mockFriends: FriendDto[] = Array.from({ length: 8 }, (_, idx) => ({
  user_id: idx + 1,
  full_name: `Sinh viên ${idx + 1}`,
  mutual_friends_count: idx === 0 ? 3 : 0,
}))

const mockSubjects: SubjectResponse[] = Array.from({ length: 7 }, (_, idx) => ({
  subject_id: idx + 1,
  code: `IT400${idx + 1}`,
  name: `Học phần mẫu ${idx + 1}`,
}))

describe('SocialRightSidebar', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { user_id: 1, roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
  })

  it('renders friends capped at 6 with h2 heading and hides subjects card when empty', async () => {
    const { container } = render(
      <SocialRightSidebar friends={mockFriends} subjects={[]} />,
      { initialEntries: ['/feed'] }
    )

    expect(
      screen.getByRole('heading', { level: 2, name: /Bạn bè & Kết nối/i })
    ).toBeInTheDocument()
    expect(screen.getByText('Sinh viên 1')).toBeInTheDocument()
    expect(screen.getByText('Sinh viên 6')).toBeInTheDocument()
    expect(screen.queryByText('Sinh viên 7')).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Xem tất cả bạn bè/i })
    ).toHaveAttribute('href', '/friends')
    expect(
      screen.queryByRole('heading', { level: 2, name: /Môn học & luyện tập/i })
    ).not.toBeInTheDocument()

    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })

  it('renders up to 5 subjects with student route for STUDENT role', () => {
    render(
      <SocialRightSidebar friends={[]} subjects={mockSubjects} />,
      { initialEntries: ['/feed'] }
    )

    expect(
      screen.getByRole('heading', { level: 2, name: /Môn học & luyện tập/i })
    ).toBeInTheDocument()
    expect(screen.getByText('IT4001')).toBeInTheDocument()
    expect(screen.getByText('IT4005')).toBeInTheDocument()
    expect(screen.queryByText('IT4006')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Xem tất cả$/i })).toHaveAttribute(
      'href',
      '/student/subjects'
    )
    expect(
      screen.getByRole('link', { name: /Tìm kiếm & Kết nối/i })
    ).toHaveAttribute('href', '/friends')
  })

  it('routes subjects CTA to /teacher/classes for LECTURER role', () => {
    useAuthStore.setState({
      user: { user_id: 2, role: 'LECTURER', roles: ['LECTURER'] },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })

    render(
      <SocialRightSidebar friends={[]} subjects={mockSubjects} />,
      { initialEntries: ['/feed'] }
    )

    expect(screen.getByRole('link', { name: /Xem tất cả$/i })).toHaveAttribute(
      'href',
      '/teacher/classes'
    )
    expect(
      screen.queryByRole('heading', { level: 2, name: /Đấu trường Minigame/i })
    ).not.toBeInTheDocument()
  })

  it('renders 5 minigame shortcuts for STUDENT role and omits Game 3', () => {
    render(
      <SocialRightSidebar friends={[]} subjects={mockSubjects} />,
      { initialEntries: ['/feed'] }
    )

    expect(
      screen.getByRole('heading', { level: 2, name: /Đấu trường Minigame/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Game 1: Số SV nộp bài/i })
    ).toHaveAttribute('href', '/student/gamification/minigames?game=game1')
    expect(
      screen.getByRole('link', { name: /Game 2: AI vs Tự soạn/i })
    ).toHaveAttribute('href', '/student/gamification/minigames?game=game2')
    expect(
      screen.getByRole('link', { name: /Game 4: Quy mô ngân hàng đề/i })
    ).toHaveAttribute('href', '/student/gamification/minigames?game=game4')
    expect(
      screen.getByRole('link', { name: /Game 5: Săn lỗi câu hỏi/i })
    ).toHaveAttribute('href', '/student/practice')
    expect(
      screen.getByRole('link', { name: /Game 6: Ai là AI\?/i })
    ).toHaveAttribute('href', '/student/gamification/minigames')
    expect(
      screen.getByRole('link', { name: /Mở đấu trường/i })
    ).toHaveAttribute('href', '/student/gamification/minigames')
    expect(screen.queryByText(/Game 3/i)).not.toBeInTheDocument()
  })
})
