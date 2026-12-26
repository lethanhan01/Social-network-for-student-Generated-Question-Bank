# Chuyên Đề 04: React Component Design Patterns Với Mantine v9 (Component Patterns)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Architecture & Structure](../01-foundations/architecture-and-structure.md) | [Forms & Validation](./forms-and-validation.md) | [Design System & Styling](./design-system-and-styling.md) | [Accessibility](./accessibility.md)  
> **Tính chất tài liệu:** Chuẩn mực thiết kế component kết hợp **Mantine v9 Primitives** với **React 19 Composition Patterns** trên nền Vite 5 SPA + React Router v6; toàn bộ mã mẫu tự chứa theo `mantine.dev` và `vercel-composition-patterns`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Mantine v9 — Polymorphic Components & Styles API](https://mantine.dev/guides/polymorphic/)
> - [Mantine v9 — Core Components (`Modal.Root`, `Tabs`, `Accordion`, `Table`)](https://mantine.dev/core/package/)
> - [Mantine v9 Hooks — `useUncontrolled`](https://mantine.dev/hooks/use-uncontrolled/)
> - [React Router v6 — Error Handling (`errorElement`, `useRouteError`)](https://reactrouter.com/en/main/route/error-element)
> - [Vercel Composition Patterns (`vercel-composition-patterns`)](../../.agents/skills/vercel-composition-patterns/SKILL.md)

---

## MỤC LỤC

1. [Triết Lý Compose Over Wrap & Cây Chọn Pattern](#1-triết-lý-compose-over-wrap-cây-chọn-pattern)
2. [Pattern 1: Compound Components & Tránh Phình Boolean Props](#2-pattern-1-compound-components-tránh-phình-boolean-props)
3. [Pattern 2: Tách Lớp Route Page, Feature Container & Presentational](#3-pattern-2-tách-lớp-route-page-feature-container-presentational)
4. [Pattern 3: Multi-Level Error Boundaries 3 Cấp Trên SPA](#4-pattern-3-multi-level-error-boundaries-3-cấp-trên-spa)
5. [Pattern 4 & 5: Polymorphic Components & Mantine Styles API](#5-pattern-4-5-polymorphic-components-mantine-styles-api)
6. [Pattern 6: Controlled/Uncontrolled (`useUncontrolled`) & Overlay Stacking](#6-pattern-6-controlleduncontrolled-useuncontrolled-overlay-stacking)
7. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#7-bảng-đối-chiếu-anti-pattern-vs-best-practice)
8. [Ánh Xạ Tooling Kiểm Toán CI](#8-ánh-xạ-tooling-kiểm-toán-ci)
9. [Checklist Định Lượng PR Review Gate (8 Tiêu Chí)](#9-checklist-định-lượng-pr-review-gate-8-tiêu-chí)

---

## 1. Triết Lý Compose Over Wrap & Cây Chọn Pattern

Thay vì tạo thêm các lớp bọc mỏng trùng lặp trong `src/components/ui/` (thư mục legacy đã đóng băng) hay thêm hàng loạt props boolean điều khiển cấu trúc, mọi component mới của **SQB HUST** tuân thủ nguyên tắc **Compose over Wrap**: import trực tiếp từ `@mantine/core`, chỉ ghép custom domain widgets từ Mantine primitives (`Box`, `Paper`, `UnstyledButton`, `Stack`, `Group`, `createPolymorphicComponent`) khi có yêu cầu nghiệp vụ đặc thù (như thẻ câu hỏi trắc nghiệm, thẻ đánh giá ngang hàng, hộp tin nhắn STOMP).

```mermaid
flowchart TD
    START["Cần xây dựng thành phần UI mới"] --> Q1{"@mantine/core đã có sẵn<br/>component đáp ứng?"}
    Q1 -- "Có" --> DIRECT["Import trực tiếp từ @mantine/core<br/>(tùy biến bằng Style Props / Styles API)"]
    Q1 -- "Không (Widget nghiệp vụ riêng)" --> Q2{"Có nhiều vùng nội dung linh hoạt<br/>hoặc > 3 boolean props điều khiển layout?"}
    Q2 -- "Có" --> COMPOUND["Pattern 1: Compound Components<br/>(Root + Context + Sub-components)"]
    Q2 -- "Không" --> Q3{"Cần đổi thẻ gốc linh hoạt<br/>(button / Router Link / article)?"}
    Q3 -- "Có" --> POLY["Pattern 4: Polymorphic Component<br/>(component=Link hoặc createPolymorphicComponent)"]
    Q3 -- "Không" --> COMPOSE["Pattern 5: Ghép Mantine Primitives<br/>(Paper / UnstyledButton + CSS Module + mod)"]
```

---

## 2. Pattern 1: Compound Components & Tránh Phình Boolean Props

Áp dụng 4 quy tắc cốt lõi từ `vercel-composition-patterns`:

- **`architecture-avoid-boolean-props`:** Không thêm nhiều cờ boolean (`isCompact`, `showDifficulty`, `showAuthor`, `isModerationView`) làm số tổ hợp trạng thái phình theo hàm mũ.
- **`architecture-compound-components`:** Tách thành các sub-component chia sẻ trạng thái qua Context (`Root`, `Header`, `Explanation`, `Actions`) để màn hình gọi tự lắp ghép tường minh.
- **`patterns-explicit-variants` & `patterns-children-over-render-props`:** Tạo biến thể tường minh và ưu tiên `children` thay cho chuỗi `renderHeader` / `renderFooter` phức tạp.
- **`react19-no-forwardref`:** Trên React 19, dùng `use(Context)` thay cho `useContext(Context)` và truyền `ref` trực tiếp như prop.

```tsx
// Incorrect: Phình boolean props và điều kiện lồng nhau khó bảo trì (architecture-avoid-boolean-props)
function QuestionCardBad({
  title,
  approved,
  isCompact,
  showBadge,
  showExplanation,
  explanationText,
}: {
  title: string
  approved: boolean
  isCompact?: boolean
  showBadge?: boolean
  showExplanation?: boolean
  explanationText?: string
}) {
  return (
    <Paper withBorder p={isCompact ? 'xs' : 'md'} radius="md">
      <Title order={4}>{title}</Title>
      {showBadge ? (
        <Badge color={approved ? 'success' : 'warning'}>
          {approved ? 'Đã duyệt' : 'Chờ duyệt'}
        </Badge>
      ) : null}
      {showExplanation && explanationText ? (
        <Text size="sm">{explanationText}</Text>
      ) : null}
    </Paper>
  )
}

// Correct: Compound Component chuẩn React 19 (use) dựng trên Mantine v9 primitives + i18n
import { createContext, use, useMemo } from 'react'
import { Badge, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'

interface QuestionCardContextValue {
  courseCode: string
  approved: boolean
}

const QuestionCardContext = createContext<QuestionCardContextValue | null>(null)

function useQuestionCardContext(): QuestionCardContextValue {
  const ctx = use(QuestionCardContext)
  if (!ctx) {
    throw new Error(
      'QuestionReviewCard sub-components must be used inside QuestionReviewCard.Root'
    )
  }
  return ctx
}

function QuestionReviewCardRoot({
  courseCode,
  approved,
  children,
}: QuestionCardContextValue & { children: React.ReactNode }) {
  const value = useMemo(
    () => ({ courseCode, approved }),
    [courseCode, approved]
  )

  return (
    <QuestionCardContext value={value}>
      <Paper withBorder p="md" radius="md">
        <Stack gap="xs">{children}</Stack>
      </Paper>
    </QuestionCardContext>
  )
}

function QuestionReviewCardHeader({ title }: { title: string }) {
  const { courseCode, approved } = useQuestionCardContext()
  const { t } = useTranslation('questions')

  return (
    <Group justify="space-between" align="center">
      <Group gap="xs">
        <Badge color="neutral" variant="light">
          {courseCode}
        </Badge>
        <Title order={4}>{title}</Title>
      </Group>
      <Badge color={approved ? 'success' : 'warning'} variant="light">
        {approved ? t('status.approved') : t('status.pending')}
      </Badge>
    </Group>
  )
}

function QuestionReviewCardExplanation({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Text size="sm" c="dimmed">
      {children}
    </Text>
  )
}

export const QuestionReviewCard = {
  Root: QuestionReviewCardRoot,
  Header: QuestionReviewCardHeader,
  Explanation: QuestionReviewCardExplanation,
}
```

---

## 3. Pattern 2: Tách Lớp Route Page, Feature Container & Presentational

Trong **SQB HUST Vite 5 SPA + React Router v6**, mô hình Container / Presentational được tách rõ thành 3 tầng nhằm giảm coupling, giữ bundle route nhẹ (kết hợp `React.lazy`) và giúp unit test cô lập nhanh:

1. **Route Page (`src/pages/<Feature>Page.tsx`):** Đọc `useParams()` / `useSearchParams()` từ `react-router-dom`, dựng khung tiêu đề trang (`Container`, `Stack`, `Title order={1}`) và gắn Widget Error Boundary nếu cần.
2. **Feature Container (`src/components/<domain>/<Feature>Container.tsx`):** Quản lý `useQuery` / `useMutation` (`@tanstack/react-query` + `src/lib/query-keys.ts`), đồng bộ sự kiện `@stomp/stompjs`, `@mantine/form` và điều phối trạng thái loading/error/empty.
3. **Presentational Component (`src/components/<domain>/<Widget>.tsx`):** Thuần nhận props và trả về Mantine JSX (tách biệt hoàn toàn khỏi Axios/STOMP/Zustand), hỗ trợ kiểm thử cô lập với `@test-utils` (`state-decouple-implementation`).

---

## 4. Pattern 3: Multi-Level Error Boundaries 3 Cấp Trên SPA

Ứng dụng cô lập lỗi runtime theo 3 lớp độc lập trên React 19 + React Router v6 + Mantine v9:

|           Cấp độ            | Thành phần / Vị trí                                                      | Trạng thái | Vai trò & Yêu cầu giao diện                                                                                                                    |
| :-------------------------: | :----------------------------------------------------------------------- | :--------: | :--------------------------------------------------------------------------------------------------------------------------------------------- |
|   **Cấp 1 — Fatal Root**    | `AppErrorBoundary` bọc gốc ứng dụng trong `src/main.tsx` / `src/App.tsx` | `[Active]` | Bắt lỗi nghiêm trọng toàn ứng dụng; hiển thị giao diện khôi phục tối giản kèm nút tải lại ứng dụng và ghi nhận lỗi cấu trúc.                   |
|  **Cấp 2 — Route Segment**  | `errorElement` trên từng nhánh route React Router v6 (`useRouteError`)   | `[Active]` | Cô lập lỗi trong từng màn hình (`Classes`, `Exams`, `Social`, `Chat`), giữ nguyên `AppShell` điều hướng và cung cấp `<Button component={Link}>`. |
| **Cấp 3 — Widget Boundary** | `WidgetErrorBoundary` bọc widget độc lập (bảng xếp hạng, chat, bài thi)  | `[Active]` | Khi 1 widget phụ gặp lỗi, hiển thị `<Alert color="danger" variant="light">` kèm nút `<Button>` thử lại mà không làm trắng toàn màn hình.       |

```tsx
// Correct: Widget Error Fallback chuẩn Mantine v9 Zero-Hex + i18n
import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'

export function WidgetErrorFallback({
  title,
  message,
  onRetry,
}: {
  title: string
  message: string
  onRetry: () => void
}) {
  const { t } = useTranslation('common')

  return (
    <Alert
      color="danger"
      variant="light"
      title={title}
      icon={<IconAlertTriangle size={18} stroke={1.5} aria-hidden="true" />}
    >
      <Stack gap="sm">
        <Text size="sm">{message}</Text>
        <Button
          size="xs"
          variant="light"
          color="danger"
          leftSection={
            <IconRefresh size={14} stroke={1.5} aria-hidden="true" />
          }
          onClick={onRetry}
          w="fit-content"
        >
          {t('actions.retrySection')}
        </Button>
      </Stack>
    </Alert>
  )
}
```

---

## 5. Pattern 4 & 5: Polymorphic Components & Mantine Styles API

### 5.1. Pattern 4 — Polymorphic Components (`mantine.dev/guides/polymorphic/`)

Mantine v9 hỗ trợ trực tiếp prop `component` an toàn kiểu với `Link` từ `react-router-dom` và helper `createPolymorphicComponent`:

- **Điều hướng nội bộ React Router v6:** Luôn dùng `component={Link} to={...}` trên `Button`, `Anchor`, `NavLink`, `ActionIcon`, `Menu.Item` — **cấm** bọc `<Link><Button /></Link>` gây lỗi lồng thẻ tương tác `<a><button>` vi phạm HTML5/WCAG.
- **Custom Polymorphic Domain Component:** Dùng `createPolymorphicComponent<'div', MyProps>(...)` kết hợp React 19 `ref` as prop (`react19-no-forwardref`).

```tsx
// Correct: Điều hướng component={Link} (react-router-dom) & custom polymorphic React 19
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  createPolymorphicComponent,
  type BoxProps,
} from '@mantine/core'

export function GoToExamResultButton({ attemptId }: { attemptId: string }) {
  const { t } = useTranslation('exams')

  return (
    <Button
      component={Link}
      to={`/exams/attempts/${attemptId}/result`}
      color="brand"
    >
      {t('actions.viewResult')}
    </Button>
  )
}

interface MetricSurfaceProps extends BoxProps {
  children: React.ReactNode
}

function MetricSurfaceBase({
  ref,
  children,
  ...others
}: MetricSurfaceProps & { ref?: React.Ref<HTMLDivElement> }) {
  return (
    <Box ref={ref} p="md" {...others}>
      {children}
    </Box>
  )
}

export const MetricSurface = createPolymorphicComponent<
  'div',
  MetricSurfaceProps
>(MetricSurfaceBase)
```

### 5.2. Pattern 5 — Mantine Styles API & Data-Attribute States (`mod`)

Khi tùy biến phần tử con bên trong component Mantine hoặc thể hiện trạng thái chọn/active (ví dụ đáp án đã chọn trong bài thi trắc nghiệm), dùng **Styles API (`classNames`, `styles`, `vars`)** (`https://mantine.dev/styles/styles-api/`) và prop **`mod={{ active, selected }}`** kết hợp CSS Module (`*.module.css`) thay cho việc ghép chuỗi `className` hay thư viện tạo variant legacy (`class-variance-authority` không dùng cho code Mantine v9 mới).

---

## 6. Pattern 6: Controlled/Uncontrolled (`useUncontrolled`) & Overlay Stacking

### 6.1. Hỗ trợ kép Controlled & Uncontrolled (`mantine.dev/hooks/use-uncontrolled/`)

Khi xây dựng widget tái sử dụng (như bộ lọc độ khó câu hỏi hoặc chế độ luyện tập/thi thử), dùng `useUncontrolled` từ `@mantine/hooks` để hỗ trợ mượt cả chế độ tự quản lý (`defaultValue`) lẫn chế độ cha điều khiển (`value` + `onChange`):

```tsx
// Correct: Component hỗ trợ kép Controlled/Uncontrolled bằng @mantine/hooks
import { SegmentedControl } from '@mantine/core'
import { useUncontrolled } from '@mantine/hooks'
import { useTranslation } from 'react-i18next'

type StudyMode = 'practice' | 'exam'

interface StudyModeSelectorProps {
  value?: StudyMode
  defaultValue?: StudyMode
  onChange?: (value: StudyMode) => void
}

export function StudyModeSelector({
  value,
  defaultValue = 'practice',
  onChange,
}: StudyModeSelectorProps) {
  const { t } = useTranslation('exams')
  const [currentValue, handleChange] = useUncontrolled<StudyMode>({
    value,
    defaultValue,
    finalValue: 'practice',
    onChange,
  })

  return (
    <SegmentedControl
      value={currentValue}
      onChange={(next) => {
        if (next === 'practice' || next === 'exam') {
          handleChange(next)
        }
      }}
      data={[
        { label: t('modes.practice'), value: 'practice' },
        { label: t('modes.exam'), value: 'exam' },
      ]}
    />
  )
}
```

### 6.2. Quản trị Stacking Context, Portal & Focus Trap

- Mọi lớp phủ (`Modal`, `Drawer`, `Popover`, `Menu`, `Tooltip`, `Select`) của Mantine v9 mặc định dùng **`Portal`** gắn vào `document.body`, tích hợp sẵn **Focus Trap** và đóng bằng phím `Esc`.
- Tuân thủ thang Z-Index chuẩn Mantine (`100` AppShell, `200` Modal/Drawer, `300` Popover/Combobox, `400` Notification/Overlay — xem [`SEM-TOKEN-009`](./design-system-and-styling.md#sem-token-009)).

---

## 7. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống                        | Anti-Pattern (Tránh)                                                        | Best Practice (Chuẩn mực)                                                                                              |
| :-------------------------------- | :-------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| Nút chuyển trang                  | `<Link to="..."><Button>Xem</Button></Link>` (lồng thẻ tương tác)           | `<Button component={Link} to="...">Xem</Button>` từ `react-router-dom`                                                 |
| Thẻ chọn có tương tác click       | `<Paper onClick={handleSelect}>...</Paper>` (non-semantic click)            | `<UnstyledButton onClick={handleSelect} mod={{ active }}><Paper withBorder>...</Paper></UnstyledButton>`               |
| Component nhiều biến thể hiển thị | 1 component có 6–8 cờ `isCompact`, `showBadge`, `isModeration`, `renderBar` | Tách thành Compound Component (`QuestionReviewCard.Root`, `Header`, `Explanation`) (`architecture-avoid-boolean-props`) |
| Đọc Context trên React 19         | Dùng `useContext` và bọc `forwardRef` cho mọi input tùy biến                | Dùng `use(Context)` và truyền `ref` trực tiếp như prop (`react19-no-forwardref`)                                       |
| Modal xác nhận nộp bài / xóa      | Tự viết backdrop + `useEffect` bắt `Esc` + `z-index: 9999`                  | Dùng `<Modal>` hoặc `modals.openConfirmModal` từ `@mantine/modals`                                                     |
| Lỗi runtime ở widget nặng         | Không bọc Error Boundary khiến sập toàn màn hình                            | Bọc `WidgetErrorBoundary` hiển thị `<Alert color="danger">` + nút thử lại                                              |

---

## 8. Ánh Xạ Tooling Kiểm Toán CI

| Hạng mục                                            | Công cụ (`@sqb/frontend`)               | Lệnh kiểm tra                |
| :-------------------------------------------------- | :-------------------------------------- | :--------------------------- |
| Kiểm tra kiểu Polymorphic & Compound Context        | TypeScript 5 (`tsc --noEmit`)           | `npm run type-check`         |
| Chặn non-semantic `onClick`, raw HTML, inline style | `scripts/check-ui-rules.mjs`            | `npm run ui:lint -- <files>` |
| Kiểm toán 64 quy chuẩn kiến trúc & file legacy      | `scripts/audit-conventions.mjs`         | `npm run audit:strict`       |
| Kiểm thử tương tác Portal (`Modal`/`Select`) & A11y | Vitest 2.1 + `@test-utils` + `jest-axe` | `npm test`                   |

---

## 9. Checklist Định Lượng PR Review Gate (8 Tiêu Chí)

- [ ] **1. Mantine-First:** Không tạo thin wrapper mới trong `src/components/ui/`; import trực tiếp `@mantine/core`.
- [ ] **2. Anti-Boolean Bloat:** Component phức tạp có > 3 cờ điều khiển cấu trúc được tách sang Compound Component (`architecture-avoid-boolean-props`).
- [ ] **3. Clean Container Boundary:** Presentational component tách khỏi Axios/STOMP/Zustand để test cô lập bằng `@test-utils`.
- [ ] **4. Polymorphic Navigation:** 100% nút/link điều hướng dùng `component={Link} to={...}` từ `react-router-dom`, không lồng `<a><button>`.
- [ ] **5. Error Boundaries:** Route có `errorElement` và widget nặng (phòng thi, chat STOMP, danh sách ảo) có Error Boundary cấp widget với `<Alert color="danger">`.
- [ ] **6. Dual-mode State:** Widget tái sử dụng dùng `useUncontrolled` thay vì `useEffect` đồng bộ prop thủ công.
- [ ] **7. Portal & Z-Index:** Dùng `Modal`/`Drawer`/`Popover` của Mantine, không hardcode `z-index: 9999`.
- [ ] **8. Static & Unit Gate:** Pass `npm run type-check`, `npm run lint`, `npm run ui:lint -- <files>`, `npm run audit:strict`, và `npm test`.
