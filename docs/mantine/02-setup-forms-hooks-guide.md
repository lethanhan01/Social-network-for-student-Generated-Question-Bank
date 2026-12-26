# Hướng dẫn Setup Vite 5 SPA, Theme, Forms & Hooks (`Mantine v9`)

Tài liệu này mô tả cấu hình nền tảng Mantine v9 cho **SQB HUST Frontend (`@sqb/frontend`)** trên **Vite 5 + React 19 + React Router v6**, pattern chuẩn cho **Form (`@mantine/form` + Zod v4)**, **Hooks (`@mantine/hooks`)**, và trạng thái các package mở rộng trong [package.json](../../package.json).

---

## 1. Setup Vite 5 SPA, CSS Layers, PostCSS & Theme

### Thứ tự khai báo CSS Layers ([src/styles/globals.css](../../src/styles/globals.css))

Đặt `@layer mantine, components;` cùng các tệp `styles.layer.css` của Mantine v9 ở đầu [src/styles/globals.css](../../src/styles/globals.css) để CSS Modules ghi đè sạch sẽ mà không cần `!important`. Trong giai đoạn chuyển đổi song song, giữ bộ chọn `:not(.mantine-UnstyledButton-root)` trên quy tắc button unlayered cũ để tránh xung đột với `Button`/`ActionIcon`/`UnstyledButton` của Mantine:

```css
@layer mantine, components;

@import '@mantine/core/styles.layer.css';
@import '@mantine/notifications/styles.layer.css';
@import '@mantine/dropzone/styles.layer.css';
@import '@mantine/dates/styles.layer.css';
```

### Cấu hình PostCSS (`postcss.config.mjs`)

Theo hướng dẫn chính thức [`https://mantine.dev/guides/vite/`](https://mantine.dev/guides/vite/), Vite 5 tự động nạp `postcss.config.mjs` ở thư mục gốc của repo để kích hoạt `rem()`, `em()`, `light-dark()`, `@mixin hover`, và các biến `$mantine-breakpoint-*`:

```js
// postcss.config.mjs
export default {
  plugins: {
    'postcss-preset-mantine': {},
    'postcss-simple-vars': {
      variables: {
        'mantine-breakpoint-xs': '36em',
        'mantine-breakpoint-sm': '48em',
        'mantine-breakpoint-md': '62em',
        'mantine-breakpoint-lg': '75em',
        'mantine-breakpoint-xl': '88em',
      },
    },
  },
}
```

### Entrypoint SPA ([src/main.tsx](../../src/main.tsx) & [index.html](../../index.html))

- Trong [index.html](../../index.html), nạp font **Be Vietnam Pro** từ Google Fonts và giữ `<html lang="vi">` với thẻ mount `#root`.
- Trong [src/main.tsx](../../src/main.tsx), khởi tạo `i18n` trước khi render `<App />`, bọc `<BrowserRouter>`, `<MantineProvider theme={theme} defaultColorScheme="auto">`, `<DatesProvider settings={{ locale: 'vi', firstDayOfWeek: 1 }}>`, `<Notifications position="top-right" />`, `<ModalsProvider>`, và `<QueryClientProvider>`, đồng thời gắn hook `onLogout` của Zustand `authStore` để xóa sạch `queryClient` khi đăng xuất:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MantineProvider } from '@mantine/core'
import { DatesProvider } from '@mantine/dates'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { theme } from '@/theme'

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export function AppRootProviders({
  children,
}: {
  children: React.ReactNode
}) {
  const [queryClient] = React.useState(makeQueryClient)

  return (
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <MantineProvider theme={theme} defaultColorScheme="auto">
        <DatesProvider settings={{ locale: 'vi', firstDayOfWeek: 1 }}>
          <Notifications position="top-right" />
          <ModalsProvider>
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          </ModalsProvider>
        </DatesProvider>
      </MantineProvider>
    </BrowserRouter>
  )
}
```

> `MantineProvider` (`defaultColorScheme="auto"`) là nguồn sự thật duy nhất cho Light/Dark/Auto Color Scheme trên toàn ứng dụng, thay thế dần `themeStore` legacy.

### Tối ưu Bundle với `manualChunks` ([vite.config.ts](../../vite.config.ts))

Trong [vite.config.ts](../../vite.config.ts), tách chunk vendor Mantine riêng cùng các vendor hiện có (`vendor-react`, `vendor-query`, `vendor-stomp`, `vendor-zod`, `vendor-i18n`) để trình duyệt cache dài hạn ổn định:

```ts
// Đoạn cấu hình manualChunks cho Mantine v9 trong vite.config.ts
export function resolveMantineChunk(id: string): string | undefined {
  if (!id.includes('node_modules')) return undefined
  if (id.includes('@mantine/') || id.includes('@tabler/icons-react')) {
    return 'vendor-mantine'
  }
  return undefined
}
```

### Theme tập trung & Zero-Hex (`src/theme.ts`)

`src/theme.ts` tuân thủ chính sách Zero-Hex (D2): không viết HEX/RGB/HSL, không dùng `virtualColor` hay `colorsTuple`, mà ánh xạ 5 vai trò ngữ nghĩa trực tiếp từ `DEFAULT_THEME.colors` (`brand: blue`) kèm font chữ chính **Be Vietnam Pro**:

```ts
// src/theme.ts
import {
  createTheme,
  DEFAULT_THEME,
  type DefaultMantineColor,
  type MantineColorsTuple,
} from '@mantine/core'

export type SemanticColor =
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'

declare module '@mantine/core' {
  export interface MantineThemeColorsOverride {
    colors: Record<SemanticColor | DefaultMantineColor, MantineColorsTuple>
  }
}

export const theme = createTheme({
  primaryColor: 'brand',
  colors: {
    brand: DEFAULT_THEME.colors.blue,
    success: DEFAULT_THEME.colors.green,
    warning: DEFAULT_THEME.colors.yellow,
    danger: DEFAULT_THEME.colors.red,
    neutral: DEFAULT_THEME.colors.gray,
  },
  fontFamily:
    "'Be Vietnam Pro', ui-sans-serif, system-ui, -apple-system, sans-serif",
  fontFamilyMonospace:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  defaultRadius: 'md',
})
```

### Color Scheme (Light / Dark / Auto)

- Sử dụng `useMantineColorScheme()` để đổi chế độ sáng/tối (thay thế dần `themeStore` legacy).
- Trong CSS Modules, dùng các biến semantic tự thích ứng Light/Dark của Mantine (`--mantine-color-body`, `--mantine-color-default`, `--mantine-color-default-hover`, `--mantine-color-default-border`, `--mantine-color-text`, `--mantine-color-dimmed`, `--mantine-primary-color-*`, `--mantine-color-<role>-*`).
- Ngoại lệ duy nhất cho bề mặt phụ lồng nhau (_nested subtle surface_) trong `src/styles/surfaces.module.css` hoặc domain `*.module.css`:
  `background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));`
- Khi dùng `@mantine/dropzone`, đặt `pointer-events: none;` vào class `.dropzoneInner` trong `*.module.css` thay vì `style={{ pointerEvents: 'none' }}`.

---

## 2. Hướng dẫn sử dụng Forms (`@mantine/form` v9 + Zod v4)

> **Trạng thái package**: `zod` (`^4.6.7`) đã cài sẵn trong [package.json](../../package.json); `@mantine/form` được cài ở Phase 2.
> Tài liệu gốc đầy đủ: [`https://mantine.dev/form/use-form/`](https://mantine.dev/form/use-form/)

### Chuẩn Mantine v9: `mode: 'uncontrolled'` + `form.key()` + `schemaResolver`

- Luôn ưu tiên `mode: 'uncontrolled'` để tránh re-render toàn form mỗi lần gõ phím.
- Mỗi input gắn `key={form.key('path')}` và `{...form.getInputProps('path')}`.
- Validate bằng **Zod v4** qua `schemaResolver(schema, { sync: true })` (nhập trực tiếp từ `@mantine/form`).
- Wrapper form luôn dùng `<Box component="form" onSubmit={form.onSubmit(...)} noValidate>` (tuân thủ rule cấm raw HTML `<form>`).
- Kết hợp `useTranslation()` (`react-i18next`) cho nhãn và thông điệp hiển thị.

```tsx
import {
  Box,
  Button,
  Group,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

const questionProposalSchema = z.object({
  subjectCode: z.string().trim().min(3, 'Mã học phần cần ít nhất 3 ký tự'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD'], {
    error: 'Vui lòng chọn mức độ câu hỏi',
  }),
  stem: z
    .string()
    .trim()
    .min(20, 'Nội dung câu hỏi cần tối thiểu 20 ký tự'),
})

export type QuestionProposalValues = z.infer<typeof questionProposalSchema>

export function CreateQuestionProposalForm({
  onSubmit,
}: {
  onSubmit: (values: QuestionProposalValues) => Promise<void>
}) {
  const { t } = useTranslation('academic')

  const form = useForm<QuestionProposalValues>({
    mode: 'uncontrolled',
    initialValues: {
      subjectCode: '',
      difficulty: 'MEDIUM',
      stem: '',
    },
    validate: schemaResolver(questionProposalSchema, { sync: true }),
  })

  return (
    <Box component="form" onSubmit={form.onSubmit(onSubmit)} noValidate>
      <Stack gap="md">
        <TextInput
          withAsterisk
          label={t('question.subjectCodeLabel', {
            defaultValue: 'Mã học phần HUST',
          })}
          placeholder={t('question.subjectCodePlaceholder', {
            defaultValue: 'Ví dụ: IT4409 - Công nghệ Web',
          })}
          key={form.key('subjectCode')}
          {...form.getInputProps('subjectCode')}
        />

        <Select
          withAsterisk
          label={t('question.difficultyLabel', { defaultValue: 'Độ khó' })}
          data={[
            { value: 'EASY', label: 'Cơ bản (Easy)' },
            { value: 'MEDIUM', label: 'Trung bình (Medium)' },
            { value: 'HARD', label: 'Nâng cao (Hard)' },
          ]}
          key={form.key('difficulty')}
          {...form.getInputProps('difficulty')}
        />

        <Textarea
          withAsterisk
          label={t('question.stemLabel', { defaultValue: 'Nội dung câu hỏi' })}
          minRows={4}
          autosize
          key={form.key('stem')}
          {...form.getInputProps('stem')}
        />

        <Group justify="flex-end" mt="xs">
          <Button type="submit" color="brand" loading={form.submitting}>
            {t('question.submitProposal', {
              defaultValue: 'Gửi đề xuất câu hỏi',
            })}
          </Button>
        </Group>
      </Stack>
    </Box>
  )
}
```

### Các tính năng Form hay dùng & Nơi tra cứu trên `mantine.dev`

| Tính năng                            | API chính                                                                | Tài liệu `mantine.dev`                                                        |
| ------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Built-in validators                  | `isNotEmpty`, `isEmail`, `hasLength`, `isInRange`, `matches`             | [`/form/validators/`](https://mantine.dev/form/validators/)                   |
| Schema validation (Zod v4 / Valibot) | `schemaResolver(schema, { sync: true })`                                 | [`/form/schema-validation/`](https://mantine.dev/form/schema-validation/)     |
| Lỗi từ API server & trạng thái       | `form.setFieldError`, `form.setErrors`, `form.isDirty()`, `form.reset()` | [`/form/errors/`](https://mantine.dev/form/errors/)                           |
| Dynamic lists / Nested fields        | `form.insertListItem`, `form.removeListItem`, `form.reorderListItem`     | [`/form/nested/`](https://mantine.dev/form/nested/)                           |
| Chia nhỏ form nhiều tầng             | `createFormContext<Values>()` (`FormProvider`, `useFormContext`)         | [`/form/create-form-context/`](https://mantine.dev/form/create-form-context/) |
| Theo dõi giá trị ở uncontrolled mode | `form.watch('field', ({ value }) => ...)` hoặc `form.getValues()`        | [`/form/values/`](https://mantine.dev/form/values/)                           |

---

## 3. Hướng dẫn sử dụng Hooks (`@mantine/hooks`)

Trước khi tự viết state helper hoặc `useEffect` lắng nghe DOM/window, kiểm tra bảng dưới đây hoặc tra [`https://mantine.dev/hooks/package/`](https://mantine.dev/hooks/package/):

| Nhóm                  | Hook tiêu biểu                                                                                                                                   | Dùng khi nào trong SQB HUST                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| **State & UI**        | `useDisclosure`, `useToggle`, `useListState`, `usePagination`, `useCounter`                                                                      | Đóng/mở `Modal`/`Drawer`/`Popover`, quản lý danh sách phương án trắc nghiệm, phân trang         |
| **Responsive & DOM**  | `useMediaQuery`, `useMatches` _(từ `@mantine/core`)_, `useClickOutside`, `useElementSize`, `useIntersection`, `useFocusTrap`, `useReducedMotion` | Kiểm tra breakpoint, click ngoài dropdown, lazy-load cuộn vô hạn bảng tin, tôn trọng reduced motion |
| **Timing**            | `useDebouncedValue`, `useDebouncedCallback`, `useThrottledValue`, `useInterval`                                                                  | Tìm kiếm câu hỏi/học phần debounce, throttle scroll, đồng hồ đếm ngược bài thi                  |
| **Browser & Storage** | `useLocalStorage`, `useClipboard`, `useHotkeys`, `useDocumentTitle`, `useNetwork`                                                                | Lưu tùy chọn học tập, sao chép mã lớp/liên kết bài đăng, phím tắt, phát hiện ngoại tuyến        |

### 3 Pattern thực chiến hay dùng nhất

```tsx
// 1. Modal xác nhận nộp bài thi với useDisclosure
import { Button, Modal, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'

export function ConfirmSubmitExamDialog({
  onConfirm,
}: {
  onConfirm: () => void
}) {
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <>
      <Modal opened={opened} onClose={close} title="Xác nhận nộp bài thi">
        <Text size="sm" c="dimmed" mb="md">
          Sau khi nộp bài, hệ thống sẽ chấm điểm tự động và hiển thị giải thích
          chi tiết cho từng câu hỏi.
        </Text>
        <Button
          color="brand"
          fullWidth
          onClick={() => {
            onConfirm()
            close()
          }}
        >
          Nộp bài ngay
        </Button>
      </Modal>
      <Button color="brand" variant="light" onClick={open}>
        Nộp bài thi
      </Button>
    </>
  )
}
```

```tsx
// 2. Tìm kiếm ngân hàng câu hỏi với useDebouncedValue
import { useState } from 'react'
import { TextInput } from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'

export function QuestionBankSearchBox({
  onDebouncedChange,
}: {
  onDebouncedChange?: (keyword: string) => void
}) {
  const [value, setValue] = useState('')
  const [debounced] = useDebouncedValue(value, 300)

  // Truyền `debounced` vào queryKeys.questions.list({ q: debounced }) của TanStack Query
  return (
    <TextInput
      label="Tìm kiếm câu hỏi trong ngân hàng đề"
      placeholder="Nhập mã học phần hoặc từ khóa câu hỏi..."
      value={value}
      onChange={(e) => {
        const next = e.currentTarget.value
        setValue(next)
        onDebouncedChange?.(next)
      }}
      data-debounced={debounced}
    />
  )
}
```

```tsx
// 3. Responsive giá trị theo breakpoint với useMatches (mantine.dev/hooks/use-matches/)
import { Paper, Text, useMatches } from '@mantine/core'

export function ResponsiveSubjectSummaryCard({
  summary,
}: {
  summary: string
}) {
  const padding = useMatches({
    base: 'sm',
    sm: 'md',
    lg: 'lg',
  })

  return (
    <Paper withBorder p={padding} radius="md">
      <Text size="sm">{summary}</Text>
    </Paper>
  )
}
```

---

## 4. Trạng thái Package mở rộng trong [package.json](../../package.json)

Luôn đối chiếu [package.json](../../package.json) trước khi import package mới. Các gói đã cài `[Active]` và các gói `[Target]` hoãn cài được phân định rõ như sau:

| Nhu cầu                         | Trạng thái trong `@sqb/frontend`                           | Tích hợp bắt buộc                                                                                         | Tài liệu                                                                  |
| ------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Core, Hooks & Form**          | `[Active]` (`@mantine/core`, `@mantine/hooks`, `@mantine/form` `^9.9.2`) | Import `@mantine/core/styles.layer.css` trong `src/styles/globals.css`, bọc `<MantineProvider>`           | [`/guides/vite/`](https://mantine.dev/guides/vite/)                       |
| **Icons**                       | `[Active]` (`@tabler/icons-react` `^3.62.0`, thay thế dần `lucide-react`) | Dùng thống nhất `@tabler/icons-react` (`stroke={1.5}`), cấm inline `<svg>`                                | [`/guides/icons/`](https://mantine.dev/guides/icons/)                     |
| **Toast Notifications**         | `[Active]` (`@mantine/notifications` `^9.9.2`, thay thế dần `sonner`)  | Import `styles.layer.css` & gắn `<Notifications />` tại `src/main.tsx`               | [`/x/notifications/`](https://mantine.dev/x/notifications/)               |
| **Confirm / Promise Modals**    | `[Active]` (`@mantine/modals` `^9.9.2`, thay thế dần Radix Dialog)     | Bọc `<ModalsProvider>` trong `src/main.tsx` & `src/test/test-utils/render.tsx`; gọi `modals.openConfirmModal` | [`/x/modals/`](https://mantine.dev/x/modals/)                             |
| **File Dropzone**               | `[Active]` (`@mantine/dropzone` `^9.9.2`)                              | Import `styles.layer.css` (upload ảnh minh họa câu hỏi, tài liệu đề thi); dùng `.dropzoneInner`           | [`/x/dropzone/`](https://mantine.dev/x/dropzone/)                         |
| **Date / Time Pickers**         | `[Active]` (`@mantine/dates` `^9.9.2`, `dayjs` `^1.11.23`, thay `react-day-picker`) | Import `@mantine/dates/styles.layer.css`; bọc `<DatesProvider settings={{ locale: 'vi', firstDayOfWeek: 1 }}>` | [`/dates/getting-started/`](https://mantine.dev/dates/getting-started/)   |
| **Charts**                      | Hoãn cài `[Target]` (`@mantine/charts`, `recharts`)        | Chưa cài trong `package.json`; chỉ cài khi có màn hình thống kê học tập cần biểu đồ                       | [`/charts/getting-started/`](https://mantine.dev/charts/getting-started/) |
| **Command Palette (`Ctrl+K`)**  | Hoãn cài `[Target]` (`@mantine/spotlight`)                 | Chưa cài trong `package.json`; import `@mantine/spotlight/styles.layer.css` khi kích hoạt                 | [`/x/spotlight/`](https://mantine.dev/x/spotlight/)                       |
| **Rich Text Editor**            | Hoãn cài `[Target]` (`@mantine/tiptap`)                    | Chưa cài trong `package.json`; luôn sanitize nội dung HTML qua `DOMPurify`                                | [`/x/tiptap/`](https://mantine.dev/x/tiptap/)                             |
