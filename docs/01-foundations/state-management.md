# Chuyên Đề 03: Quản Trị Trạng Thái Đa Tầng & Realtime STOMP (State Management)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST React 19 + Vite 5 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md) | [Cẩm nang TanStack Query & STOMP](../mantine/04-tanstack-query-guide.md) | [AGENTS.md](../../AGENTS.md)  
> **Tài liệu liên quan:** [Architecture & Structure](./architecture-and-structure.md) | [Coding Standards](./coding-standards.md) | [API Contracts & Resilience](../03-quality-and-security/api-contracts-and-resilience.md) | [Forms & Validation](../02-ui-and-design-system/forms-and-validation.md)  
> **Tính chất tài liệu:** Chuẩn mực mục tiêu (Normative Standard) dựa trên **TanStack Query v5 (`@tanstack/react-query`)**, **Zustand (`authStore`)**, **React Router v6 (`useSearchParams`)**, **`@mantine/hooks`**, và **STOMP WebSocket (`@stomp/stompjs`)**; mọi đoạn mã minh họa tự chứa theo chuẩn Mantine v9 Zero-Hex.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [TanStack Query v5 Official Documentation — `queryOptions`, Queries, Mutations & Optimistic Updates](https://tanstack.com/query/v5/docs/framework/react/guides/query-options)
> - [Zustand Documentation — Slices, Persist & Selectors](https://zustand.docs.pmnd.rs/)
> - [React Router v6 — `useSearchParams`](https://reactrouter.com/en/6.23.1/hooks/use-search-params)
> - [STOMP.js (`@stomp/stompjs`) — Client Configuration & Subscriptions](https://stomp-js.github.io/guide/stompjs/using-stompjs-v5.html)
> - [Mantine v9 Hooks — State & Timing Utilities](https://mantine.dev/hooks/package/)
> - [React 19 — You Might Not Need an Effect (Derived State)](https://react.dev/learn/you-might-not-need-an-effect)
> - [Vercel React Best Practices](../../.agents/skills/vercel-react-best-practices/SKILL.md)

---

## MỤC LỤC

1. [Triết Lý Phân Tầng State & Cây Quyết Định Trong 30 Giây](#1-triết-lý-phân-tầng-state-cây-quyết-định-trong-30-giây)
2. [Đặc Tả 4 Lớp State Nền Tảng](#2-đặc-tả-4-lớp-state-nền-tảng)
3. [Realtime State — STOMP WebSocket (`@stomp/stompjs`) & Đồng Bộ `QueryClient` Cache](#3-realtime-state-stomp-websocket-stompstompjs-đồng-bộ-queryclient-cache)
4. [Derived State, Optimistic Rollback, Race Conditions & Mở Rộng Đa Tab/Offline](#4-derived-state-optimistic-rollback-race-conditions-mở-rộng-đa-taboffline)
5. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#5-bảng-đối-chiếu-anti-pattern-vs-best-practice)
6. [Ánh Xạ Tooling Kiểm Toán CI](#6-ánh-xạ-tooling-kiểm-toán-ci)
7. [Checklist Định Lượng PR Review Gate (10 Tiêu Chí)](#7-checklist-định-lượng-pr-review-gate-10-tiêu-chí)

---

## 1. Triết Lý Phân Tầng State & Cây Quyết Định Trong 30 Giây

Sai lầm phổ biến nhất ở các SPA quy mô lớn là dồn dữ liệu máy chủ, bộ lọc tìm kiếm trên URL và biến đóng/mở Modal vào cùng một Zustand store, dẫn đến đồng bộ thủ công rườm rà, re-render dây chuyền và rò rỉ dữ liệu phiên cũ. **SQB HUST** áp dụng **Mô hình Phân Tầng State 4 Lớp + Kênh Realtime STOMP WebSocket**, định rõ một nguồn chân lý duy nhất (Single Source of Truth) cho từng loại trạng thái.

```mermaid
flowchart TD
    Q1{"Dữ liệu có đến từ Backend API<br/>(questions, exams, posts, courses, chat)?"}
    Q1 -- "Có (HTTP Request/Response)" --> L1["Lớp 1: Server State<br/>TanStack Query v5 (queryOptions + 17 queryKeys)"]
    Q1 -- "Có (Chat & Typing Realtime)" --> STOMP["Kênh Realtime: STOMP WebSocket (@stomp/stompjs)<br/>Zod parse + stable ref -> queryClient.setQueryData / invalidateQueries"]
    Q1 -- "Không" --> Q2{"Có thể tính toán trực tiếp<br/>từ props/state hiện có?"}
    Q2 -- "Có" --> DERIVED["Derived State<br/>Tính trực tiếp trong render (KHÔNG lưu useState)"]
    Q2 -- "Không" --> Q3{"Người dùng có cần chia sẻ link<br/>hoặc giữ nguyên khi F5/Back?"}
    Q3 -- "Có" --> L3["Lớp 3: URL State<br/>useSearchParams (react-router-dom)"]
    Q3 -- "Không" --> Q4{"Nhiều nhánh cây cần dùng chung<br/>(Auth session, Color Scheme)?"}
    Q4 -- "Có" --> L2["Lớp 2: Global Client State<br/>Zustand authStore + useMantineColorScheme"]
    Q4 -- "Không" --> L4["Lớp 4: Local UI State<br/>useState / @mantine/hooks / @mantine/form"]
```

---

## 2. Đặc Tả 4 Lớp State Nền Tảng

### 2.1. Lớp 1 — Server State Với TanStack Query v5 & `queryKeys` 17 Miền (`src/lib/query-keys.ts`)

Theo nguyên tắc khử trùng lặp request tại client (`client-swr-dedup` trong `vercel-react-best-practices`) và chuẩn **TanStack Query v5**, **tuyệt đối không** viết `useEffect` gọi Axios/`fetch` rồi `setState` thủ công. Toàn bộ khóa cache của SQB HUST được quản lý tập trung tại `src/lib/query-keys.ts` gồm **17 miền nghiệp vụ**:

- **Xác thực & Người dùng:** `auth`, `users`, `relationships`, `notifications`, `search`
- **Học thuật & Luyện tập:** `questions`, `exams`, `subjects`, `courses`, `sessions`, `practice`
- **Mạng xã hội & Nhắn tin:** `posts`, `comments`, `feed`, `conversations`
- **Gamification:** `gamification`, `cosmetics`

Mọi định nghĩa truy vấn mới ưu tiên dùng **`queryOptions()`** kết hợp bộ `queryKeys` phân cấp, chuyển tiếp `AbortSignal`, và kiểm chứng payload bằng Zod v4:

```ts
// Incorrect: Fetch trong useEffect không có cache, không deduping, dễ race condition
import { useEffect, useState } from 'react'

function useQuestionsBad() {
  const [questions, setQuestions] = useState<unknown[]>([])
  useEffect(() => {
    fetch('/api/v1/questions')
      .then((res) => res.json())
      .then(setQuestions)
  }, [])
  return questions
}

// Correct: TanStack Query v5 queryOptions() Factory + queryKeys phân cấp + AbortSignal + Zod v4
import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import { z } from 'zod'

const questionItemSchema = z.object({
  id: z.number().int().positive(),
  subjectCode: z.string(),
  stem: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
})

const questionListResponseSchema = z.object({
  items: z.array(questionItemSchema),
})

export type QuestionItem = z.infer<typeof questionItemSchema>

async function fetchSubjectQuestions(
  subjectId: number,
  signal?: AbortSignal
): Promise<QuestionItem[]> {
  const response = await fetch(`/api/v1/subjects/${subjectId}/questions`, {
    credentials: 'include',
    signal,
  })
  if (!response.ok) {
    throw new Error('Không thể tải danh sách câu hỏi học phần.')
  }
  const raw: unknown = await response.json()
  return questionListResponseSchema.parse(raw).items
}

export const questionQueryKeys = {
  all: ['questions'] as const,
  bySubject: (subjectId: number) =>
    ['questions', 'bySubject', subjectId] as const,
  detail: (questionId: number) => ['questions', 'detail', questionId] as const,
} as const

export const questionQueries = {
  bySubject: (subjectId: number) =>
    queryOptions({
      queryKey: questionQueryKeys.bySubject(subjectId),
      queryFn: ({ signal }) => fetchSubjectQuestions(subjectId, signal),
      staleTime: 30_000,
    }),
}

export function useSubjectQuestions(subjectId: number) {
  return useQuery(questionQueries.bySubject(subjectId))
}

export async function prefetchSubjectQuestions(
  queryClient: QueryClient,
  subjectId: number
): Promise<void> {
  await queryClient.ensureQueryData(questionQueries.bySubject(subjectId))
}
```

### 2.2. Lớp 2 — Global Client State Với Zustand (`authStore`) & `useMantineColorScheme`

- **`src/stores/authStore.ts` (Active Store duy nhất):** Lưu phiên xác thực tối giản (`user`, `token`, `refreshToken`, `isAuthenticated`, `hasHydrated`) trong `sessionStorage` (`sqb-auth-storage`), đồng thời cung cấp cơ chế pub/sub **`onLogout(listener)`**.
  - Khi `clearAuth()` kích hoạt, mọi listener đăng ký qua `onLogout` chạy đồng bộ để **xóa toàn bộ TanStack Query cache (`queryClient.clear()`)** và **ngắt kết nối STOMP WebSocket (`webSocketService.disconnect()`)**, ngăn rò rỉ dữ liệu giữa hai tài khoản đăng nhập nối tiếp trên cùng trình duyệt.
  - Luôn chọn slice nguyên tử (`const user = useAuthStore((s) => s.user)`) thay vì destructure toàn bộ store gây re-render dư thừa.
  - **Cấm** đưa danh sách câu hỏi, bài đăng bảng tin, hội thoại chat hay bảng xếp hạng vào Zustand store.
- **`src/stores/themeStore.ts` (Legacy -> Đã thay thế bởi `useMantineColorScheme`):** Store cũ lưu khóa `rogym-theme` chỉ giữ lại cho các màn hình chưa migrate. Toàn bộ thành phần Mantine v9 mới/đã migrate bắt buộc dùng `useMantineColorScheme()` và `useComputedColorScheme()` từ `@mantine/core` thay cho `themeStore`.

### 2.3. Lớp 3 — URL State Với `useSearchParams` (`react-router-dom` v6)

Với bộ lọc môn học, độ khó, tab chính và phân trang cần chia sẻ liên kết hoặc giữ nguyên khi F5/Back, sử dụng `useSearchParams` từ `react-router-dom`:

```ts
// Correct: Đọc và cập nhật URL params an toàn kiểu với react-router-dom useSearchParams
import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

type QuestionBankTab = 'all' | 'approved' | 'proposals'
const DEFAULT_TAB: QuestionBankTab = 'all'

function parseQuestionTab(raw: string | null): QuestionBankTab {
  if (raw === 'all' || raw === 'approved' || raw === 'proposals') {
    return raw
  }
  return DEFAULT_TAB
}

export interface UseQuestionBankUrlStateResult {
  activeTab: QuestionBankTab
  setTab: (nextTab: QuestionBankTab) => void
}

export function useQuestionBankUrlState(): UseQuestionBankUrlStateResult {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseQuestionTab(searchParams.get('tab'))

  const setTab = useCallback(
    (nextTab: QuestionBankTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (nextTab === DEFAULT_TAB) {
            next.delete('tab')
          } else {
            next.set('tab', nextTab)
          }
          return next
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  return { activeTab, setTab }
}
```

### 2.4. Lớp 4 — Local UI State & `@mantine/hooks`

- Dành cho trạng thái tạm thời gắn chặt vòng đời một component: đóng/mở `Modal`/`Drawer`, bộ lọc nhập nhanh cục bộ, bước hiện tại của `Stepper` tạo đề thi.
- Luôn ưu tiên **`@mantine/hooks`** (`useDisclosure`, `useToggle`, `useListState`, `useDebouncedValue`, `usePagination`, `useNetwork`) thay vì tự viết `useEffect` lắng nghe DOM/window. Xem tra cứu tại [Hướng dẫn Setup Forms & Hooks](../mantine/02-setup-forms-hooks-guide.md).

---

## 3. Realtime State — STOMP WebSocket (`@stomp/stompjs`) & Đồng Bộ `QueryClient` Cache

Các tính năng nhắn tin và tương tác thời gian thực của SQB HUST (`src/services/websocket.service.ts`) sử dụng **STOMP over WebSocket (`@stomp/stompjs` `^7.5.0`)** với cấu hình tự động kết nối lại (`reconnectDelay: 5000`), heartbeat hai chiều (`4000ms`), đích nhận tin nhắn cá nhân `/user/queue/messages`, đích trạng thái đang gõ `/topic/conv.{id}.typing`, và các đích gửi `/app/chat.send`, `/app/chat.read`, `/app/chat.typing`.

Mọi hook tiêu thụ STOMP phải tuân thủ 4 quy tắc bắt buộc (`STD-TS-001`, `STD-TS-002`, `STD-ADV-002`):

1. **Mô hình hóa trạng thái kết nối bằng Union State:** `WsConnectionStatus = 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'`.
2. **Ổn định callback bằng `useRef` có dependency `[onIncomingMessage]` (hoặc React 19 `useEffectEvent`):** Tránh ngắt và mở lại kết nối STOMP khi component cha re-render.
3. **Validate frame STOMP bằng Zod v4:** Không dùng `JSON.parse(frame.body) as MessageDto`.
4. **Một nguồn chân lý duy nhất trên `QueryClient`:** Không sao chép danh sách tin nhắn vào `useState`. Khi nhận frame mới, cập nhật trực tiếp `queryClient.setQueryData` cho thread hiện tại (chống trùng theo `messageId`) và `invalidateQueries` cho inbox; đồng thời hủy kết nối sạch khi unmount hoặc khi `onLogout` kích hoạt.

```ts
// Correct: STOMP WebSocket (@stomp/stompjs) + Zod v4 + đồng bộ trực tiếp vào TanStack QueryClient Cache
import { useEffect, useRef, useState } from 'react'
import { Client, type IMessage } from '@stomp/stompjs'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'

const stompChatMessageSchema = z.object({
  messageId: z.number().int().positive(),
  conversationId: z.number().int().positive(),
  senderId: z.number().int().positive(),
  content: z.string(),
  createdAt: z.string(),
})

export type StompChatMessage = z.infer<typeof stompChatMessageSchema>
export type WsConnectionStatus = 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'

export interface UseConversationStompResult {
  status: WsConnectionStatus
}

export function useConversationStompSync(
  brokerUrl: string | null,
  token: string | null,
  onIncomingMessage?: (message: StompChatMessage) => void
): UseConversationStompResult {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<WsConnectionStatus>('DISCONNECTED')

  const onIncomingRef = useRef(onIncomingMessage)
  useEffect(() => {
    onIncomingRef.current = onIncomingMessage
  }, [onIncomingMessage])

  useEffect(() => {
    if (!brokerUrl || !token) return

    setStatus('CONNECTING')
    const client = new Client({
      brokerURL: `${brokerUrl}?token=${encodeURIComponent(token)}`,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        setStatus('CONNECTED')
        client.subscribe('/user/queue/messages', (frame: IMessage) => {
          try {
            const parsed = stompChatMessageSchema.safeParse(
              JSON.parse(frame.body)
            )
            if (!parsed.success) return

            const incoming = parsed.data
            const threadKey = [
              'conversations',
              'messages',
              incoming.conversationId,
            ] as const

            queryClient.setQueryData<StompChatMessage[]>(
              threadKey,
              (prev = []) =>
                prev.some((m) => m.messageId === incoming.messageId)
                  ? prev
                  : [...prev, incoming]
            )
            void queryClient.invalidateQueries({
              queryKey: ['conversations', 'inbox'],
            })
            onIncomingRef.current?.(incoming)
          } catch {
            // Bỏ qua frame JSON không hợp lệ
          }
        })
      },
      onDisconnect: () => setStatus('DISCONNECTED'),
      onWebSocketClose: () => setStatus('DISCONNECTED'),
      onStompError: () => setStatus('DISCONNECTED'),
    })

    client.activate()

    return () => {
      void client.deactivate()
      setStatus('DISCONNECTED')
    }
  }, [brokerUrl, queryClient, token])

  return { status: brokerUrl && token ? status : 'DISCONNECTED' }
}
```

---

## 4. Derived State, Optimistic Rollback, Race Conditions & Mở Rộng Đa Tab/Offline

### 4.1. Derived State: "Compute, Don't Duplicate" (`rerender-derived-state-no-effect`)

Theo quy tắc `rerender-derived-state-no-effect` từ `vercel-react-best-practices`, mọi giá trị tính được từ dữ liệu Query hoặc props hiện có phải tính trực tiếp trong render — cấm sao chép sang `useState` rồi đồng bộ bằng `useEffect`:

```tsx
// Incorrect: Tạo state thừa và dùng useEffect đồng bộ gây thêm 1 vòng render
function QuestionReviewStatsBad({
  questions,
}: {
  questions: Array<{ id: number; status: 'PENDING' | 'APPROVED' | 'REJECTED' }>
}) {
  const [approvedCount, setApprovedCount] = useState(0)
  useEffect(() => {
    setApprovedCount(questions.filter((q) => q.status === 'APPROVED').length)
  }, [questions])
  return <Text>{approvedCount}</Text>
}

// Correct: Tính trực tiếp trong render (Derived State thuần)
import { Group, Text } from '@mantine/core'

export function QuestionReviewStats({
  questions,
  label,
}: {
  questions: Array<{ id: number; status: 'PENDING' | 'APPROVED' | 'REJECTED' }>
  label: string
}) {
  const approvedCount = questions.filter(
    (question) => question.status === 'APPROVED'
  ).length

  return (
    <Group gap="xs">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600}>
        {approvedCount}
      </Text>
    </Group>
  )
}
```

### 4.2. Optimistic Updates & Rollback Với TanStack Query v5

Với các tương tác tần suất cao (thả cảm xúc bài viết, duyệt/từ chối câu hỏi, đánh dấu đã đọc thông báo), áp dụng đầy đủ chu trình `onMutate` (`cancelQueries` + snapshot + `setQueryData`), `onError` (rollback + `notifications.show`), và `onSettled` (`invalidateQueries`):

```ts
// Correct: Optimistic Update type-safe nhờ DataTag của queryOptions() + tự động rollback
import { notifications } from '@mantine/notifications'
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

export interface ProposalRecord {
  id: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
}

async function fetchPendingProposals(
  signal?: AbortSignal
): Promise<ProposalRecord[]> {
  const response = await fetch('/api/v1/reviews/pending', {
    credentials: 'include',
    signal,
  })
  if (!response.ok) {
    throw new Error('Không thể tải danh sách đề xuất câu hỏi.')
  }
  return (await response.json()) as ProposalRecord[]
}

async function approveProposalRequest(proposalId: number): Promise<void> {
  const response = await fetch(`/api/v1/reviews/${proposalId}/approve`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': crypto.randomUUID(),
    },
  })
  if (!response.ok) {
    throw new Error('Không thể duyệt câu hỏi đề xuất.')
  }
}

export const reviewQueries = {
  all: () => ['questions'] as const,
  pending: () =>
    queryOptions({
      queryKey: ['questions', 'list', { status: 'PENDING' }] as const,
      queryFn: ({ signal }) => fetchPendingProposals(signal),
    }),
}

export function useApproveProposalMutation() {
  const queryClient = useQueryClient()
  const pendingQuery = reviewQueries.pending()

  return useMutation({
    mutationFn: approveProposalRequest,
    onMutate: async (proposalId) => {
      await queryClient.cancelQueries({ queryKey: pendingQuery.queryKey })
      const previousProposals = queryClient.getQueryData(pendingQuery.queryKey)

      queryClient.setQueryData(pendingQuery.queryKey, (old = []) =>
        old.map((item) =>
          item.id === proposalId
            ? { ...item, status: 'APPROVED' as const }
            : item
        )
      )

      return { previousProposals }
    },
    onError: (err, _proposalId, context) => {
      if (context?.previousProposals) {
        queryClient.setQueryData(
          pendingQuery.queryKey,
          context.previousProposals
        )
      }
      notifications.show({
        color: 'danger',
        title: 'Duyệt câu hỏi thất bại',
        message:
          err instanceof Error
            ? err.message
            : 'Đã khôi phục trạng thái ban đầu.',
      })
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: reviewQueries.all(),
      })
    },
  })
}
```

- **Chống Race Condition khi tìm kiếm:** Kết hợp `useDebouncedValue(keyword, 300)` (`@mantine/hooks`) với `queryKeys.search.results({ q: debounced })` và chuyển tiếp `{ signal }` từ `queryFn` xuống service HTTP (`STD-ASYNC-001`).

### 4.3. Mở Rộng Đa Tab & Bản Nháp Ngoại Tuyến (`[Target Standard]`)

- **Multi-Tab Auth Sync (`[Target Standard]`):** Phát tín hiệu đăng xuất qua `BroadcastChannel('sqb-auth')` kết hợp `useAuthStore.getState().clearAuth()` để toàn bộ tab đang mở đồng thời xóa `QueryClient` cache và ngắt STOMP.
- **Persistent Draft (`[Target Standard]`):** Lưu bản nháp soạn thảo câu hỏi hoặc bài đăng dài phi nhạy cảm vào `sessionStorage` kèm kiểm tra schema Zod v4 khi khôi phục.

---

## 5. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--- | :--- | :--- |
| Tải danh sách câu hỏi/bài viết từ API | `useEffect(() => { api.get(...).then(setList) }, [])` | Dùng `useQuery` kèm `queryOptions()` + `queryKeys` (`src/lib/query-keys.ts`) |
| Lưu dữ liệu bảng/hội thoại vào Zustand | Tạo `useQuestionStore` chứa mảng dữ liệu server | Lưu server state trong TanStack Query; Zustand chỉ giữ `authStore` |
| Đổi giao diện sáng/tối trên Mantine v9 | Dùng legacy `useThemeStore` (`rogym-theme`) ở code mới | Dùng `useMantineColorScheme()` từ `@mantine/core` |
| Lưu bộ lọc môn học / tab chia sẻ link | Lưu `activeTab`, `subjectId` trong `useState` khiến F5 mất trạng thái | Đồng bộ URL bằng `useSearchParams` (`{ replace: true }`) từ `react-router-dom` |
| Đếm hoặc lọc từ mảng có sẵn | Tạo `useState` phụ + `useEffect` để cập nhật lại | Tính trực tiếp trong render (`rerender-derived-state-no-effect`) |
| Nhận tin nhắn chat realtime | Polling `setInterval` hoặc nhân bản mảng tin nhắn trong `useState` | Dùng STOMP `@stomp/stompjs` (Zod parse + cleanup) ghi thẳng vào `queryClient.setQueryData` |
| Cập nhật danh sách sau mutation | Khóa UI chờ phản hồi hoặc `window.location.reload()` | Dùng `useMutation` Optimistic UI (`onMutate` + rollback `onError` + `onSettled`) |

---

## 6. Ánh Xạ Tooling Kiểm Toán CI

| Khía cạnh State | Công cụ kiểm tra (`@sqb/frontend`) | Lệnh thực thi |
| :--- | :--- | :--- |
| Kiểm tra kiểu `queryKeys`, `QueryClient`, `useAuthStore`, STOMP DTO | TypeScript 5 (`strict: true`) | `npm run type-check` |
| Phát hiện thiếu/thừa dependency ở `useEffect`/`useCallback` | ESLint 8 (`react-hooks/exhaustive-deps`) | `npm run lint` |
| Kiểm toán quy chuẩn quản trị state (`audit:state`) & baseline | `scripts/audit-conventions.mjs` | `npm run audit:state && npm run audit:strict` |
| Kiểm thử `query-keys`, `websocket.service`, hook state & rollback | Vitest 2.1 + `@test-utils` | `npm test` |
| Kiểm tra chuẩn Mantine v9 trên component tiêu thụ state | `scripts/check-ui-rules.mjs` | `npm run ui:lint -- <files>` |

---

## 7. Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Zero `useEffect` Data Fetching:** 100% dữ liệu server đọc qua `useQuery`/`useInfiniteQuery` gắn đúng 1 trong 17 miền của `src/lib/query-keys.ts`.
- [ ] **2. Đúng tầng State:** Dữ liệu API ở TanStack Query; Auth ở `useAuthStore` (Zustand); Color Scheme ở `useMantineColorScheme`; Filter/Tab ở `useSearchParams`; trạng thái widget ở `useState`/`@mantine/hooks`.
- [ ] **3. Derived State thuần:** Không có `useState` dư thừa đồng bộ bằng `useEffect` (`rerender-derived-state-no-effect`).
- [ ] **4. URL State chuẩn `react-router-dom`:** Validate query params từ `useSearchParams`, xóa params mặc định, cập nhật bằng `{ replace: true }`.
- [ ] **5. Zustand tối giản & Atomic Selectors:** Không lưu danh sách dữ liệu server vào `authStore`; luôn dùng selector nguyên tử `useAuthStore((s) => s.field)`.
- [ ] **6. STOMP chuẩn & Cleanup đầy đủ:** Validate frame `@stomp/stompjs` bằng Zod v4, đồng bộ trực tiếp vào `queryClient.setQueryData` / `invalidateQueries`, gọi `deactivate()` khi unmount.
- [ ] **7. Optimistic Rollback:** Cập nhật lạc quan qua `useMutation` có snapshot rollback trong `onError` và thông báo lỗi bằng `@mantine/notifications` (`color: 'danger'`).
- [ ] **8. Chống Race Condition:** Tìm kiếm kết hợp `useDebouncedValue` + `queryKeys.search` + `AbortSignal` từ `queryFn`.
- [ ] **9. Session Purge sạch qua `onLogout`:** Khi đăng xuất (`clearAuth()`), đồng bộ xóa `queryClient.clear()` và ngắt kết nối `webSocketService.disconnect()`.
- [ ] **10. Kiểm thử đầy đủ:** `npm run type-check`, `npm run lint`, `npm run audit:state`, và `npm test` đạt Exit Code `0`.
