# Testing, Accessibility & Toolchain (`@sqb/frontend`)

Tài liệu này mô tả cấu hình kiểm thử, ranh giới hai bộ kiểm toán tĩnh (Two-Linter Boundary) và bảng lệnh CLI thực tế của **SQB HUST Frontend (`@sqb/frontend`)** trên **Vite 5 + Vitest 2 + Playwright + Stylelint + UI Rules Linter**.

---

## 1. Testing với Vitest 2 & `@test-utils`

Mọi component Mantine và hook dữ liệu đều yêu cầu `<MantineProvider>`, `<QueryClientProvider>` và `<MemoryRouter>`. Do đó trong unit/component test cho Mantine v9 **bắt buộc** import `render`, `screen`, `userEvent` từ `@test-utils` (`src/test/test-utils/index.ts`), **không** import `render` trực tiếp từ `@testing-library/react`.

- Tệp `src/test/test-utils/render.tsx` (Phase 2) tự động khởi tạo một instance `QueryClient` cô lập cho mỗi bài test (`retry: false`, `gcTime: 0`) và bọc:
  `<MemoryRouter><QueryClientProvider client={testQueryClient}><MantineProvider theme={theme} env="test"><DatesProvider settings={{ locale: 'vi', firstDayOfWeek: 1 }}><Notifications /><ModalsProvider>{children}</ModalsProvider></DatesProvider></MantineProvider></QueryClientProvider></MemoryRouter>`
  (`env="test"` tắt transition/animation để test ổn định và chạy nhanh).
- Cấu hình [vitest.config.ts](../../vitest.config.ts) chạy trên môi trường `jsdom` với setup tại [src/test/setup.ts](../../src/test/setup.ts) và alias `@` -> `./src` (bổ sung alias `@test-utils` -> `./src/test/test-utils` ở Phase 2).
- Mẫu kiểm thử chuẩn xác nhận tích hợp Mantine v9 + `@mantine/form` + Zod v4 + `jest-axe` đặt tại `src/test/mantine-setup.test.tsx` (Phase 2), chạy chung trong lệnh `npm test`.

### Ví dụ viết test tương tác & Accessibility chuẩn

```tsx
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent } from '@test-utils'
import {
  Box,
  Button,
  Stack,
  TextInput,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'

const subjectSchema = z.object({
  subjectCode: z.string().trim().min(3, 'Mã học phần cần ít nhất 3 ký tự'),
})

function SubjectQuickForm({
  onSubmit,
}: {
  onSubmit: (values: { subjectCode: string }) => void
}) {
  const form = useForm({
    mode: 'uncontrolled',
    initialValues: { subjectCode: '' },
    validate: schemaResolver(subjectSchema, { sync: true }),
  })

  return (
    <Box component="form" onSubmit={form.onSubmit(onSubmit)} noValidate>
      <Stack gap="sm">
        <TextInput
          withAsterisk
          label="Mã học phần"
          key={form.key('subjectCode')}
          {...form.getInputProps('subjectCode')}
        />
        <Button type="submit" color="brand">
          Gửi đề xuất
        </Button>
      </Stack>
    </Box>
  )
}

describe('SubjectQuickForm', () => {
  it('hiển thị lỗi validation Zod khi submit thiếu mã học phần và đạt WCAG', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    const { container } = render(<SubjectQuickForm onSubmit={onSubmit} />)

    await user.click(screen.getByRole('button', { name: /gửi đề xuất/i }))

    expect(
      await screen.findByText(/mã học phần cần ít nhất 3 ký tự/i)
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(await axe(container)).toHaveNoViolations()
  })
})
```

### Lưu ý môi trường Test ([src/test/setup.ts](../../src/test/setup.ts))

- [src/test/setup.ts](../../src/test/setup.ts) đã nạp sẵn `@testing-library/jest-dom/vitest`, gọi `cleanup()` sau mỗi test và đăng ký đồng bộ các gói ngôn ngữ `vi` (`auth`, `validation`, `chat`, `portal`, `gamification`, `academic`) để assertion i18n không bị chờ Suspense bất đồng bộ.
- [src/test/setup.ts](../../src/test/setup.ts) đã nạp sẵn matcher `toHaveNoViolations` từ `jest-axe` (`^11.0.0`) và polyfill `window.matchMedia` (hàm thường an toàn với `vi.restoreAllMocks()`), `ResizeObserver`, `document.fonts`, `HTMLElement.prototype.scrollIntoView` (bọc kiểm tra `typeof window !== 'undefined'`).
- Khi test `Modal`, `Drawer`, `Menu`, `Popover`, hoặc `Select` (dùng Portal render vào `document.body`), dùng `screen.getBy...` hoặc `within(document.body)` thay vì query giới hạn trong `container`.
- Tham khảo hướng dẫn test chính thức của Mantine tại [`https://mantine.dev/guides/vitest/`](https://mantine.dev/guides/vitest/).

---

## 2. E2E Testing (Playwright) & Storybook `[Target]`

- **Playwright E2E (`@playwright/test` `1.64.1`)**: Đã cấu hình sẵn trong repo (`playwright.config.ts`), chạy qua lệnh `npm run test:ui` để xác minh luồng đăng nhập, làm bài luyện tập, thi thử và kiểm duyệt câu hỏi trên trình duyệt thực.
- **Storybook (`@storybook/react-vite`) — `[Target]` (Hoãn cài)**: Chưa cài đặt trong [package.json](../../package.json). Khi đội ngũ quyết định kích hoạt Storybook ở giai đoạn sau, đặt tệp `<ComponentName>.stories.tsx` cạnh component và bọc decorator `<MantineProvider theme={theme}>` đồng bộ với [src/styles/globals.css](../../src/styles/globals.css).

---

## 3. Ranh Giới Hai Bộ Linter (Two-Linter Boundary) & Bảng Lệnh CLI

Trong quá trình chuyển đổi từ giao diện Tailwind/Radix cũ sang Mantine v9 Zero-Hex, `@sqb/frontend` vận hành **2 bộ kiểm toán tĩnh tách biệt ranh giới rõ ràng**:

### A. Bộ Linter 1 — Mantine v9 Zero-Hex (`ui:lint` + `stylelint`)

- **Stylelint ([.stylelintrc.json](../../.stylelintrc.json))**: Chạy `stylelint` (`^17.16.0`) + `stylelint-config-standard` (`^40.0.0`) trên `src/**/*.module.css` — cấm mã màu HEX và hàm `rgb()`/`rgba()`/`hsl()`/`hsla()`, đồng thời hỗ trợ đầy đủ `rem()`, `em()`, `light-dark()`, `@mixin` và `$mantine-breakpoint-*`.
- **UI Rules Linter ([scripts/check-ui-rules.mjs](../../scripts/check-ui-rules.mjs))**: Kiểm tra tự động 9 nhóm luật Mantine v9 Zero-Hex (`SEM-HTML-001..003`, `SEM-TOKEN-001..004`, `SEM-TOKEN-006`, `SEM-TOKEN-008`, `SEM-GOV-001`):
  - `npm run ui:lint` — Quét phạm vi mặc định gồm các tệp do Mantine v9 quản lý (`src/theme.ts`, `src/styles/*.module.css`, `src/test/test-utils/`, `src/test/mantine-setup.test.tsx`).
  - `npm run ui:lint -- src/pages/QuestionsPage.tsx src/components/questions/` — Quét các tệp/thư mục vừa tạo mới hoặc vừa chuyển đổi sang Mantine v9.
  - `npm run ui:lint -- --all` — Quét toàn bộ thư mục `src/`.
  - `npm run ui:lint -- --strict-expiry` — Đẩy mọi chú thích ngoại lệ `rogym-convention-exempt` quá hạn `until: YYYY-MM-DD` thành lỗi exit code `1`.

### B. Bộ Linter 2 — Bảo vệ Kiến trúc & Tệp Legacy (`audit:strict`)

- **Convention Audit ([scripts/audit-conventions.mjs](../../scripts/audit-conventions.mjs))**: Kiểm toán 64 quy chuẩn kiến trúc, bảo mật, state, form, a11y, testing và kiểm soát baseline ratchet (`scripts/audit-baseline.json`) trên các tệp legacy chưa chuyển đổi hoàn toàn.
- **Docs Integrity ([scripts/verify-docs-integrity.mjs](../../scripts/verify-docs-integrity.mjs))**: Chạy 14 nhóm kiểm tra toàn vẹn tài liệu (liên kết tương đối, mục lục GFM, cấm raw emoji, cấm thuật ngữ dự án mẫu, đồng bộ 131 Core Rule IDs, kiểm tra code block qua `analyzeSource()`).

### Bảng lệnh CLI chuẩn (chạy từ thư mục gốc repo)

| Lệnh                                | Tác dụng                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev`                       | Khởi động Vite 5 dev server tại `http://localhost:5173` (proxy `/api` tới backend SQB)     |
| `npm run type-check`                | Kiểm tra kiểu TypeScript toàn dự án (`tsc --noEmit`)                                       |
| `npm run lint`                      | Chạy ESLint 8 trên `src/**/*.ts,.tsx`                                                      |
| `npm run format`                    | Format mã nguồn bằng Prettier (`semi: false`, `singleQuote: true`, `trailingComma: 'es5'`) |
| `npm run stylelint`                 | Kiểm tra toàn bộ `src/**/*.module.css` theo `.stylelintrc.json`                            |
| `npm run ui:lint`                   | Chạy [scripts/check-ui-rules.mjs](../../scripts/check-ui-rules.mjs) cho phạm vi Mantine v9 |
| `npm run audit:strict`              | Chạy [scripts/audit-conventions.mjs](../../scripts/audit-conventions.mjs) (64 rules + baseline) |
| `npm run verify:docs`               | Chạy [scripts/verify-docs-integrity.mjs](../../scripts/verify-docs-integrity.mjs) kiểm toán tài liệu |
| `npm test`                          | Chạy toàn bộ unit/component tests (`vitest run`, gồm `docs-integrity.test.ts` & Mantine tests) |
| `npm run test:watch`                | Chạy Vitest ở chế độ watch khi phát triển                                                  |
| `npm run test:coverage`             | Xuất báo cáo độ phủ kiểm thử (`v8` coverage)                                               |
| `npm run test:ui`                   | Chạy Playwright end-to-end tests                                                           |
| `npm run build`                     | Kiểm tra TypeScript và build production Vite 5 (`tsc && vite build`)                       |
| `npm run preview`                   | Xem trước bản build production cục bộ bằng Vite preview                                    |
