# Chuyên Đề 05: Kiến Trúc Biểu Mẫu & Xác Thực Dữ Liệu Với `@mantine/form` v9 + Zod v4 (Forms & Validation)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Setup Forms & Hooks (`docs/mantine/02`)](../mantine/02-setup-forms-hooks-guide.md) | [Coding Standards](../01-foundations/coding-standards.md) | [Design System & Styling](./design-system-and-styling.md) | [Accessibility](./accessibility.md)  
> **Trạng thái thực thi:** `zod` (`^4.6.7`) đã cài sẵn `[Active]`; `@mantine/form` và `@mantine/dropzone` thuộc nền tảng Mantine v9 Phase 2. Toàn bộ ví dụ dưới đây tự chứa theo tài liệu gốc `mantine.dev/form/`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Mantine Form v9 — `useForm` Uncontrolled Mode](https://mantine.dev/form/use-form/)
> - [Mantine Form v9 — Schema Validation (`schemaResolver`)](https://mantine.dev/form/schema-validation/)
> - [Mantine Form v9 — `createFormContext` & Nested Lists](https://mantine.dev/form/create-form-context/)
> - [Mantine Dropzone v9](https://mantine.dev/x/dropzone/)
> - [Zod v4 Documentation](https://zod.dev/)

---

## MỤC LỤC

1. [Triết Lý Form Uncontrolled & Chính Sách Chuyển Tiếp Legacy](#1-triết-lý-form-uncontrolled-chính-sách-chuyển-tiếp-legacy)
2. [Chuẩn Nền Tảng `@mantine/form` v9 + Zod v4 & Luồng Validation 3 Tầng](#2-chuẩn-nền-tảng-mantineform-v9-zod-v4-luồng-validation-3-tầng)
3. [Danh Mục Mantine Input Controls, Dropzone & Khả Năng Tiếp Cận Form](#3-danh-mục-mantine-input-controls-dropzone-khả-năng-tiếp-cận-form)
4. [Multi-Step Wizard Với `Stepper`, `createFormContext` & Safe Draft Policy](#4-multi-step-wizard-với-stepper-createformcontext-safe-draft-policy)
5. [Dynamic Nested Fields & Upload Ảnh Đề Thi Với `@mantine/dropzone`](#5-dynamic-nested-fields-upload-ảnh-đề-thi-với-mantinedropzone)
6. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#6-bảng-đối-chiếu-anti-pattern-vs-best-practice)
7. [Ánh Xạ Tooling Kiểm Toán CI](#7-ánh-xạ-tooling-kiểm-toán-ci)
8. [Checklist Định Lượng PR Review Gate (10 Tiêu Chí)](#8-checklist-định-lượng-pr-review-gate-10-tiêu-chí)

---

## 1. Triết Lý Form Uncontrolled & Chính Sách Chuyển Tiếp Legacy

Biểu mẫu trong **SQB HUST** (đăng nhập/đăng ký tài khoản sinh viên, soạn thảo câu hỏi trắc nghiệm nhiều bước, thiết lập đề thi lớp học, gửi đánh giá ngang hàng, tạo bài đăng học tập) là nơi tập trung nhiều tương tác người dùng nhất. **`@mantine/form` v9** với `mode: 'uncontrolled'` loại bỏ re-render toàn form khi gõ phím, tự động hoàn thiện ARIA accessibility trên từng input và kết nối trực tiếp với **Zod v4** qua `schemaResolver`.

```mermaid
sequenceDiagram
    actor User as Sinh viên / Giảng viên
    participant Form as Mantine useForm (uncontrolled)
    participant Zod as Zod v4 schemaResolver(sync)
    participant Svc as Domain Service (Axios)
    participant API as SQB Backend API

    User->>Form: Nhập liệu trên TextInput / Select / Radio.Card
    Note over Form: Không re-render toàn form khi gõ phím
    User->>Form: Bấm Submit (Box component="form" noValidate)
    Form->>Zod: Validate đồng bộ toàn bộ schema
    alt Lỗi Client Validation
        Zod-->>Form: Trả lỗi từng field -> hiển thị inline + aria-invalid
    else Hợp lệ
        Form->>Svc: Gọi service qua useMutation (form.submitting = true)
        Svc->>API: HTTP POST / PATCH (có AbortSignal)
        alt API trả lỗi RFC 7807 (400 / 422)
            API-->>Svc: { title, status, fieldErrors }
            Svc-->>Form: form.setErrors(mapFieldErrors(fieldErrors))
        else Thành công (200 / 201)
            API-->>Form: Kết quả + invalidate queryKeys + xóa nháp + notifications.show
        end
    end
```

### Chính sách chuyển tiếp Legacy Form (Boy Scout Migration Policy)

1. **Mọi form viết mới hoặc migrate sang Mantine v9:** **100% bắt buộc** dùng `@mantine/form` v9 (`mode: 'uncontrolled'`, `form.key()`, `schemaResolver(zodSchema, { sync: true })`) và `<Box component="form" noValidate>`.
2. **Các form legacy còn dùng `useState` rải rác hoặc thẻ `<form>`/`<input>` thô:** Khi sửa nhỏ cục bộ chưa cần viết lại toàn màn hình; khi thiết kế lại hoặc chạm vào màn hình theo nguyên tắc Boy Scout, **chuyển dứt điểm sang `@mantine/form` v9** và không pha trộn hai cơ chế quản lý form trong cùng một màn hình.

---

## 2. Chuẩn Nền Tảng `@mantine/form` v9 + Zod v4 & Luồng Validation 3 Tầng

> Tham khảo bảng API tra cứu nhanh tại [Hướng dẫn Setup Forms & Hooks (`docs/mantine/02`)](../mantine/02-setup-forms-hooks-guide.md).

### 2.1. Quy tắc bắt buộc tầng nền

- Khởi tạo `useForm<Values>({ mode: 'uncontrolled', initialValues, validate: schemaResolver(schema, { sync: true }) })`.
- Gắn `key={form.key('fieldPath')}` và `{...form.getInputProps('fieldPath')}` cho từng input (với `Checkbox`/`Switch`, truyền `{ type: 'checkbox' }`).
- Luôn dùng `<Box component="form" onSubmit={form.onSubmit(handleSubmit)} noValidate>` thay vì thẻ `<form>` thô để hiển thị thông báo lỗi nhất quán theo Design System.
- Khóa nút gửi bằng `<Button type="submit" color="brand" loading={form.submitting}>` để chống double-submit.
- Toàn bộ nhãn trường, placeholder và thông báo lỗi hiển thị dùng `useTranslation()` (`vi`/`ja`, không hardcode chuỗi UI).

### 2.2. Chiến lược Validation 3 Tầng & Ánh xạ Lỗi RFC 7807 Từ Server

1. **Tầng 1 — Schema Validation đồng bộ (Zod v4):** `schemaResolver(schema, { sync: true })` từ `@mantine/form` làm nguồn chân lý cho cả runtime validation lẫn `z.infer<typeof schema>`.
2. **Tầng 2 — Async Validation có Debounce & Hủy Request:** Khi kiểm tra tính duy nhất phía server (như mã lớp học hoặc email HUST), kết hợp `useDebouncedValue` (`@mantine/hooks`) + `AbortController` (`STD-ASYNC-001`) rồi gọi `form.setFieldError('field', message)`.
3. **Tầng 3 — Ánh xạ lỗi RFC 7807 (`src/lib/api-error.ts` + `rfc7807-parser.ts`) vào `form.setErrors`:** Chuyển đổi danh sách lỗi theo trường vào form và hiển thị lỗi tổng qua `@mantine/notifications`:

```ts
// Correct: Helper tự chứa ánh xạ lỗi validation RFC 7807 từ server vào @mantine/form
import { notifications } from '@mantine/notifications'

export interface Rfc7807FieldErrorShape {
  message?: string
  fieldErrors?: Record<string, string[]> | null
}

function isFieldValidationError(
  error: unknown
): error is Rfc7807FieldErrorShape {
  return typeof error === 'object' && error !== null && 'fieldErrors' in error
}

export function applyServerFormErrors(
  error: unknown,
  setErrors: (errors: Record<string, string>) => void,
  fallbackTitle: string,
  fallbackDescription: string
): void {
  if (isFieldValidationError(error) && error.fieldErrors) {
    const mapped: Record<string, string> = {}
    for (const [field, messages] of Object.entries(error.fieldErrors)) {
      const firstMessage = messages[0]
      if (firstMessage) {
        mapped[field] = firstMessage
      }
    }
    if (Object.keys(mapped).length > 0) {
      setErrors(mapped)
      return
    }
  }

  const fallbackMessage =
    error instanceof Error && error.message
      ? error.message
      : fallbackDescription

  notifications.show({
    color: 'danger',
    title: fallbackTitle,
    message: fallbackMessage,
  })
}
```

---

## 3. Danh Mục Mantine Input Controls, Dropzone & Khả Năng Tiếp Cận Form

| Nhu cầu nhập liệu              | Component `@mantine/*` chuẩn                     | Ghi chú A11y & Styling Zero-Hex                                                                                |
| :----------------------------- | :----------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| Tiêu đề câu hỏi / Mã lớp học   | `TextInput`                                      | Tự sinh `id` ↔ `<label>` ↔ `aria-describedby` lỗi; dùng `withAsterisk` cho trường bắt buộc                     |
| Mật khẩu tài khoản             | `PasswordInput`                                  | Tích hợp sẵn nút ẩn/hiện mật khẩu hỗ trợ bàn phím                                                              |
| Thời lượng bài thi / Điểm số   | `NumberInput`                                    | Khai báo rõ `min`, `max`, `step`, `allowDecimal={false}`                                                       |
| Nội dung câu hỏi / Giải thích  | `Textarea`                                       | Dùng `autosize` + `minRows` / `maxRows`                                                                        |
| Chọn học phần / Độ khó / Tag   | `Select`, `MultiSelect`, `SegmentedControl`      | Bật `searchable` khi danh sách > 7 mục                                                                         |
| Chọn chế độ thi / Lựa chọn thẻ | `Radio.Group` + `Radio.Card` + `Radio.Indicator` | Tích hợp sẵn điều hướng phím mũi tên & ARIA                                                                    |
| Chọn ngày mở / đóng đề thi     | `DateTimePicker` (`@mantine/dates` + `dayjs`)    | Hiển thị theo múi giờ chuẩn `Asia/Ho_Chi_Minh` (UTC+7)                                                         |
| Đánh dấu đáp án đúng / Công khai | `Checkbox`, `Switch`                           | Truyền `{ type: 'checkbox' }` vào `form.getInputProps('isPublic', { type: 'checkbox' })`                       |
| Tải ảnh đề thi / Tài liệu      | `Dropzone` (`@mantine/dropzone`)                 | Đặt `pointer-events: none;` vào `.dropzoneInner` trong `*.module.css`, cấm `style={{ pointerEvents: 'none' }}` |

---

## 4. Multi-Step Wizard Với `Stepper`, `createFormContext` & Safe Draft Policy

### Safe Draft Policy cho `sessionStorage`

- **Chỉ lưu dữ liệu phi nhạy cảm:** Tiêu đề câu hỏi, mã học phần, nội dung giải thích nháp. **Tuyệt đối không** lưu mật khẩu, JWT token, hay dữ liệu cá nhân nhạy cảm vào `sessionStorage`/`localStorage`.
- **Validate lại khi khôi phục:** Luôn chạy `draftSchema.safeParse(JSON.parse(raw))` trong `try/catch` để tránh crash nếu cấu trúc nháp thay đổi giữa các phiên bản.
- **Xóa sạch đúng vòng đời:** Xóa key nháp ngay sau khi submit thành công và trong luồng `onLogout` của `useAuthStore`.

### Case Study 1: Multi-Step Question Composer Wizard (`mantine.dev/form/create-form-context/`)

```tsx
// Correct: Multi-step Wizard soạn thảo câu hỏi bằng Mantine Stepper + Radio.Card + createFormContext
import { useState } from 'react'
import {
  Box,
  Button,
  Group,
  Radio,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { createFormContext, schemaResolver } from '@mantine/form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

const questionWizardSchema = z.object({
  courseCode: z.string().trim().min(3, 'validation.courseCodeMin'),
  prompt: z.string().trim().min(15, 'validation.promptMin'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  explanation: z.string().trim().min(10, 'validation.explanationMin'),
})

type QuestionWizardValues = z.infer<typeof questionWizardSchema>

const [QuestionFormProvider, useQuestionFormContext, useQuestionForm] =
  createFormContext<QuestionWizardValues>()

const DRAFT_STORAGE_KEY = 'sqb:question-wizard-draft:v1'

function DifficultyStepFields() {
  const form = useQuestionFormContext()
  const { t } = useTranslation('questions')

  return (
    <Stack gap="md">
      <Radio.Group
        label={t('form.difficultyLabel')}
        key={form.key('difficulty')}
        {...form.getInputProps('difficulty')}
      >
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" mt="xs">
          <Radio.Card value="easy" radius="md" p="md">
            <Group wrap="nowrap" align="flex-start">
              <Radio.Indicator />
              <Stack gap={2}>
                <Text fw={600} size="sm">
                  {t('difficulty.easy')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('difficulty.easyHint')}
                </Text>
              </Stack>
            </Group>
          </Radio.Card>

          <Radio.Card value="medium" radius="md" p="md">
            <Group wrap="nowrap" align="flex-start">
              <Radio.Indicator />
              <Stack gap={2}>
                <Text fw={600} size="sm">
                  {t('difficulty.medium')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('difficulty.mediumHint')}
                </Text>
              </Stack>
            </Group>
          </Radio.Card>

          <Radio.Card value="hard" radius="md" p="md">
            <Group wrap="nowrap" align="flex-start">
              <Radio.Indicator />
              <Stack gap={2}>
                <Text fw={600} size="sm">
                  {t('difficulty.hard')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('difficulty.hardHint')}
                </Text>
              </Stack>
            </Group>
          </Radio.Card>
        </SimpleGrid>
      </Radio.Group>

      <Textarea
        withAsterisk
        label={t('form.explanationLabel')}
        minRows={3}
        autosize
        key={form.key('explanation')}
        {...form.getInputProps('explanation')}
      />
    </Stack>
  )
}

export function QuestionComposerWizard({
  onCreateQuestion,
}: {
  onCreateQuestion: (values: QuestionWizardValues) => Promise<void>
}) {
  const { t } = useTranslation('questions')
  const [activeStep, setActiveStep] = useState(0)

  const form = useQuestionForm({
    mode: 'uncontrolled',
    initialValues: {
      courseCode: '',
      prompt: '',
      difficulty: 'medium',
      explanation: '',
    },
    validate: schemaResolver(questionWizardSchema, { sync: true }),
  })

  const handleNextStep = () => {
    const courseCheck = form.validateField('courseCode')
    const promptCheck = form.validateField('prompt')
    if (!courseCheck.hasError && !promptCheck.hasError) {
      setActiveStep((current) => Math.min(current + 1, 1))
    }
  }

  const handleSubmit = async (values: QuestionWizardValues) => {
    await onCreateQuestion(values)
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY)
  }

  return (
    <QuestionFormProvider form={form}>
      <Box component="form" onSubmit={form.onSubmit(handleSubmit)} noValidate>
        <Stack gap="lg">
          <Stepper
            active={activeStep}
            onStepClick={setActiveStep}
            color="brand"
          >
            <Stepper.Step
              label={t('wizard.step1Label')}
              description={t('wizard.step1Desc')}
            >
              <Stack gap="md" mt="md">
                <TextInput
                  withAsterisk
                  label={t('form.courseCodeLabel')}
                  key={form.key('courseCode')}
                  {...form.getInputProps('courseCode')}
                />
                <Textarea
                  withAsterisk
                  label={t('form.promptLabel')}
                  minRows={4}
                  autosize
                  key={form.key('prompt')}
                  {...form.getInputProps('prompt')}
                />
              </Stack>
            </Stepper.Step>

            <Stepper.Step
              label={t('wizard.step2Label')}
              description={t('wizard.step2Desc')}
            >
              <Stack gap="md" mt="md">
                <DifficultyStepFields />
              </Stack>
            </Stepper.Step>
          </Stepper>

          <Group justify="flex-end">
            {activeStep > 0 ? (
              <Button
                variant="default"
                onClick={() => setActiveStep((step) => step - 1)}
              >
                {t('wizard.back')}
              </Button>
            ) : null}
            {activeStep < 1 ? (
              <Button color="brand" onClick={handleNextStep}>
                {t('wizard.next')}
              </Button>
            ) : (
              <Button type="submit" color="brand" loading={form.submitting}>
                {t('wizard.submit')}
              </Button>
            )}
          </Group>
        </Stack>
      </Box>
    </QuestionFormProvider>
  )
}
```

---

## 5. Dynamic Nested Fields & Upload Ảnh Đề Thi Với `@mantine/dropzone`

Với danh sách phương án trắc nghiệm động, dùng các phương thức gốc `form.insertListItem`, `form.removeListItem`, `form.reorderListItem` (`mantine.dev/form/nested/`) kèm ID ổn định cho `key` (cấm `key={index}` theo [`SEM-PROPS-005`](./design-system-and-styling.md#sem-props-005)):

```tsx
// Correct: Dynamic answer choices + Dropzone ảnh đề thi chuẩn Zero-Hex
import {
  ActionIcon,
  Box,
  Button,
  Checkbox,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone'
import { useForm } from '@mantine/form'
import { IconPlus, IconTrash, IconUpload } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import classes from './QuestionOptionsEditor.module.css'

interface AnswerOptionItem {
  id: string
  content: string
  isCorrect: boolean
}

export function QuestionOptionsEditor({
  onUploadAttachment,
  onSaveOptions,
}: {
  onUploadAttachment: (file: File) => Promise<void>
  onSaveOptions: (options: AnswerOptionItem[]) => Promise<void>
}) {
  const { t } = useTranslation('questions')

  const form = useForm<{ options: AnswerOptionItem[] }>({
    mode: 'uncontrolled',
    initialValues: {
      options: [
        { id: 'opt-initial-a', content: '', isCorrect: true },
        { id: 'opt-initial-b', content: '', isCorrect: false },
      ],
    },
  })

  const options = form.getValues().options

  const handleAddOption = () => {
    form.insertListItem('options', {
      id: crypto.randomUUID(),
      content: '',
      isCorrect: false,
    })
  }

  return (
    <Stack gap="lg">
      <Dropzone
        accept={IMAGE_MIME_TYPE}
        maxSize={5 * 1024 ** 2}
        multiple={false}
        onDrop={(files) => {
          const file = files[0]
          if (file) void onUploadAttachment(file)
        }}
      >
        <Group justify="center" gap="sm" className={classes.dropzoneInner}>
          <IconUpload size={24} stroke={1.5} aria-hidden="true" />
          <Stack gap={2}>
            <Text size="sm" fw={500}>
              {t('dropzone.title')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('dropzone.subtitle')}
            </Text>
          </Stack>
        </Group>
      </Dropzone>

      <Box
        component="form"
        onSubmit={form.onSubmit((values) => onSaveOptions(values.options))}
        noValidate
      >
        <Stack gap="sm">
          {options.map((item, idx) => (
            <Paper key={item.id} withBorder p="sm" radius="md">
              <Group align="flex-end">
                <Checkbox
                  label={t('options.correctLabel')}
                  key={form.key(`options.${idx}.isCorrect`)}
                  {...form.getInputProps(`options.${idx}.isCorrect`, {
                    type: 'checkbox',
                  })}
                />
                <TextInput
                  label={t('options.contentLabel')}
                  placeholder={t('options.contentPlaceholder')}
                  flex={1}
                  key={form.key(`options.${idx}.content`)}
                  {...form.getInputProps(`options.${idx}.content`)}
                />
                <ActionIcon
                  color="danger"
                  variant="light"
                  aria-label={t('options.removeAria')}
                  onClick={() => form.removeListItem('options', idx)}
                >
                  <IconTrash size={16} stroke={1.5} aria-hidden="true" />
                </ActionIcon>
              </Group>
            </Paper>
          ))}

          <Group justify="space-between">
            <Button
              variant="light"
              color="brand"
              leftSection={
                <IconPlus size={16} stroke={1.5} aria-hidden="true" />
              }
              onClick={handleAddOption}
            >
              {t('options.add')}
            </Button>
            <Button type="submit" color="brand" loading={form.submitting}>
              {t('options.save')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Stack>
  )
}
```

```css
/* QuestionOptionsEditor.module.css */
.dropzoneInner {
  pointer-events: none;
  min-height: rem(120px);
}
```

---

## 6. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống                    | Anti-Pattern (Tránh)                                                        | Best Practice (Chuẩn mực)                                                                    |
| :---------------------------- | :-------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| Khởi tạo form mới             | Tạo `useState` riêng cho từng ô input hoặc quản lý lỗi thủ công rải rác     | `useForm({ mode: 'uncontrolled', validate: schemaResolver(zodSchema, { sync: true }) })`     |
| Thẻ `<form>` gốc              | Viết thẻ `<form onSubmit={...}>` thô trong JSX                              | `<Box component="form" onSubmit={form.onSubmit(...)} noValidate>`                            |
| Dropzone inner pointer-events | `<Group style={{ pointerEvents: 'none' }}>`                                 | `<Group className={classes.dropzoneInner}>` đặt `pointer-events: none;` trong `*.module.css` |
| Lỗi validation từ server      | Chỉ gọi `notifications.show` chung chung không đánh dấu trường sai          | Dùng `applyServerFormErrors` ánh xạ `fieldErrors` RFC 7807 vào `form.setErrors(...)`         |
| Danh sách đáp án động         | Dùng `key={index}` khiến mất focus hoặc lệch trạng thái đúng/sai khi xóa    | Gán `id: crypto.randomUUID()` ổn định cho từng phần tử + `form.key(\`options.\${idx}.content\`)` |

---

## 7. Ánh Xạ Tooling Kiểm Toán CI

| Hạng mục                                                              | Công cụ (`@sqb/frontend`)                        | Lệnh kiểm tra                                     |
| :-------------------------------------------------------------------- | :----------------------------------------------- | :------------------------------------------------ |
| Kiểm tra schema Zod v4 & kiểu `useForm<Values>`                       | TypeScript 5 (`tsc --noEmit`)                    | `npm run type-check`                              |
| Cấm `<form>`/`<input>` thô, cấm `style={{}}`, kiểm tra `*.module.css` | `scripts/check-ui-rules.mjs` + Stylelint         | `npm run ui:lint -- <files> && npm run stylelint` |
| Kiểm toán quy tắc form legacy & kiến trúc                             | `scripts/audit-conventions.mjs` (`audit:forms`)  | `npm run audit:strict`                            |
| Kiểm thử submit, validation error & `jest-axe`                        | Vitest 2.1 + `@test-utils` + `jest-axe`          | `npm test`                                        |

---

## 8. Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Uncontrolled Standard:** Form mới dùng `@mantine/form` `mode: 'uncontrolled'`, `form.key()`, `form.getInputProps()`.
- [ ] **2. Zod v4 SSOT:** Validation dùng `schemaResolver(zodSchema, { sync: true })` và tái sử dụng kiểu `z.infer`.
- [ ] **3. Zero Raw Form Tags:** Bọc bằng `<Box component="form" noValidate>`, không dùng `<form>`, `<input>`, `<select>`, `<textarea>`, `<label>` thô.
- [ ] **4. Anti Double-Submit:** Nút submit gắn `loading={form.submitting}` (hoặc khóa khi mutation đang chạy).
- [ ] **5. Server Error Mapping:** Lỗi RFC 7807 từ backend được ánh xạ vào `form.setErrors(...)`.
- [ ] **6. A11y & i18n đầy đủ:** Trường bắt buộc có `withAsterisk`, nút icon-only có `aria-label`, mọi nhãn/lỗi lấy qua `useTranslation()`.
- [ ] **7. Wizard Safe Draft:** Nháp `sessionStorage` chỉ chứa dữ liệu phi nhạy cảm, parse bằng `zod.safeParse()` và xóa khi submit/logout.
- [ ] **8. Stable Dynamic Keys:** Mọi `insertListItem`/`removeListItem` dùng ID ổn định, cấm `key={index}`.
- [ ] **9. Boy Scout Boundary:** Không trộn cơ chế quản lý form legacy với `@mantine/form` trong cùng một màn hình migrate.
- [ ] **10. Test Coverage:** Có unit test bằng `@test-utils` kiểm tra validation lỗi, submit thành công và `expect(await axe(container)).toHaveNoViolations()`.
