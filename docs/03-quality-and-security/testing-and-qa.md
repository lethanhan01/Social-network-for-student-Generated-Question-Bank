# Chuyên Đề 10: Chiến Lược Kiểm Thử 4 Tầng & Đảm Bảo Chất Lượng (Testing & QA)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Testing & Toolchain (`docs/mantine/03`)](../mantine/03-testing-and-tooling.md) | [Accessibility (`A11Y-*`)](../02-ui-and-design-system/accessibility.md) | [API Contracts & Resilience (`API-*`)](./api-contracts-and-resilience.md) | [Coding Standards (`STD-*`)](../01-foundations/coding-standards.md)  
> **Trạng thái thực thi:** Vitest 2.1 (`jsdom`), `@testing-library/react` 16, `@testing-library/user-event`, Playwright 1.64 E2E (`e2e/*.e2e.mjs`), `src/test/query-test-utils.tsx`, và `src/test/docs-integrity.test.ts` đang hoạt động `[Active in Codebase]`; wrapper `@test-utils` (`src/test/test-utils/render.tsx`) tích hợp `MantineProvider env="test"`, `jest-axe`, MSW v2, và Storybook (`@storybook/react-vite`) là `[Target Standard — Phase 2 / Deferred]`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Mantine v9 — Testing with Vitest](https://mantine.dev/guides/vitest/)
> - [Testing Library — Guiding Principles & Query Priority](https://testing-library.com/docs/queries/about#priority)
> - [Vitest 2.x Documentation — Test Environment & Coverage](https://vitest.dev/guide/)
> - [Playwright Documentation — Best Practices](https://playwright.dev/docs/best-practices)

---

## MỤC LỤC

1. [Triết Lý Kiểm Thử Doanh Nghiệp & Kim Tự Tháp 4 Tầng](#1-triết-lý-kiểm-thử-doanh-nghiệp-kim-tự-tháp-4-tầng)
2. [Cấu Hình Vitest 2.1, `@test-utils` & Kiểm Thử Portal Mantine v9](#2-cấu-hình-vitest-21-test-utils-kiểm-thử-portal-mantine-v9)
3. [Thứ Tự Ưu Tiên Accessible Queries, Async Assertions & Mocking Boundaries](#3-thứ-tự-ưu-tiên-accessible-queries-async-assertions-mocking-boundaries)
4. [Case Study Chuẩn `mantine.dev/guides/vitest/`: Portal Modal, Form Zod v4 & `jest-axe`](#4-case-study-chuẩn-mantinedevguidesvitest-portal-modal-form-zod-v4-jest-axe)
5. [Định Hướng Coverage, Playwright E2E & Storybook `[Target]`](#5-định-hướng-coverage-playwright-e2e-storybook-target)
6. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#6-bảng-đối-chiếu-anti-pattern-vs-best-practice)
7. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (12 Tiêu Chí DoD)](#7-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate-12-tiêu-chí-dod)

---

## 1. Triết Lý Kiểm Thử Doanh Nghiệp & Kim Tự Tháp 4 Tầng

Nguyên tắc cốt lõi của kiểm thử tại **SQB HUST (`@sqb/frontend`)** là **User-Centric Testing (kiểm thử hành vi người dùng thực)** thay vì kiểm thử chi tiết triển khai nội bộ (tên class CSS, tên biến state cục bộ). Bộ test độc lập với chi tiết DOM nội bộ giúp đội ngũ tự tin migrate màn hình Ngân hàng câu hỏi, Thẩm định của giảng viên, Luyện tập và Diễn đàn học thuật từ hệ legacy sang **Mantine v9 Zero-Hex** mà không làm sai lệch hành vi nghiệp vụ.

```mermaid
flowchart TD
    L4["Tầng 4 — E2E Critical Flows [Active]<br/>Playwright 1.64 (e2e/*.e2e.mjs — npm run test:ui)<br/>Auth -> Đề xuất câu hỏi -> Giảng viên thẩm định -> Luyện tập & Sinh đề thi"]
    L3["Tầng 3 — Network Integration & Storybook Visual/A11y [Target]<br/>MSW v2 (msw/node) + Storybook (@storybook/react-vite) [Deferred]"]
    L2["Tầng 2 — Unit & Component Tests [Active / Phase 2]<br/>Vitest 2.1 (jsdom) + @test-utils (src/test/test-utils/render.tsx) + jest-axe<br/>(QueryClientProvider + MemoryRouter + MantineProvider env=test)"]
    L1["Tầng 1 — Static Analysis Gate [Active / Phase 2]<br/>type-check + lint + audit:strict + verify:docs + stylelint + ui:lint"]

    L1 --> L2 --> L3 --> L4
```

---

## 2. Cấu Hình Vitest 2.1, `@test-utils` & Kiểm Thử Portal Mantine v9

> Xem cấu hình chi tiết và bảng lệnh CLI đầy đủ tại [Testing & Toolchain (`docs/mantine/03`)](../mantine/03-testing-and-tooling.md).

### 2.1. Hạ Tầng Vitest 2.1 Hiện Hành (`[Active in Codebase]`) & Nâng Cấp Phase 2

- **Runner & Môi trường ([`vitest.config.ts`](../../vitest.config.ts)):** Chạy trên `jsdom 25` cùng `@vitejs/plugin-react`, alias `@ -> ./src`, và bộ đo coverage `@vitest/coverage-v8` (`npm run test:coverage`).
- **Setup toàn cục ([`src/test/setup.ts`](../../src/test/setup.ts)):** Nạp `@testing-library/jest-dom/vitest`, gọi `cleanup()` trong `afterEach`, và đăng ký đồng bộ các gói ngôn ngữ tiếng Việt (`auth`, `validation`, `chat`, `portal`, `gamification`, `academic`) vào `i18next` để bài test không bị treo bởi async Suspense.
- **Test Wrapper chuẩn Mantine v9 ([`src/test/test-utils/render.tsx`](../../src/test/test-utils/render.tsx)):** Hợp nhất `QueryClientProvider` (`createTestQueryClient()`), `MemoryRouter`, `MantineProvider` (`theme={theme}`, `env="test"`), `DatesProvider`, `Notifications`, và `ModalsProvider`, re-export qua alias `@test-utils`.
- **Nâng cấp Phase 2 (`@test-utils` tại `src/test/test-utils/render.tsx`):** Hợp nhất `QueryClientProvider`, `MemoryRouter`, `MantineProvider` (`theme={theme}`, `env="test"`), `DatesProvider`, `Notifications`, và `ModalsProvider`, đồng thời bổ sung polyfill `matchMedia`, `ResizeObserver`, `scrollIntoView` và matcher `jest-axe` vào `src/test/setup.ts`.

### 2.2. 3 Quy Tắc Bắt Buộc Khi Test Component Mantine v9 (`mantine.dev/guides/vitest/`)

1. **Luôn import `{ render, screen, userEvent }` từ `@test-utils`:** Không import `render` trực tiếp từ `@testing-library/react` cho component Mantine v9. Cờ `env="test"` trên `MantineProvider` tắt toàn bộ CSS transition giúp test chạy nhanh và loại bỏ flaky CI.
2. **Kiểm thử Portal (`Modal`, `Drawer`, `Select`, `Menu`, `Popover`):** Mantine render lớp phủ trực tiếp vào `document.body`. Luôn truy vấn qua `screen.findByRole('dialog')` / `within(dialog)` hoặc `within(document.body)` thay vì tìm trong `container`.
3. **Môi trường Node test cho thuần logic:** Với test không cần DOM (như `rfc7807-parser.test.ts`, `backoff-retry.test.ts`, `pii-masker.test.ts`, `docs-integrity.test.ts`), có thể khai báo `// @vitest-environment node` ở đầu tệp (mọi browser polyfill trong `src/test/setup.ts` phải được bảo vệ bởi `if (typeof window !== 'undefined')`).

---

## 3. Thứ Tự Ưu Tiên Accessible Queries, Async Assertions & Mocking Boundaries

### 3.1. Thứ Tự Ưu Tiên Query (W3C APG & Testing Library)

1. `getByRole('button', { name: /phê duyệt câu hỏi/i })` — **Ưu tiên số 1**, xác minh đồng thời vai trò ngữ nghĩa ARIA và Accessible Name.
2. `getByLabelText(/mã học phần/i)` — Chuẩn bắt buộc cho mọi Mantine Input (`TextInput`, `Select`, `Textarea`, `NumberInput`).
3. `getByPlaceholderText(...)` / `getByText(...)` — Dành cho nội dung tĩnh hoặc thông điệp lỗi validation.
4. `getByTestId(...)` — **Phương án cuối cùng** chỉ khi phần tử không có vai trò ngữ nghĩa tự nhiên (như biểu đồ hoặc vùng canvas).

- **Cấm tuyệt đối:** `container.querySelector('.mantine-Button-root')` hoặc truy vấn phụ thuộc vào tên class CSS Module.

### 3.2. Async Assertions, AAA Pattern & Cách Ly State

- Khởi tạo `const user = userEvent.setup()` ở đầu test case thay cho `fireEvent`.
- Chờ DOM bất đồng bộ bằng `await screen.findBy*` hoặc `await waitFor(...)` — **cấm** `new Promise((r) => setTimeout(r, 500))` và **cấm** bọc `act()` thủ công.
- Tổ chức theo 3 bước rõ ràng: **Arrange** (chuẩn bị props/stub/store) -> **Act** (`user.type` / `user.click`) -> **Assert** (`expect(...)` + `axe(container)`).
- Reset `useAuthStore.getState().clearAuth()` và khởi tạo `QueryClient` mới trong mỗi test để tránh rò rỉ trạng thái giữa các test case.

### 3.3. Chiến Lược Mocking Boundaries (`[Active]` vs `[Target]`)

- **Hiện tại (`[Active]`):** Mock tại đúng **ranh giới dependency/mạng** thông qua prop callback (`vi.fn()`), mock domain service (`vi.spyOn`), hoặc mock STOMP client cho test chat realtime. **Tuyệt đối không mock** nội bộ `@mantine/core` hay `@mantine/form`.
- **Lộ trình (`[Target Standard]`):** Áp dụng **Mock Service Worker (`msw` v2)** chặn ở tầng mạng (`msw/node`) cho integration tests nhiều endpoint song song (xem [`API-010`](./api-contracts-and-resilience.md#api-010)).

---

## 4. Case Study Chuẩn `mantine.dev/guides/vitest/`: Portal Modal, Form Zod v4 & `jest-axe`

### Mẫu 1: Kiểm Thử Modal Portal + Focus & `jest-axe` (AAA Pattern)

```tsx
// Incorrect: Import render trực tiếp từ RTL và query bằng class nội bộ Mantine
import { render } from '@testing-library/react'
function badModalQuery(container: HTMLElement) {
  return container.querySelector('.mantine-Modal-content')
}

// Correct: Dùng @test-utils, Accessible Queries (screen/within) và jest-axe
import { describe, expect, it, vi } from 'vitest'
import { within } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Button, Modal, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { render, screen, userEvent } from '@test-utils'

function ApproveProposalAction({ onApprove }: { onApprove: () => void }) {
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <>
      <Button color="brand" variant="light" onClick={open}>
        Duyệt phiên câu hỏi
      </Button>
      <Modal opened={opened} onClose={close} title="Xác nhận phê duyệt">
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            Bộ câu hỏi này sẽ được đưa vào ngân hàng câu hỏi học phần sau khi
            phê duyệt.
          </Text>
          <Button
            color="success"
            onClick={() => {
              onApprove()
              close()
            }}
          >
            Xác nhận phê duyệt
          </Button>
        </Stack>
      </Modal>
    </>
  )
}

describe('ApproveProposalAction', () => {
  it('opens confirmation modal in Portal, triggers callback, and passes axe', async () => {
    const user = userEvent.setup()
    const handleApprove = vi.fn()

    const { container } = render(
      <ApproveProposalAction onApprove={handleApprove} />
    )

    await user.click(
      screen.getByRole('button', { name: /duyệt phiên câu hỏi/i })
    )

    const dialog = await screen.findByRole('dialog')
    const confirmBtn = within(dialog).getByRole('button', {
      name: /xác nhận phê duyệt/i,
    })

    expect(dialog).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()

    await user.click(confirmBtn)
    expect(handleApprove).toHaveBeenCalledTimes(1)
  })
})
```

### Mẫu 2: Kiểm Thử `@mantine/form` + Zod v4 Validation (Error & Happy Path)

```tsx
// Correct: Kiểm thử đủ nhánh lỗi validation Zod v4 và nhánh submit hợp lệ qua @test-utils
import { describe, expect, it, vi } from 'vitest'
import { Box, Button, Stack, TextInput } from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { render, screen, userEvent } from '@test-utils'

const proposalSchema = z.object({
  courseCode: z.string().trim().min(4, 'Mã học phần tối thiểu 4 ký tự'),
})

function QuickProposalForm({
  onSubmit,
}: {
  onSubmit: (values: z.infer<typeof proposalSchema>) => void
}) {
  const form = useForm({
    mode: 'uncontrolled',
    initialValues: { courseCode: '' },
    validate: schemaResolver(proposalSchema, { sync: true }),
  })

  return (
    <Box component="form" onSubmit={form.onSubmit(onSubmit)} noValidate>
      <Stack gap="sm">
        <TextInput
          label="Mã học phần"
          key={form.key('courseCode')}
          {...form.getInputProps('courseCode')}
        />
        <Button type="submit" color="brand">
          Tạo phiên đề xuất
        </Button>
      </Stack>
    </Box>
  )
}

describe('QuickProposalForm', () => {
  it('blocks invalid submit then submits trimmed course code when valid', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn()

    render(<QuickProposalForm onSubmit={handleSubmit} />)

    await user.click(screen.getByRole('button', { name: /tạo phiên đề xuất/i }))
    expect(
      await screen.findByText(/mã học phần tối thiểu 4 ký tự/i)
    ).toBeInTheDocument()
    expect(handleSubmit).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/mã học phần/i), '  IT4409  ')
    await user.click(screen.getByRole('button', { name: /tạo phiên đề xuất/i }))

    expect(handleSubmit).toHaveBeenCalledWith(
      { courseCode: 'IT4409' },
      expect.anything()
    )
  })
})
```

---

## 5. Định Hướng Coverage, Playwright E2E & Storybook `[Target]`

### 5.1. Ngưỡng Coverage Mục Tiêu (`[Active Tooling / Target Scope]`)

Package `@vitest/coverage-v8` đã cấu hình sẵn trong [`vitest.config.ts`](../../vitest.config.ts) (`npm run test:coverage`). Ưu tiên phủ hành vi quan trọng thay vì chạy theo số liệu hình thức:

- **Tầng utilities & domain services (`src/lib/`, `src/utils/`, `src/services/`):** >= **80%** lines/branches (xử lý lỗi RFC 7807/9457, backoff retry, PII masker, Mutex 401 refresh, parse Zod).
- **Tầng custom hooks (`src/hooks/`):** >= **75%** (TanStack Query hooks, STOMP realtime sync, URL search params, form helpers).
- **Tầng UI components & pages (`src/components/`, `src/pages/`):** Phủ 100% **3 trạng thái cốt lõi (loading, error/validation, happy path) + 0 vi phạm `jest-axe`**.

### 5.2. Playwright 1.64 E2E (`[Active in Codebase]`) & Storybook (`[Target — Deferred]`)

- **Playwright E2E ([`playwright.config.ts`](../../playwright.config.ts)):** Lệnh `npm run test:ui` khởi chạy Vite dev server (`127.0.0.1:4173`) và kiểm thử trên 2 project `desktop` (`1440x900`) và `mobile` (`375x812`, `hasTouch: true`), bảo vệ các hành trình cốt lõi: Đăng nhập -> Đề xuất câu hỏi -> Giảng viên thẩm định -> Luyện tập trắc nghiệm -> Sinh đề thi.
- **Storybook (`@storybook/react-vite`) `[Target / Deferred]`:** Chưa cài trong `package.json` ở giai đoạn hiện tại; chỉ kích hoạt sau khi hoàn tất nền tảng Mantine v9 Phase 2 để bổ sung interaction tests (`@storybook/addon-vitest`), kiểm tra A11y tự động (`@storybook/addon-a11y`), và Visual Regression.

---

## 6. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--- | :--- | :--- |
| Render component Mantine trong test | `import { render } from '@testing-library/react'` thiếu `MantineProvider` | Luôn import `{ render, screen, userEvent }` từ `@test-utils` (`env="test"`) |
| Truy vấn nội dung `Modal` / `Select` | `container.querySelector('.mantine-Modal-body')` không thấy Portal | Dùng `screen.findByRole('dialog')` và `within(dialog).getByRole(...)` |
| Chờ kết quả bất đồng bộ | `await new Promise((r) => setTimeout(r, 300))` gây flaky CI | Dùng `await screen.findBy*` hoặc `await waitFor(...)` |
| Mô phỏng thao tác gõ/nhấn | Dùng `fireEvent.change` bỏ qua chuỗi sự kiện focus/keyboard thật | Khởi tạo `const user = userEvent.setup()` và `await user.type` / `user.click` |
| Mock component UI | `vi.mock('@mantine/core')` làm vô hiệu hóa test A11y & tương tác thật | Chỉ mock tại ranh giới service/HTTP/STOMP (`vi.fn()`, `vi.spyOn`, MSW v2) |
| Trạng thái sót giữa các test | Dùng chung `QueryClient` hoặc không reset `useAuthStore` | Tạo `QueryClient` mới và gọi `clearAuth()` trong `beforeEach` |

---

## 7. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (12 Tiêu Chí DoD)

### Bảng Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Tầng kiểm thử | Công cụ | Lệnh thực thi | Trạng thái |
| :--- | :--- | :--- | :--- |
| Static Type & Lint | TypeScript 5 + ESLint 8 | `npm run type-check && npm run lint` | `[Active]` |
| Mantine v9 Zero-Hex & CSS | `scripts/check-ui-rules.mjs` + Stylelint | `npm run ui:lint && npm run stylelint` | `[Phase 2]` |
| Legacy & Architecture Audit | `scripts/audit-conventions.mjs` (64 rules) | `npm run audit:strict` | `[Active]` |
| Docs Integrity Gate | `scripts/verify-docs-integrity.mjs` (14 checks) | `npm run verify:docs` | `[Active]` |
| Unit & Component Tests | Vitest 2.1 (`jsdom`) + `@vitest/coverage-v8` | `npm test && npm run test:coverage` | `[Active]` |
| E2E User Journeys | Playwright 1.64 (`desktop` + `mobile`) | `npm run test:ui` | `[Active]` |
| Production Build | TypeScript + Vite 5 | `npm run build` | `[Active]` |

### Checklist Định Lượng PR Review Gate — Definition of Done (12 Tiêu Chí)

- [ ] **1. Type Safety:** `npm run type-check` đạt 0 lỗi, không dùng `any` (`STD-TS-001`).
- [ ] **2. ESLint & Format:** `npm run lint` đạt 0 lỗi, định dạng khớp `.prettierrc` (`semi: false`, `singleQuote: true`).
- [ ] **3. Dual UI & Architecture Gate:** `npm run ui:lint -- <files>`, `npm run stylelint`, và `npm run audit:strict` đạt 0 vi phạm mới.
- [ ] **4. `@test-utils` Wrapper:** 100% component test Mantine v9 import `{ render, screen, userEvent }` từ `@test-utils`, không dùng `render` thô từ RTL.
- [ ] **5. Accessible Queries:** Không query DOM bằng class CSS; ưu tiên `getByRole` và `getByLabelText`.
- [ ] **6. Zero Flaky Waits:** Không dùng `setTimeout` cứng hay bọc `act()` thủ công; dùng `findBy*` / `waitFor`.
- [ ] **7. Clean Mocking & State Isolation:** Chỉ mock ở ranh giới service/network/STOMP; reset `useAuthStore` và `QueryClient` sau mỗi test.
- [ ] **8. A11y Automated:** Component và form mới có assertion `expect(await axe(container)).toHaveNoViolations()`.
- [ ] **9. Edge Cases Covered:** Kiểm thử đủ 3 trạng thái: loading, error/validation, và happy path.
- [ ] **10. Unit Regression Zero:** `npm test` (bao gồm `docs-integrity.test.ts`) pass 100%.
- [ ] **11. Build Integrity:** `npm run build` hoàn tất sạch trên Vite 5 không lỗi bundle hay thiếu import.
- [ ] **12. Docs Sync:** `npm run verify:docs` pass với `Errors: 0` khi có thay đổi tài liệu.
