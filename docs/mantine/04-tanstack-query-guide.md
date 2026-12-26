# Hướng Dẫn Thực Chiến: TanStack Query v5 (`queryOptions`) + Mantine UI v9 + STOMP (`@sqb/frontend`)

Tài liệu này quy định kiến trúc quản trị Server State và 5 mẫu thiết kế thực chiến (Patterns) kết hợp **TanStack Query v5 (`@tanstack/react-query` `^5.35.1`)**, **Mantine UI v9 (Zero-Hex Semantic-Only)**, **`@mantine/form` (`mode: 'uncontrolled'`) + Zod v4 (`^4.6.7`)**, **Axios (`^1.6.8`)**, và **WebSocket STOMP (`@stomp/stompjs` `^7.5.0`)** trên **Vite 5 + React 19 SPA**.

Toàn bộ đoạn mã trong tài liệu này **tự chứa 100% (Zero Client Code Extraction)**, được chuẩn hóa trực tiếp từ tài liệu chính thức [`https://tanstack.com/query/v5`](https://tanstack.com/query/v5) và [`https://mantine.dev/`](https://mantine.dev/).

> **Tham chiếu liên quan:** [Cẩm nang Mantine v9 (`README.md`)](./README.md) | [Catalog 7 Nhóm Templates (`05-mantine-templates-catalog.md`)](./05-mantine-templates-catalog.md) | [Chuyên đề 03: State Management](../01-foundations/state-management.md) | [Chuyên đề 11: API Contracts & Resilience](../03-quality-and-security/api-contracts-and-resilience.md)

---

## MỤC LỤC

1. [Kiến Trúc `QueryClient`, 17 Domains `queryKeys` & Chuẩn `queryOptions()` Factory](#1-kiến-trúc-queryclient-17-domains-querykeys-chuẩn-queryoptions-factory)
2. [Pattern 1 — `queryOptions()` + `useQuery` + Mantine `Skeleton` & `Alert`](#2-pattern-1-queryoptions-usequery-mantine-skeleton-alert)
3. [Pattern 2 — `@mantine/form` (`uncontrolled`, Zod v4) + `useMutation` + `@mantine/notifications`](#3-pattern-2-mantineform-uncontrolled-zod-v4-usemutation-mantinenotifications)
4. [Pattern 3 — Tìm Kiếm Học Phần Với `useDebouncedValue` & `AbortSignal`](#4-pattern-3-tìm-kiếm-học-phần-với-usedebouncedvalue-abortsignal)
5. [Pattern 4 — Optimistic Updates Type-Safe Kết Hợp `@mantine/modals` (`modals.openConfirmModal`)](#5-pattern-4-optimistic-updates-type-safe-kết-hợp-mantinemodals-modalsopenconfirmmodal)
6. [Pattern 5 — Đồng Bộ Realtime WebSocket STOMP (`@stomp/stompjs`) & Parallel Prefetching Vào `QueryClient`](#6-pattern-5-đồng-bộ-realtime-websocket-stomp-stompstompjs-parallel-prefetching-vào-queryclient)

---

## 1. Kiến Trúc `QueryClient`, 17 Domains `queryKeys` & Chuẩn `queryOptions()` Factory

Trong **SQB HUST Frontend (`@sqb/frontend`)**, toàn bộ 17 domain cache key được quản lý tập trung tại [src/lib/query-keys.ts](../../src/lib/query-keys.ts): `auth`, `questions`, `exams`, `subjects`, `posts`, `comments`, `users`, `relationships`, `feed`, `conversations`, `courses`, `sessions`, `practice`, `gamification`, `cosmetics`, `notifications`, và `search`.

4 nguyên tắc kiến trúc bắt buộc:

1. **Vòng đời `QueryClient` SPA gắn với đăng xuất (`SEC-010`):**
   - Trong [src/main.tsx](../../src/main.tsx), khởi tạo `QueryClient` chuẩn và đăng ký callback `onLogout(() => queryClient.clear())` với Zustand `useAuthStore` để không rò rỉ dữ liệu sinh viên/giảng viên giữa các phiên đăng nhập.
   - Trong kiểm thử Vitest (`@test-utils`), mỗi lần gọi `render()` phải tạo một `QueryClient` mới (`retry: false`, `gcTime: 0`) để không rò rỉ cache giữa các test cases.
2. **Đóng gói `queryKey + queryFn + staleTime` bằng `queryOptions()`:**
   - Thay vì lặp lại `queryFn` và generic kiểu thủ công ở từng component, luôn dùng helper **`queryOptions()`** từ `@tanstack/react-query`.
   - `queryOptions()` mang lại suy luận kiểu tự động 100% cho `useQuery(...)`, `useSuspenseQuery(...)`, `queryClient.prefetchQuery(...)`, `queryClient.ensureQueryData(...)`, và `queryClient.getQueryData(opt.queryKey)`.
3. **Một nguồn chân lý cache duy nhất (`cache-single-source`):**
   - Để `QueryClient` quản lý toàn bộ vòng đời dữ liệu server (`staleTime`, `gcTime`, invalidation). Tuyệt đối không fetch trong `useEffect` hay sao chép dữ liệu từ `useQuery` / WebSocket STOMP sang `useState` trùng lặp.
4. **Tuân thủ ranh giới dịch vụ (`API-007`):**
   - Tách bạch rõ **Tầng 1 (Query Options Factory & Typed Axios Service + Zod v4 Validation)** với **Tầng 2 (Mantine v9 UI Component)**. Component UI chỉ gọi `useQuery(xxxQueries.list())` hoặc `useMutation(...)`, tuyệt đối không chứa endpoint URL thô bên trong JSX.

```tsx
// Chuẩn cấu hình QueryClient, retry policy & queryOptions() Factory cho SQB HUST SPA
import { useState, type ReactNode } from 'react'
import {
  QueryClient,
  QueryClientProvider,
  queryOptions,
} from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

export class SqbApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message)
    this.name = 'SqbApiError'
  }
}

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) {
    return false
  }
  if (error instanceof SqbApiError && error.status >= 400 && error.status < 500) {
    return false
  }
  return true
}

export function makeSqbQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export function SqbQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeSqbQueryClient)
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

// Khóa phân cấp đồng bộ với 17 domains tại src/lib/query-keys.ts
export const questionBankKeys = {
  all: ['questions'] as const,
  list: (params?: { subjectId?: number; status?: string }) =>
    ['questions', 'list', params] as const,
  detail: (id: number) => ['questions', 'detail', id] as const,
} as const

const questionSummarySchema = z.object({
  id: z.number().int(),
  subjectCode: z.string(),
  stem: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
})

export type QuestionSummary = z.infer<typeof questionSummarySchema>

async function fetchQuestions(
  params: { subjectId?: number; status?: string } | undefined,
  signal?: AbortSignal
): Promise<QuestionSummary[]> {
  const { data } = await axios.get<unknown>('/api/v1/questions', {
    params,
    signal,
  })
  return z.array(questionSummarySchema).parse(data)
}

export const questionQueries = {
  all: () => questionBankKeys.all,
  list: (params?: { subjectId?: number; status?: string }) =>
    queryOptions({
      queryKey: questionBankKeys.list(params),
      queryFn: ({ signal }) => fetchQuestions(params, signal),
      staleTime: 30_000,
    }),
}
```

---

## 2. Pattern 1 — `queryOptions()` + `useQuery` + Mantine `Skeleton` & `Alert`

- **Tầng 1 (Query Options Factory):** Định nghĩa `subjectQuestionQueries.list(subjectId)` gói `queryKey`, `queryFn` (nhận `{ signal }` và parse bằng Zod v4), cùng `staleTime`.
- **Tầng 2 (Mantine UI Component):** Gọi trực tiếp `useQuery(subjectQuestionQueries.list(subjectId))` — kiểu của `data` được suy luận tự động từ `queryOptions()`.
- Trong lúc `isPending`, hiển thị Mantine `<Skeleton>` giữ đúng chiều cao để đảm bảo `CLS <= 0.1`. Khi `isError`, hiển thị `<Alert color="danger" variant="light">` kèm nút `<Button>` gọi `refetch()`.

```tsx
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconRefresh } from '@tabler/icons-react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Domain Schema, Axios Service & queryOptions() Factory ---
const questionItemSchema = z.object({
  id: z.number().int(),
  stem: z.string(),
  subjectCode: z.string(),
  reviewStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
})

export type QuestionListItem = z.infer<typeof questionItemSchema>

async function fetchQuestionsBySubject(
  subjectId: number,
  signal?: AbortSignal
): Promise<QuestionListItem[]> {
  const { data } = await axios.get<unknown>(
    `/api/v1/subjects/${subjectId}/questions`,
    { signal }
  )
  return z.object({ items: z.array(questionItemSchema) }).parse(data).items
}

export const subjectQuestionQueries = {
  all: () => ['questions'] as const,
  bySubject: (subjectId: number) =>
    queryOptions({
      queryKey: ['questions', 'bySubject', subjectId] as const,
      queryFn: ({ signal }) => fetchQuestionsBySubject(subjectId, signal),
      staleTime: 15_000,
    }),
}

// --- Tầng 2: Mantine v9 UI Component (Không chứa URL hay logic HTTP) ---
export function QuestionBankListSection({
  subjectId,
}: {
  subjectId: number
}) {
  const {
    data: questions = [],
    isPending,
    isError,
    error,
    refetch,
  } = useQuery(subjectQuestionQueries.bySubject(subjectId))

  if (isPending) {
    return (
      <Stack gap="sm" aria-busy="true" aria-label="Đang tải danh sách câu hỏi">
        <Skeleton height={76} radius="md" />
        <Skeleton height={76} radius="md" />
        <Skeleton height={76} radius="md" />
      </Stack>
    )
  }

  if (isError) {
    return (
      <Alert
        color="danger"
        variant="light"
        title="Không thể tải ngân hàng câu hỏi"
        icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
      >
        <Group justify="space-between" align="center" gap="sm">
          <Text size="sm">
            {error instanceof Error
              ? error.message
              : 'Đã xảy ra lỗi kết nối máy chủ.'}
          </Text>
          <Button
            size="xs"
            color="danger"
            variant="light"
            leftSection={
              <IconRefresh size={14} stroke={1.5} aria-hidden="true" />
            }
            onClick={() => {
              void refetch()
            }}
          >
            Thử lại
          </Button>
        </Group>
      </Alert>
    )
  }

  return (
    <Stack gap="sm">
      {questions.map((question) => (
        <Paper key={question.id} withBorder p="md" radius="md">
          <Group justify="space-between" align="center" gap="sm">
            <Stack gap={2}>
              <Title order={3} size="h5">
                {question.stem}
              </Title>
              <Text size="xs" c="dimmed">
                Học phần: {question.subjectCode}
              </Text>
            </Stack>
            <Badge
              color={
                question.reviewStatus === 'APPROVED'
                  ? 'success'
                  : question.reviewStatus === 'PENDING'
                    ? 'warning'
                    : 'danger'
              }
              variant="light"
            >
              {question.reviewStatus}
            </Badge>
          </Group>
        </Paper>
      ))}
    </Stack>
  )
}
```

---

## 3. Pattern 2 — `@mantine/form` (`uncontrolled`, Zod v4) + `useMutation` + `@mantine/notifications`

- Xác thực biểu mẫu ở phía client bằng `@mantine/form` (`mode: 'uncontrolled'`, `form.key()`, `schemaResolver(zodSchema, { sync: true })`).
- Trong `onSuccess` của `useMutation`: gọi `await queryClient.invalidateQueries({ queryKey: examFormQueries.all() })` theo quy tắc `cache-single-source`.
- Trong `onError`: ánh xạ lỗi validation RFC 7807 từng trường từ server (`fieldErrors`) trực tiếp vào `form.setErrors(...)` và hiển thị thông báo qua `notifications.show({ color: 'danger', ... })`.

```tsx
import {
  Box,
  Button,
  Group,
  NumberInput,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema Zod v4, Lỗi RFC 7807 & Hàm Mutation Service ---
const createExamSchema = z.object({
  title: z.string().trim().min(5, 'Tên đề thi cần tối thiểu 5 ký tự'),
  subjectCode: z.enum(['IT4409', 'IT3170', 'IT3090']),
  durationMinutes: z.number().int().min(10, 'Thời lượng tối thiểu 10 phút').max(180),
  description: z
    .string()
    .trim()
    .min(15, 'Mô tả đề thi cần tối thiểu 15 ký tự'),
})

export type CreateExamValues = z.infer<typeof createExamSchema>

export class ValidationApiError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message)
    this.name = 'ValidationApiError'
  }
}

export const examFormQueries = {
  all: () => ['exams'] as const,
}

async function createExamRequest(
  payload: CreateExamValues
): Promise<{ id: number }> {
  const { data } = await axios.post<unknown>('/api/v1/exams', payload, {
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  })
  return z.object({ id: z.number().int() }).parse(data)
}

const SUBJECT_OPTIONS = [
  { value: 'IT4409', label: 'IT4409 — Công nghệ Web & dịch vụ trực tuyến' },
  { value: 'IT3170', label: 'IT3170 — Thuật toán ứng dụng' },
  { value: 'IT3090', label: 'IT3090 — Cơ sở dữ liệu' },
]

// --- Tầng 2: Mantine v9 Form Component ---
export function CreateExamForm({ onCreated }: { onCreated?: () => void }) {
  const queryClient = useQueryClient()

  const form = useForm<CreateExamValues>({
    mode: 'uncontrolled',
    initialValues: {
      title: '',
      subjectCode: 'IT4409',
      durationMinutes: 45,
      description: '',
    },
    validate: schemaResolver(createExamSchema, { sync: true }),
  })

  const createExamMutation = useMutation({
    mutationFn: createExamRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: examFormQueries.all(),
      })
      form.reset()
      notifications.show({
        color: 'success',
        title: 'Đã tạo đề thi mới',
        message: 'Đề thi đã được lưu vào ngân hàng đề của lớp học phần.',
      })
      onCreated?.()
    },
    onError: (err) => {
      if (err instanceof ValidationApiError && err.fieldErrors) {
        const mapped: Record<string, string> = {}
        for (const [field, messages] of Object.entries(err.fieldErrors)) {
          if (messages[0]) {
            mapped[field] = messages[0]
          }
        }
        form.setErrors(mapped)
      }
      notifications.show({
        color: 'danger',
        title: 'Tạo đề thi thất bại',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể lưu đề thi lúc này.',
      })
    },
  })

  return (
    <Box
      component="form"
      onSubmit={form.onSubmit((values) => createExamMutation.mutate(values))}
      noValidate
    >
      <Stack gap="md">
        <TextInput
          withAsterisk
          label="Tên đề thi"
          placeholder="Ví dụ: Đề ôn tập giữa kỳ Công nghệ Web K68"
          key={form.key('title')}
          {...form.getInputProps('title')}
        />
        <Select
          withAsterisk
          label="Học phần"
          data={SUBJECT_OPTIONS}
          key={form.key('subjectCode')}
          {...form.getInputProps('subjectCode')}
        />
        <NumberInput
          withAsterisk
          label="Thời lượng làm bài (phút)"
          min={10}
          max={180}
          key={form.key('durationMinutes')}
          {...form.getInputProps('durationMinutes')}
        />
        <Textarea
          withAsterisk
          label="Mô tả phạm vi kiến thức"
          minRows={3}
          autosize
          key={form.key('description')}
          {...form.getInputProps('description')}
        />
        <Group justify="flex-end">
          <Button
            type="submit"
            color="brand"
            loading={createExamMutation.isPending}
          >
            Tạo đề thi
          </Button>
        </Group>
      </Stack>
    </Box>
  )
}
```

---

## 4. Pattern 3 — Tìm Kiếm Học Phần Với `useDebouncedValue` & `AbortSignal`

- Kết hợp `useDebouncedValue(searchValue.trim(), 300)` từ `@mantine/hooks` với `subjectSearchQueries.search(debouncedQuery)` được tạo bằng **`queryOptions()`**.
- Nhận `{ signal }` từ `QueryFunctionContext` của TanStack Query v5 và truyền xuống `axios.get(..., { signal })`. Khi sinh viên gõ từ khóa mới làm thay đổi `queryKey`, TanStack Query tự động gọi `abort()` trên request đang chạy để triệt tiêu race condition (`API-003`).

```tsx
import { useState } from 'react'
import { Loader, Select, Stack, Text } from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { queryOptions, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema & queryOptions() Factory có hỗ trợ AbortSignal ---
const subjectOptionSchema = z.object({
  id: z.number().int(),
  code: z.string(),
  name: z.string(),
})

export type SubjectOption = z.infer<typeof subjectOptionSchema>

async function searchSubjects(
  query: string,
  limit: number,
  signal?: AbortSignal
): Promise<SubjectOption[]> {
  const { data } = await axios.get<unknown>('/api/v1/subjects/search', {
    params: { q: query, limit },
    signal,
  })
  return z.array(subjectOptionSchema).parse(data)
}

export const subjectSearchQueries = {
  all: () => ['subjects'] as const,
  search: (query: string, limit = 20) =>
    queryOptions({
      queryKey: ['subjects', 'search', { query, limit }] as const,
      queryFn: ({ signal }) => searchSubjects(query, limit, signal),
      staleTime: 60_000,
    }),
}

// --- Tầng 2: Mantine v9 Searchable Select Component ---
export function SubjectSearchSelect({
  value,
  onChange,
}: {
  value: string | null
  onChange: (subjectId: string | null) => void
}) {
  const [searchValue, setSearchValue] = useState('')
  const [debouncedQuery] = useDebouncedValue(searchValue.trim(), 300)

  const { data: subjects = [], isFetching } = useQuery(
    subjectSearchQueries.search(debouncedQuery, 20)
  )

  const selectData = subjects.map((item) => ({
    value: String(item.id),
    label: `${item.code} — ${item.name}`,
  }))

  return (
    <Stack gap="xs">
      <Select
        searchable
        clearable
        label="Học phần HUST"
        placeholder="Gõ mã hoặc tên học phần (ví dụ: IT4409)..."
        data={selectData}
        value={value}
        onChange={onChange}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        rightSection={isFetching ? <Loader size="xs" /> : null}
        nothingFoundMessage="Không tìm thấy học phần phù hợp"
      />
      <Text size="xs" c="dimmed">
        Request cũ tự động hủy qua AbortSignal mỗi khi từ khóa thay đổi.
      </Text>
    </Stack>
  )
}
```

---

## 5. Pattern 4 — Optimistic Updates Type-Safe Kết Hợp `@mantine/modals` (`modals.openConfirmModal`)

- Nhờ định nghĩa `savedSearchQueries.list()` bằng **`queryOptions()`**, thuộc tính `savedQuery.queryKey` mang sẵn kiểu `SavedSearchItem[]` (`DataTag`). Do đó `queryClient.getQueryData(savedQuery.queryKey)` và `queryClient.setQueryData(savedQuery.queryKey, ...)` tự động suy luận đúng kiểu dữ liệu mà không cần truyền generic thủ công.
- Mở hộp thoại xác nhận bằng `modals.openConfirmModal` (`confirmProps: { color: 'danger' }`), thực hiện cập nhật lạc quan trong `onMutate`, hoàn tác (rollback) trong `onError`, và đồng bộ lại với server trong `onSettled`.

```tsx
import { ActionIcon, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'
import { IconTrash } from '@tabler/icons-react'
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema, queryOptions() Factory & Mutation Service ---
const savedSearchSchema = z.object({
  id: z.number().int(),
  keyword: z.string(),
  subjectCode: z.string(),
})

export type SavedSearchItem = z.infer<typeof savedSearchSchema>

async function fetchSavedSearches(
  signal?: AbortSignal
): Promise<SavedSearchItem[]> {
  const { data } = await axios.get<unknown>('/api/v1/search/saved', {
    signal,
  })
  return z.array(savedSearchSchema).parse(data)
}

async function deleteSavedSearchRequest(savedId: number): Promise<void> {
  await axios.delete(`/api/v1/search/saved/${savedId}`, {
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  })
}

export const savedSearchQueries = {
  all: () => ['search'] as const,
  saved: () =>
    queryOptions({
      queryKey: ['search', 'saved'] as const,
      queryFn: ({ signal }) => fetchSavedSearches(signal),
      staleTime: 60_000,
    }),
}

// --- Tầng 2: Mantine v9 Component với Optimistic Delete & Confirm Modal ---
export function SavedSearchListWithOptimisticDelete({
  items,
}: {
  items: SavedSearchItem[]
}) {
  const queryClient = useQueryClient()
  const savedListQuery = savedSearchQueries.saved()

  const deleteMutation = useMutation({
    mutationFn: deleteSavedSearchRequest,
    onMutate: async (savedId) => {
      await queryClient.cancelQueries({
        queryKey: savedListQuery.queryKey,
      })

      // Tự động suy luận kiểu SavedSearchItem[] nhờ DataTag từ queryOptions()
      const previousItems = queryClient.getQueryData(savedListQuery.queryKey)

      queryClient.setQueryData(savedListQuery.queryKey, (old = []) =>
        old.filter((item) => item.id !== savedId)
      )

      return { previousItems }
    },
    onError: (err, _savedId, context) => {
      if (context?.previousItems) {
        queryClient.setQueryData(savedListQuery.queryKey, context.previousItems)
      }
      notifications.show({
        color: 'danger',
        title: 'Không thể xóa bộ lọc đã lưu',
        message:
          err instanceof Error
            ? err.message
            : 'Đã khôi phục dữ liệu ban đầu do lỗi máy chủ.',
      })
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: savedListQuery.queryKey,
      })
    },
  })

  const handleConfirmDelete = (item: SavedSearchItem) => {
    modals.openConfirmModal({
      title: 'Xác nhận xóa bộ lọc tìm kiếm',
      children: (
        <Text size="sm">
          Bạn có chắc chắn muốn xóa bộ lọc "{item.keyword}" ({item.subjectCode})
          không?
        </Text>
      ),
      labels: { confirm: 'Xóa bộ lọc', cancel: 'Hủy bỏ' },
      confirmProps: { color: 'danger' },
      onConfirm: () => deleteMutation.mutate(item.id),
    })
  }

  return (
    <Stack gap="xs">
      {items.map((item) => (
        <Paper key={item.id} withBorder p="sm" radius="md">
          <Group justify="space-between" align="center">
            <Stack gap={2}>
              <Title order={4} size="h6">
                {item.keyword}
              </Title>
              <Text size="xs" c="dimmed">
                Học phần: {item.subjectCode}
              </Text>
            </Stack>
            <ActionIcon
              color="danger"
              variant="subtle"
              aria-label={`Xóa bộ lọc ${item.keyword}`}
              onClick={() => handleConfirmDelete(item)}
            >
              <IconTrash size={16} stroke={1.5} aria-hidden="true" />
            </ActionIcon>
          </Group>
        </Paper>
      ))}
    </Stack>
  )
}
```

---

## 6. Pattern 5 — Đồng Bộ Realtime WebSocket STOMP (`@stomp/stompjs`) & Parallel Prefetching Vào `QueryClient`

SQB HUST sử dụng **WebSocket STOMP (`@stomp/stompjs`)** cho thông báo thời gian thực, trạng thái duyệt câu hỏi và hội thoại học tập.

- **Tuân thủ `cache-single-source`:** Không tạo thêm `useState` để lưu bản sao danh sách tin nhắn hay số thông báo chưa đọc từ STOMP. Khi nhận frame STOMP mới, xác thực payload bằng **Zod v4** rồi ghi thẳng vào `queryClient.setQueryData(...)` (hoặc `invalidateQueries` cho tập tổng hợp). Component UI chỉ đọc từ `useQuery(...)`.
- **Dọn dẹp khi đăng xuất (`SEC-010`):** Đăng ký `client.deactivate()` cùng `onLogout` của `authStore` để không rò rỉ kết nối STOMP khi chuyển tài khoản.
- **Parallel Prefetching:** Khi mở màn hình làm bài thi hoặc chi tiết lớp học phần, dùng `await Promise.all([queryClient.ensureQueryData(...), queryClient.ensureQueryData(...)])` để nạp song song, triệt tiêu request waterfall.

```ts
// Đồng bộ trực tiếp WebSocket STOMP (@stomp/stompjs) & Parallel ensureQueryData vào QueryClient
import { useEffect } from 'react'
import { Client } from '@stomp/stompjs'
import {
  type QueryClient,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

const chatMessageSchema = z.object({
  id: z.number().int(),
  conversationId: z.number().int(),
  senderName: z.string(),
  content: z.string(),
  createdAt: z.string(),
})

export type ChatMessageDto = z.infer<typeof chatMessageSchema>

async function fetchConversationMessages(
  conversationId: number,
  signal?: AbortSignal
): Promise<ChatMessageDto[]> {
  const { data } = await axios.get<unknown>(
    `/api/v1/conversations/${conversationId}/messages`,
    { signal }
  )
  return z.array(chatMessageSchema).parse(data)
}

export const conversationRealtimeQueries = {
  inbox: () => ['conversations', 'inbox'] as const,
  unreadNotifications: () => ['notifications', 'unread'] as const,
  messages: (conversationId: number) =>
    queryOptions({
      queryKey: ['conversations', 'messages', conversationId] as const,
      queryFn: ({ signal }) => fetchConversationMessages(conversationId, signal),
      staleTime: 30_000,
    }),
}

export async function prefetchConversationWorkspace(
  queryClient: QueryClient,
  conversationId: number
): Promise<void> {
  await Promise.all([
    queryClient.ensureQueryData(
      conversationRealtimeQueries.messages(conversationId)
    ),
  ])
}

export function useStompConversationSync(
  conversationId: number,
  brokerURL: string,
  enabled = true
) {
  const queryClient = useQueryClient()
  const threadOptions = conversationRealtimeQueries.messages(conversationId)

  useEffect(() => {
    if (!enabled || !brokerURL || conversationId <= 0) return

    const stompClient = new Client({
      brokerURL,
      reconnectDelay: 5_000,
      onConnect: () => {
        stompClient.subscribe(
          `/topic/conversations/${conversationId}`,
          (frame) => {
            try {
              const parsed = chatMessageSchema.safeParse(JSON.parse(frame.body))
              if (!parsed.success) return

              // Single Source of Truth: ghi thẳng vào TanStack QueryClient cache
              queryClient.setQueryData(threadOptions.queryKey, (old = []) => {
                if (old.some((msg) => msg.id === parsed.data.id)) {
                  return old
                }
                return [...old, parsed.data]
              })

              void queryClient.invalidateQueries({
                queryKey: conversationRealtimeQueries.inbox(),
              })
            } catch {
              // Bỏ qua khung STOMP không hợp lệ
            }
          }
        )
      },
    })

    stompClient.activate()

    return () => {
      void stompClient.deactivate()
    }
  }, [brokerURL, conversationId, enabled, queryClient, threadOptions.queryKey])

  // Đọc trực tiếp từ QueryClient cache thay vì tạo useState trùng lặp
  return useQuery({
    ...threadOptions,
    enabled: conversationId > 0 && enabled,
  })
}
```
