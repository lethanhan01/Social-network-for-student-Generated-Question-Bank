# Chuyên Đề 11: Hợp Đồng API, Khả Năng Chịu Lỗi & Xử Lý Ngoại Tuyến (`API-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [State Management (TanStack Query & STOMP)](../01-foundations/state-management.md) | [Security & Auth (`SEC-*`)](./security-and-auth.md) | [Testing & QA](./testing-and-qa.md) | [Coding Standards (`STD-*`)](../01-foundations/coding-standards.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **12 mã quy chuẩn `API-001` đến `API-012`**, chuẩn hóa hợp đồng OpenAPI staging, tầng Axios client (`src/services/api.ts`) + 20 domain services (`src/services/*.service.ts`), xử lý lỗi `ApiClientError` / RFC 7807-9457, hủy request `AbortSignal`, retry `backoff-retry.ts`, khử trùng lặp TanStack Query v5 (`client-swr-dedup`), tải song song `Promise.all` (`async-parallel`), và UX ngoại tuyến bằng `useNetwork()` (`@mantine/hooks`).  
> **Cơ sở tham chiếu quốc tế:**
>
> - [RFC 9457 — Problem Details for HTTP APIs](https://datatracker.ietf.org/doc/html/rfc9457)
> - [SQB HUST Staging OpenAPI 3.1 Spec](https://hieudv.id.vn/api/v1/docs/openapi.json)
> - [TanStack Query v5 — Query Deduplication, Caching & Retry](https://tanstack.com/query/v5/docs/framework/react/guides/query-retries)
> - [Mantine v9 Hooks — `useNetwork`](https://mantine.dev/hooks/use-network/)
> - [MDN Web Docs — `AbortController` & `AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)
> - [Vercel React Best Practices (`async-parallel`, `client-swr-dedup`)](../../.agents/skills/vercel-react-best-practices/SKILL.md)

---

## MỤC LỤC

1. [Triết Lý Giao Tiếp Mạng & Đường Ống Request 4 Lớp Chuẩn](#1-triết-lý-giao-tiếp-mạng-đường-ống-request-4-lớp-chuẩn)
2. [Bộ 12 Quy Chuẩn SSOT `API-001` Đến `API-012`](#2-bộ-12-quy-chuẩn-ssot-api-001-đến-api-012)
3. [Case Study Tự Chứa: Service Axios + Zod v4 + `AbortSignal`, `Promise.all` & Offline UX `useNetwork`](#3-case-study-tự-chứa-service-axios-zod-v4-abortsignal-promiseall-offline-ux-usenetwork)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (10 Tiêu Chí)](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate-10-tiêu-chí)

---

## 1. Triết Lý Giao Tiếp Mạng & Đường Ống Request 4 Lớp Chuẩn

Mọi giao tiếp HTTP giữa **SQB HUST Frontend (`@sqb/frontend`)** và Spring Boot Backend (`/api/v1`) bắt buộc đi qua **kiến trúc 4 lớp thống nhất**: **UI Component (Mantine v9)** -> **TanStack Query v5 Hook (`src/lib/query-keys.ts`, 17 domains)** -> **20 Domain Services (`src/services/*.service.ts`)** -> **Axios Client lõi (`src/services/api.ts`)**. Kiến trúc này đảm bảo kiểu DTO chặt chẽ, tự động bóc tách `GlobalResponse<T>`, hủy request bằng `AbortSignal`, xoay vòng token an toàn qua Mutex 401 refresh, và phản hồi nhất quán khi mất mạng.

```mermaid
sequenceDiagram
    participant UI as Mantine Component / TanStack Query Hook
    participant Svc as Domain Service (src/services/*.service.ts)
    participant Axios as Axios Client (src/services/api.ts)
    participant API as Spring Boot Backend (/api/v1)

    UI->>Svc: Gọi hàm domain service (+ signal?: AbortSignal từ queryFn)
    Svc->>Axios: Request (Bearer JWT + X-Device-Id + withCredentials: true)
    Axios->>API: HTTP Request
    alt 401 Unauthorized (ngoài /auth/login, /auth/refresh)
        Axios->>API: POST /auth/refresh (Mutex refreshPromise — 1 lần duy nhất)
        alt Refresh OK
            Axios->>API: Replay request gốc với access_token mới
        else Refresh Fail
            Axios-->>UI: clearAuth() + notifyLogout() + throw error
        end
    else 4xx / 5xx Error
        Axios-->>UI: Chuẩn hóa qua ApiClientError / rfc7807-parser.ts / api-error.ts
    else 200 / 201 OK
        API-->>Svc: GlobalResponse<T> -> requestData<T>() + Zod v4 validate
        Svc-->>UI: Typed DTO -> QueryClient cache & deduping
    end
```

---

## 2. Bộ 12 Quy Chuẩn SSOT `API-001` Đến `API-012`

<a id="api-001"></a>

### 2.1. `API-001` — Phát Triển Contract-First Từ OpenAPI Staging (`ERROR` · `[Active Spec / Target Codegen]`)

Đặc tả OpenAPI 3.1 của SQB HUST Backend tại `https://hieudv.id.vn/api/v1/docs/openapi.json` là nguồn chân lý hợp đồng duy nhất giữa Frontend và Backend. Toàn bộ DTO tại `src/types/` phải bám sát vỏ bọc chuẩn `GlobalResponse<T>` (`{ code, message, data }`) và được bóc tách sạch qua `requestData<T>()` trong [`src/services/api.ts`](../../src/services/api.ts). Mục tiêu `[Target Standard]` là tự động sinh TypeScript DTO từ OpenAPI spec (`openapi-typescript`) để phát hiện breaking changes ngay tại bước `npm run type-check`.

<a id="api-002"></a>

### 2.2. `API-002` — Chuẩn Hóa Schema Lỗi API (`ApiClientError` & RFC 7807/9457) (`ERROR` · `[Active]`)

- **Hạ tầng đang hoạt động (`[Active]`):** Kết hợp [`src/lib/rfc7807-parser.ts`](../../src/lib/rfc7807-parser.ts) (`ProblemDetailsError`, `parseProblemDetails`, `getFriendlyErrorMessage`) và [`src/lib/api-error.ts`](../../src/lib/api-error.ts) (`getApiError`, `isNetworkError`, `getApiErrorCode`, `isApiConflict` ánh xạ sang i18n `error.api.${code}`).
- **Lớp lỗi thống nhất (`ApiClientError`):** Chuẩn hóa đầy đủ `statusCode`, `errorCode`, `details?: Record<string, string[]>`, và `requestId` để ánh xạ lỗi validation trực tiếp xuống từng field của `@mantine/form`. Cấm bóc tách lỗi ad-hoc kiểu `error.response.data.message` (kiểm soát bởi rule `NO_NON_RFC_ERROR_FORMAT`).

<a id="api-003"></a>

### 2.3. `API-003` — Tiếp Nhận & Chuyển Tiếp `signal?: AbortSignal` (`ERROR` · `[Active]`)

100% hàm tìm kiếm, lọc danh sách và đọc dữ liệu trong `src/services/*.service.ts` bắt buộc nhận tham số `{ signal?: AbortSignal }` và chuyển tiếp vào config của Axios (`api.get(url, { params, signal })`), nhận `signal` trực tiếp từ `queryFn: ({ signal }) => ...` của TanStack Query v5. Điều này triệt tiêu race condition khi sinh viên gõ tìm kiếm câu hỏi/môn học hoặc chuyển route nhanh (khớp [`STD-ASYNC-001`](../01-foundations/coding-standards.md#std-async-001) và rule `NO_BYPASS_ABORT_SIGNAL`).

<a id="api-004"></a>

### 2.4. `API-004` — Thử Lại Thích Ứng (`backoff-retry.ts`) & `Idempotency-Key` (`WARN` · `[Active / Target]`)

- **Exponential Backoff + Full Jitter (`[Active]`):** Sử dụng [`src/utils/backoff-retry.ts`](../../src/utils/backoff-retry.ts) (`retryWithBackoff` với `crypto.getRandomValues` cho Full Jitter) để thử lại có kiểm soát đối với các lỗi tạm thời (`502`, `503`, `504`, `ERR_NETWORK`, timeout). **Tuyệt đối không retry** lỗi client `400`/`401`/`403`/`404`/`409`/`422`.
- **Chống trùng Mutation (`Idempotency-Key` · `[Target Standard]`):** Các mutation quan trọng (nộp phiên đề xuất câu hỏi, nộp bài luyện tập, sinh đề thi, mua vật phẩm cửa hàng) gửi kèm header `Idempotency-Key` (UUID v4) nhằm chống tạo trùng bản ghi khi người dùng bấm lặp hoặc mạng chập chờn.

<a id="api-005"></a>

### 2.5. `API-005` — Giám Sát Kết Nối Mạng Bằng `useNetwork()` (`WARN` · `[Target Standard — Mantine v9]`)

Thay vì tự gắn `window.addEventListener('online' | 'offline')` và dựng banner bằng raw HTML/Tailwind, chuẩn Mantine v9 sử dụng trực tiếp hook **`useNetwork()`** từ `@mantine/hooks` kết hợp `<Alert color="warning" variant="light" role="alert">` hoặc `@mantine/notifications` để thông báo mất mạng và khóa tạm các nút submit nhạy cảm.

<a id="api-006"></a>

### 2.6. `API-006` — Hàng Đợi Thao Tác Ngoại Tuyến & Lưu Nháp An Toàn (`WARN` · `[Target Standard]`)

Với các thao tác soạn thảo dài dễ mất công sức khi Wi-Fi giảng đường/ký túc xá gián đoạn (như sinh viên soạn bộ câu hỏi đề xuất hoặc bài viết học thuật), lưu nháp cục bộ vào `sessionStorage`/`IndexedDB` kèm `idempotencyKey` ổn định, cấu hình TanStack Query phù hợp để đồng bộ lại an toàn khi `network.online === true`.

<a id="api-007"></a>

### 2.7. `API-007` — Cấm Gọi Axios Trực Tiếp & Hardcode Endpoint URL Trong UI (`ERROR` · `[Active]`)

100% lời gọi HTTP phải đi qua **20 domain services** tại [`src/services/`](../../src/services/README.md) (`auth`, `device`, `user`, `relationship`, `post`, `comment`, `reaction`, `feed`, `chat`, `course`, `session`, `review`, `practice`, `exam`, `gamification`, `cosmetic`, `media-upload`, `utility`, `notification`, `websocket`) thông qua instance `api` duy nhất trong [`src/services/api.ts`](../../src/services/api.ts) (`resolveApiBaseUrl(import.meta.env.VITE_API_URL)`). Cấm import `axios` trực tiếp hoặc hardcode `/api/v1/...` trong pages/components/hooks (kiểm soát cứng bởi `NO_DIRECT_AXIOS_IN_UI`, `NO_HARDCODED_API_URL`, `NO_UI_IN_SERVICE`, `NO_RAW_AXIOS_RESPONSE`).

<a id="api-008"></a>

### 2.8. `API-008` — Xác Thực Phản Hồi API Bằng Zod v4 Tại Tầng Service (`WARN` · `[Active cho code mới]`)

Với các payload phức tạp hoặc nhạy cảm về cấu trúc (đề thi tự sinh, thống kê độ khó câu hỏi, hồ sơ thẩm định câu hỏi), bắt buộc gọi `schema.parse(raw)` bằng **Zod v4** ngay tại biên service trước khi trả về TanStack Query cache thay vì ép kiểu lỏng lẻo `as ResponseDto`.

<a id="api-009"></a>

### 2.9. `API-009` — Phân Tầng `staleTime`, `gcTime` & `refetchOnWindowFocus` Trên TanStack Query v5 (`WARN` · `[Active]`)

Cấu hình cache TanStack Query v5 theo mức độ biến động của từng domain dữ liệu thay vì dùng một ngưỡng duy nhất:

- **Dữ liệu biến động nhanh** (hàng đợi phiên chờ giảng viên duyệt, số thông báo mới, bảng xếp hạng): `staleTime: 5_000`–`30_000`, `refetchOnWindowFocus: true`.
- **Cấu hình mặc định toàn SPA (`src/main.tsx`):** `staleTime: 5 * 60_000` (5 phút), `gcTime: 30 * 60_000` (30 phút), `refetchOnWindowFocus: false`, `retry: 1`.
- **Danh mục tham chiếu ít biến động** (danh sách môn học HUST, khung huy hiệu, chi tiết đề thi đã xuất): `staleTime: 10 * 60_000`, `refetchOnWindowFocus: false`.

<a id="api-010"></a>

### 2.10. `API-010` — Chuẩn Hóa Mock Service Worker (`msw` v2) (`ERROR` · `[Target Standard]`)

Khi mở rộng bộ integration tests đa-endpoint cho các luồng phức tạp (thẩm định câu hỏi, sinh đề thi, luyện tập), cài đặt `msw` v2 (`msw/node`) để giả lập HTTP 401 refresh, 422 validation Problem Details, 429 rate-limit, và 503 timeout ở đúng tầng mạng thay vì stub sâu vào nội bộ Axios.

<a id="api-011"></a>

### 2.11. `API-011` — Triệt Tiêu Request Waterfall Qua Parallel Fetching (`async-parallel`) (`ERROR` · `[Active]`)

Áp dụng trực tiếp quy tắc `async-parallel` từ `vercel-react-best-practices`: khi nhiều lời gọi bất đồng bộ độc lập nhau (ví dụ tải song song danh sách môn học đã ghi danh và tiến độ luyện tập của sinh viên), bắt buộc thực thi đồng thời bằng `Promise.all` (hoặc `Promise.allSettled` / khai báo song song các hook `useQuery`) thay vì chuỗi `await` nối tiếp gây cộng dồn độ trễ mạng.

<a id="api-012"></a>

### 2.12. `API-012` — Khử Trùng Lặp Request Tại Client Với TanStack Query (`client-swr-dedup`) (`WARN` · `[Active]`)

Áp dụng nguyên tắc `client-swr-dedup` từ `vercel-react-best-practices`: khi nhiều component trên cùng màn hình (Header, Sidebar, Dashboard Widget) cùng cần một tài nguyên, tất cả gọi chung `useQuery` + `queryOptions()` với khóa từ bộ **`queryKeys` factory (17 domains)** tại [`src/lib/query-keys.ts`](../../src/lib/query-keys.ts) để TanStack Query tự động khử trùng lặp in-flight thành duy nhất 1 HTTP request.

---

## 3. Case Study Tự Chứa: Service Axios + Zod v4 + `AbortSignal`, `Promise.all` & Offline UX `useNetwork`

### Mẫu 1: Domain Service Axios Với `AbortSignal`, Zod v4, `ApiClientError` & `Promise.all`

```ts
// Incorrect: Gọi nối tiếp tạo request waterfall 3 round-trip (vi phạm API-011)
import axios from 'axios'

async function loadStudyHubBad(baseUrl: string) {
  const subjects = await axios.get(`${baseUrl}/subjects`)
  const submissions = await axios.get(`${baseUrl}/sessions/my-submissions`)
  const exams = await axios.get(`${baseUrl}/lecturer/exams/my-exams`)
  return {
    subjects: subjects.data,
    submissions: submissions.data,
    exams: exams.data,
  }
}

// Correct: Axios instance + AbortSignal + Zod v4 validation + Promise.all song song
import type { AxiosInstance } from 'axios'
import { z } from 'zod'

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode?: string,
    public readonly details?: Record<string, string[]>,
    public readonly requestId?: string
  ) {
    super(message)
    this.name = 'ApiClientError'
  }
}

const questionSummarySchema = z.object({
  id: z.number(),
  subjectCode: z.string(),
  content: z.string(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
})

const questionListEnvelopeSchema = z.object({
  code: z.string(),
  message: z.string(),
  data: z.array(questionSummarySchema),
})

export type QuestionSummary = z.infer<typeof questionSummarySchema>

export async function fetchSubjectQuestions(
  client: AxiosInstance,
  subjectId: number,
  keyword: string,
  options?: { signal?: AbortSignal }
): Promise<QuestionSummary[]> {
  const response = await client.get<unknown>(`/subjects/${subjectId}/questions`, {
    params: keyword.trim() ? { q: keyword.trim() } : undefined,
    signal: options?.signal,
  })

  const parsed = questionListEnvelopeSchema.safeParse(response.data)
  if (!parsed.success) {
    throw new ApiClientError(
      'Cấu trúc dữ liệu câu hỏi từ máy chủ không hợp lệ',
      response.status,
      'ERR_CONTRACT_MISMATCH'
    )
  }

  return parsed.data.data
}

export async function loadStudyHubParallel<TSubjects, TSubmissions, TExams>(
  loadSubjects: () => Promise<TSubjects>,
  loadSubmissions: () => Promise<TSubmissions>,
  loadExams: () => Promise<TExams>
): Promise<{ subjects: TSubjects; submissions: TSubmissions; exams: TExams }> {
  const [subjects, submissions, exams] = await Promise.all([
    loadSubjects(),
    loadSubmissions(),
    loadExams(),
  ])
  return { subjects, submissions, exams }
}
```

### Mẫu 2: Cảnh Báo Ngoại Tuyến Chuẩn Mantine v9 (`mantine.dev/hooks/use-network/`)

```tsx
// Correct: Giám sát kết nối mạng bằng useNetwork (@mantine/hooks) + Alert Zero-Hex
import { Alert, Button, Group, Text } from '@mantine/core'
import { useNetwork } from '@mantine/hooks'
import { IconRefresh, IconWifiOff } from '@tabler/icons-react'

export function NetworkStatusAlert({ onRetry }: { onRetry: () => void }) {
  const network = useNetwork()

  if (network.online) return null

  return (
    <Alert
      color="warning"
      variant="light"
      role="alert"
      title="Mất kết nối mạng"
      icon={<IconWifiOff size={18} stroke={1.5} aria-hidden="true" />}
    >
      <Group justify="space-between" align="center" gap="sm">
        <Text size="sm">
          Nội dung câu hỏi đang soạn được giữ an toàn. Vui lòng kiểm tra kết nối
          và thử lại.
        </Text>
        <Button
          size="xs"
          color="brand"
          variant="light"
          leftSection={
            <IconRefresh size={14} stroke={1.5} aria-hidden="true" />
          }
          onClick={onRetry}
        >
          Thử lại
        </Button>
      </Group>
    </Alert>
  )
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--- | :--- | :--- |
| Gọi API trong UI Component | Import `axios` hoặc hardcode `/api/v1/posts` trong page/hook | Gọi qua 20 domain services tại `src/services/*.service.ts` (`API-007`) |
| Tải nhiều API độc lập | `await getSubjects(); await getSubmissions(); await getExams()` | Chạy song song qua `Promise.all` hoặc các `useQuery` độc lập (`API-011`) |
| Tìm kiếm câu hỏi/môn học | Không truyền `AbortSignal` khiến phản hồi cũ ghi đè kết quả mới | Chuyển tiếp `signal` từ `queryFn` vào Axios config (`API-003`) |
| Bóc tách lỗi HTTP | Truy cập ad-hoc `err.response?.data?.message` rải rác | Dùng `parseProblemDetails` (`rfc7807-parser.ts`) / `getApiError` (`API-002`) |
| Đọc JSON phản hồi phức tạp | Ép kiểu thô `response.data.data as ExamDto` không kiểm tra | Xác thực bằng Zod v4 `schema.safeParse` tại tầng service (`API-008`) |
| Cảnh báo mất mạng trên UI | Tự gắn `window.addEventListener('offline')` + raw HTML banner | Dùng `useNetwork()` (`@mantine/hooks`) + `<Alert color="warning">` (`API-005`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

### Bảng Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm toán | Công cụ & Rule ID | Lệnh thực thi |
| :--- | :--- | :--- |
| Kiểm tra kiểu DTO, `AbortSignal`, `GlobalResponse<T>` | TypeScript 5 (`tsc --noEmit`) | `npm run type-check` |
| Cấm Axios trực tiếp trong UI, hardcode URL, thiếu `AbortSignal`, raw `AxiosResponse`, ad-hoc error | `scripts/audit-conventions.mjs` (`NO_DIRECT_AXIOS_IN_UI`, `NO_HARDCODED_API_URL`, `NO_BYPASS_ABORT_SIGNAL`, `NO_RAW_AXIOS_RESPONSE`, `NO_NON_RFC_ERROR_FORMAT`, `NO_UI_IN_SERVICE`) | `npm run audit:strict` |
| Kiểm thử đơn vị service, `rfc7807-parser`, `api-error`, `backoff-retry`, `query-keys` | Vitest 2.1 | `npm test` |
| Kiểm tra UI cảnh báo lỗi/offline chuẩn Mantine v9 Zero-Hex | `scripts/check-ui-rules.mjs` | `npm run ui:lint -- <files>` |

### Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Service Boundary (`API-007`):** Không import `axios` trực tiếp và không hardcode `/api/v1/...` trong `src/pages/`, `src/components/`, `src/hooks/`.
- [ ] **2. Structured Error (`API-002`):** Mọi lỗi HTTP đi qua `rfc7807-parser.ts` / `api-error.ts` / `ApiClientError`, không truy cập ad-hoc `err.response.data.message`.
- [ ] **3. AbortSignal Ready (`API-003`):** 100% hàm đọc/tìm kiếm mới trong `src/services/*.service.ts` nhận và chuyển tiếp `signal?: AbortSignal`.
- [ ] **4. Backoff & Idempotency (`API-004`):** Lỗi mạng tạm thời dùng `retryWithBackoff` (không retry 4xx); mutation trọng yếu lên kế hoạch gắn `Idempotency-Key`.
- [ ] **5. Zod Edge Validation (`API-008`):** Payload quan trọng/phức tạp được xác thực bằng Zod v4 tại tầng service.
- [ ] **6. Granular Cache (`API-009`):** Chọn đúng `staleTime`, `gcTime`, và `refetchOnWindowFocus` theo độ biến động tài nguyên.
- [ ] **7. Zero Waterfalls (`API-011`):** Các request độc lập chạy song song qua `Promise.all` hoặc song song `useQuery`.
- [ ] **8. Client Deduping (`API-012`):** Component dùng chung `useQuery` + `queryOptions()` với 17-domain `queryKeys` factory (`src/lib/query-keys.ts`).
- [ ] **9. Offline UX (`API-005`):** Trạng thái mất mạng dùng `useNetwork()` (`@mantine/hooks`) + `<Alert color="warning">` / `@mantine/notifications`.
- [ ] **10. Verification Clean:** `npm run type-check`, `npm run audit:strict`, và `npm test` pass 100%.
