# Quick Reference Sheet: Sổ Tay Tra Cứu Nhanh Chuẩn Frontend SQB HUST

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST React 19 + Vite 5 SPA + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub (16 Chuyên đề / 4 Miền)](./README.md) | [Cẩm nang Mantine v9](./mantine/README.md) | [Bộ luật AI Agents (`AGENTS.md`)](../AGENTS.md)  
> **Mục tiêu:** Tra cứu nhanh 3 điều cấm kỵ, 12 tiêu chí DoD PR, 4 Cheat-Recipes tự chứa theo chuẩn `mantine.dev` / `tanstack.com/query/v5`, và ma trận đồng bộ 2 chiều chính xác **131 Core Rule IDs (+ 18 Vercel Sub-Rules)**.

---

## MỤC LỤC

1. [Lộ Trình Đọc 3 Giai Đoạn & 3 Điều Cấm Kỵ Cốt Lõi](#1-lộ-trình-đọc-3-giai-đoạn-3-điều-cấm-kỵ-cốt-lõi)
2. [Checklist Nghiệm Thu PR 12 Tiêu Chí (Definition of Done)](#2-checklist-nghiệm-thu-pr-12-tiêu-chí-definition-of-done)
3. [Top 4 Công Thức Viết Mã Tự Chứa (Cheat-Recipes)](#3-top-4-công-thức-viết-mã-tự-chứa-cheat-recipes)
4. [Bảng Tổng Hợp 11 Nhóm Tiền Tố Quy Chuẩn (131 Core + 18 Sub-Rules)](#4-bảng-tổng-hợp-11-nhóm-tiền-tố-quy-chuẩn-131-core-18-sub-rules)
5. [Phụ Lục Tra Cứu Toàn Diện 131 Core Rule IDs (+ 18 Vercel Sub-Rules)](#5-phụ-lục-tra-cứu-toàn-diện-131-core-rule-ids-18-vercel-sub-rules)
6. [Các Lệnh CLI Hàng Ngày Cho Kỹ Sư](#6-các-lệnh-cli-hàng-ngày-cho-kỹ-sư)

---

## 1. Lộ Trình Đọc 3 Giai Đoạn & 3 Điều Cấm Kỵ Cốt Lõi

```mermaid
flowchart LR
    D1["Giai doan 1: Ngay 1 (15 phut)<br/>Doc Quick Reference Sheet<br/>Nam 3 Dieu Cam Ky Cot Loi<br/>Chay npm run dev & npm test"] --> W1["Giai doan 2: Tuan 1 (1 gio)<br/>Doc 01-foundations/ (3 file)<br/>Doc Design System (SEM-*) & Forms<br/>Doc Testing & QA"]
    W1 --> FT["Giai doan 3: Theo Tinh Nang<br/>A11y / Motion / Mobile -> 02-ui-and-design-system/<br/>Auth / API -> 03-quality-and-security/<br/>Perf / Obs / i18n / DevOps -> 04-performance-and-ops/"]
```

### 3 Điều Cấm Kỵ Cốt Lõi Cần Nhớ Ngay Ngày Đầu

1. **`ERROR` — Zero `any`:** Cấm dùng `any` và ép kiểu cưỡng bức `as unknown as`; dùng `unknown` kết hợp Zod v4 / Type Guard ([`STD-TS-001`](./01-foundations/coding-standards.md#std-ts-001)).
2. **`ERROR` — Mantine-First — Zero Raw HTML:** Cấm dùng thẻ HTML thô (`<div>`, `<span>`, `<p>`, `<h1>`–`<h6>`, `<button>`, `<a>`, `<form>`, `<input>`, `<table>`, `<svg>`) hay gắn `onClick` vào `Box`/`Paper`/`Card`/`Text` trên code Mantine v9 ([`SEM-HTML-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-html-001)–[`003`](./02-ui-and-design-system/design-system-and-styling.md#sem-html-003)).
3. **`ERROR` — Zero-Hex Semantic-Only & No Inline Overrides:** Cấm HEX/RGB/HSL, màu vật lý (`blue`/`teal`/`red`/`gray`/`white`/`black`), shade số đơn lẻ (`brand.6`), `bd=`, `bdrs=`, `style={{...}}`, Tailwind/CVA/`cn()`, và hardcode `px` ([`SEM-TOKEN-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-001)–[`008`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-008)).

---

## 2. Checklist Nghiệm Thu PR 12 Tiêu Chí (Definition of Done)

```markdown
### PR Verification Checklist (SQB HUST Frontend v9.0)

- [ ] 1. Type Safety: 0 lỗi `npm run type-check`, không dùng `any` / `as unknown as` (STD-TS-001).
- [ ] 2. Mantine-First: 0 thẻ raw HTML & 0 non-semantic `onClick` trên code Mantine mới/migrate (SEM-HTML-001..003).
- [ ] 3. Zero-Hex Styling: 100% dùng 5 vai trò ngữ nghĩa (`brand|success|warning|danger|neutral`), `c="dimmed"`, `*.module.css` + `rem()` (SEM-TOKEN-001..008).
- [ ] 4. Forms & Zod v4: Form mới dùng `@mantine/form` (`uncontrolled`) + `schemaResolver(zodSchema, { sync: true })` + `<Box component="form" noValidate>`.
- [ ] 5. State & Realtime: Không fetch trong `useEffect`; dùng TanStack Query v5 `queryKeys` (17 domains) + `AbortSignal` + đồng bộ STOMP vào `QueryClient` (STD-ASYNC-001, API-003).
- [ ] 6. i18n, Time & Errors: `useTranslation()` (`vi`/`ja`, 0 chuỗi cứng), UTC+7 `Asia/Ho_Chi_Minh` qua hoisted `Intl.DateTimeFormat`, lỗi cấu trúc `ApiClientError` / RFC 7807 (I18N-001, STD-TIME-001..002, STD-ERR-001).
- [ ] 7. Clean React 19: Component `.tsx` <= 250 dòng, `ref` as prop, ternary `? : null`, 0 `console.log`/`debugger` (STD-SIZE-001, STD-REF-001, STD-VCL-001, STD-CLEAN-001).
- [ ] 8. Accessibility: Đủ `aria-label`, heading tuyến tính, touch target `rem(44px)`, và `jest-axe` 0 vi phạm (A11Y-001..012).
- [ ] 9. Testing: Unit test Mantine import `{ render, screen, userEvent }` từ `@test-utils`; `npm test` pass 100%.
- [ ] 10. Static UI & Audit Gate: `npm run lint`, `npm run stylelint`, `npm run ui:lint`, `npm run audit:strict` đạt Exit Code 0.
- [ ] 11. Build Gate: `npm run build` (Vite 5 production build) đạt Exit Code 0.
- [ ] 12. Docs Gate: `npm run verify:docs` đạt 0 errors, 0 warnings khi chỉnh sửa tài liệu.
```

---

## 3. Top 4 Công Thức Viết Mã Tự Chứa (Cheat-Recipes)

### Recipe 1: Custom Clickable Card Dựng Từ Mantine Primitives (`SEM-PROPS-002`)

```tsx
// Correct: UnstyledButton + Paper withBorder + mod + CSS Module Zero-Hex
import { Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import classes from './SubjectCard.module.css'

export interface SubjectCardProps {
  title: string
  subtitle: string
  active?: boolean
  onSelect: () => void
}

export function SubjectCard({
  title,
  subtitle,
  active,
  onSelect,
}: SubjectCardProps) {
  return (
    <UnstyledButton
      onClick={onSelect}
      className={classes.root}
      mod={{ active }}
      w="100%"
    >
      <Paper withBorder p="md" radius="md" className={classes.card}>
        <Stack gap="xs">
          <Title order={3} size="h4">
            {title}
          </Title>
          <Text size="sm" c="dimmed">
            {subtitle}
          </Text>
        </Stack>
      </Paper>
    </UnstyledButton>
  )
}
```

```css
/* SubjectCard.module.css */
.root {
  display: block;
  text-align: start;
  border-radius: var(--mantine-radius-md);

  &:focus-visible {
    outline: rem(2px) solid var(--mantine-primary-color-filled);
    outline-offset: rem(2px);
  }
}

.card {
  background-color: light-dark(
    var(--mantine-color-gray-0),
    var(--mantine-color-dark-6)
  );
  transition: border-color 150ms ease;

  .root[data-active] & {
    border-color: var(--mantine-primary-color-filled);
  }
}
```

### Recipe 2: Form Chuẩn `@mantine/form` (`uncontrolled`) + Zod v4 (`schemaResolver`)

```tsx
// Correct: @mantine/form uncontrolled + Zod v4 + react-i18next
import { Box, Button, Group, Select, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { schemaResolver } from '@mantine/form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

const proposalSchema = z.object({
  title: z.string().min(5),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
})

type ProposalFormValues = z.infer<typeof proposalSchema>

const DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Dễ' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HARD', label: 'Khó' },
]

export function QuestionProposalForm({
  onSubmitValues,
}: {
  onSubmitValues: (values: ProposalFormValues) => Promise<void>
}) {
  const { t } = useTranslation('academic')
  const form = useForm<ProposalFormValues>({
    mode: 'uncontrolled',
    initialValues: { title: '', difficulty: 'MEDIUM' },
    validate: schemaResolver(proposalSchema, { sync: true }),
  })

  return (
    <Box
      component="form"
      noValidate
      onSubmit={form.onSubmit(async (values) => {
        await onSubmitValues(values)
      })}
    >
      <Stack gap="md">
        <TextInput
          label={t('proposal.titleLabel')}
          placeholder={t('proposal.titlePlaceholder')}
          key={form.key('title')}
          {...form.getInputProps('title')}
        />
        <Select
          label={t('proposal.difficultyLabel')}
          data={DIFFICULTY_OPTIONS}
          key={form.key('difficulty')}
          {...form.getInputProps('difficulty')}
        />
        <Group justify="flex-end">
          <Button type="submit" color="brand" loading={form.submitting}>
            {t('proposal.submit')}
          </Button>
        </Group>
      </Stack>
    </Box>
  )
}
```

### Recipe 3: Data-Fetching Hook Chuẩn TanStack Query v5 `queryOptions()` + `AbortSignal` + Zod v4

```ts
// Correct: TanStack Query v5 queryOptions() Factory + AbortSignal + Zod v4 tự chứa
import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import { z } from 'zod'

const questionSummarySchema = z.object({
  id: z.number(),
  subjectCode: z.string(),
  title: z.string(),
})

const questionListResponseSchema = z.object({
  items: z.array(questionSummarySchema),
})

export type QuestionSummary = z.infer<typeof questionSummarySchema>

async function fetchQuestionList(
  subjectId: number,
  signal?: AbortSignal
): Promise<QuestionSummary[]> {
  const response = await fetch(`/api/v1/subjects/${subjectId}/questions`, {
    credentials: 'include',
    signal,
  })
  if (!response.ok) {
    throw new Error('Không thể tải danh sách câu hỏi.')
  }
  const raw: unknown = await response.json()
  return questionListResponseSchema.parse(raw).items
}

export const questionQueries = {
  all: () => ['questions'] as const,
  bySubject: (subjectId: number) =>
    queryOptions({
      queryKey: ['questions', 'bySubject', subjectId] as const,
      queryFn: ({ signal }) => fetchQuestionList(subjectId, signal),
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

### Recipe 4: Unit Test Chuẩn Vitest 2.1 + `@test-utils` + `jest-axe`

```tsx
// Correct: Import render/screen/userEvent từ @test-utils + Accessible Queries + axe
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent } from '@test-utils'
import { SubjectCard } from './SubjectCard'

describe('SubjectCard', () => {
  it('invokes onSelect when clicked and has zero axe violations', async () => {
    const user = userEvent.setup()
    const handleSelect = vi.fn()

    const { container } = render(
      <SubjectCard
        title="IT4409 - Công nghệ Web"
        subtitle="120 câu hỏi ôn tập"
        onSelect={handleSelect}
      />
    )

    await user.click(screen.getByRole('button', { name: /it4409/i }))
    expect(handleSelect).toHaveBeenCalledTimes(1)
    expect(await axe(container)).toHaveNoViolations()
  })
})
```

---

## 4. Bảng Tổng Hợp 11 Nhóm Tiền Tố Quy Chuẩn (131 Core + 18 Sub-Rules)

| Tiền tố | Lĩnh vực chuyên môn | Số quy tắc | Mức độ | File SSOT duy nhất |
| :---: | :--- | :---: | :---: | :--- |
| **`STD-*`** | Coding Standards, TS Strict, React 19 & JS Perf | **16 Core** _(+ 18 Sub)_ | `ERROR` / `WARN` | [`01-foundations/coding-standards.md`](./01-foundations/coding-standards.md) |
| **`SEM-*`** | Semantic Design System, Zero-Hex Styling & Governance | **19** | `ERROR` / `WARN` | [`02-ui-and-design-system/design-system-and-styling.md`](./02-ui-and-design-system/design-system-and-styling.md) |
| **`A11Y-*`** | Accessibility WCAG 2.2 AA & Focus Management | **12** | `ERROR` / `WARN` | [`02-ui-and-design-system/accessibility.md`](./02-ui-and-design-system/accessibility.md) |
| **`MOTION-*`** | Dual-Track Motion & View Transitions | **8** | `ERROR` / `WARN` | [`02-ui-and-design-system/view-transitions-and-motion.md`](./02-ui-and-design-system/view-transitions-and-motion.md) |
| **`MOB-*`** | Responsive Web, Mobile-First & Touch UX Mantine v9 | **10** | `ERROR` / `WARN` | [`02-ui-and-design-system/responsive-and-touch-ux.md`](./02-ui-and-design-system/responsive-and-touch-ux.md) |
| **`API-*`** | API Contracts, Query Deduping, Retry & Offline | **12** | `ERROR` / `WARN` | [`03-quality-and-security/api-contracts-and-resilience.md`](./03-quality-and-security/api-contracts-and-resilience.md) |
| **`SEC-*`** | Frontend Security (OWASP), Auth, Headers & Session Purge | **11** | `ERROR` / `WARN` | [`03-quality-and-security/security-and-auth.md`](./03-quality-and-security/security-and-auth.md) |
| **`PERF-*`** | Core Web Vitals, Bundle Budget <= 180KB & Virtualization | **13** | `ERROR` / `WARN` | [`04-performance-and-ops/performance-and-web-vitals.md`](./04-performance-and-ops/performance-and-web-vitals.md) |
| **`OBS-*`** | Observability, Error Boundaries, Trace & Telemetry | **9** | `ERROR` / `WARN` | [`04-performance-and-ops/observability-and-telemetry.md`](./04-performance-and-ops/observability-and-telemetry.md) |
| **`I18N-*`** | Internationalization (`react-i18next`), `Intl.*` & RTL | **9** | `ERROR` / `WARN` | [`04-performance-and-ops/internationalization.md`](./04-performance-and-ops/internationalization.md) |
| **`OPS-*`** | Env Validation, Docker Nginx, Vercel, CI/CD & SemVer | **12** | `ERROR` / `WARN` | [`04-performance-and-ops/release-and-devops.md`](./04-performance-and-ops/release-and-devops.md) |
| **TỔNG** | **11 Miền Tiền Tố — 1 File = 1 Prefix SSOT** | **131 Core + 18 Sub** | — | **100% đối soát 2 chiều qua `npm run verify:docs`** |

---

## 5. Phụ Lục Tra Cứu Toàn Diện 131 Core Rule IDs (+ 18 Vercel Sub-Rules)

### 5.1. Coding Standards & TypeScript Strict (`STD-*`: 16 Core + 18 Sub)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`STD-TS-001`](./01-foundations/coding-standards.md#std-ts-001) | Cấm `any` và ép kiểu `as unknown as`; dùng `unknown` + Zod/Type Guard | `ERROR` | `[Active]` |
| [`STD-TS-002`](./01-foundations/coding-standards.md#std-ts-002) | Khai báo tường minh kiểu trả về cho exported functions, services & hooks | `WARN` | `[Active]` |
| [`STD-TS-003`](./01-foundations/coding-standards.md#std-ts-003) | Discriminated Unions & kiểm tra an toàn khi truy cập mảng/Record | `WARN` | `[Active]` |
| [`STD-ASYNC-001`](./01-foundations/coding-standards.md#std-async-001) | Liên kết `signal?: AbortSignal` cho search/fetch viết mới | `ERROR` | `[Active]` |
| [`STD-TIME-001`](./01-foundations/coding-standards.md#std-time-001) | 100% thời gian trao đổi API là ISO-8601 UTC (`Z`) | `ERROR` | `[Active]` |
| [`STD-TIME-002`](./01-foundations/coding-standards.md#std-time-002) | Hiển thị ngày giờ qua hoisted `Intl.DateTimeFormat` khóa múi giờ `Asia/Ho_Chi_Minh` | `ERROR` | `[Active]` |
| [`STD-ERR-001`](./01-foundations/coding-standards.md#std-err-001) | Phân cấp lỗi có cấu trúc (`ApiClientError` + `rfc7807-parser.ts`), cấm throw string | `ERROR` | `[Active]` |
| [`STD-PURE-001`](./01-foundations/coding-standards.md#std-pure-001) | Pure Render & bất biến dữ liệu (không mutate props/state) | `ERROR` | `[Active]` |
| [`STD-NAME-001`](./01-foundations/coding-standards.md#std-name-001) | Đặt tên đối xứng: boolean `is/has/can`, handler `handle*`, prop `on*` | `WARN` | `[Active]` |
| [`STD-SIZE-001`](./01-foundations/coding-standards.md#std-size-001) | Giới hạn tệp component `.tsx` <= 250 dòng | `WARN` | `[Active]` |
| [`STD-REF-001`](./01-foundations/coding-standards.md#std-ref-001) | Truyền `ref` trực tiếp như prop & dùng `use()` chuẩn React 19 (`react19-no-forwardref`) | `ERROR` | `[Active]` |
| [`STD-CLEAN-001`](./01-foundations/coding-standards.md#std-clean-001) | Cấm `console.log()` và `debugger` trong mã nguồn production | `ERROR` | `[Active]` |
| [`STD-EXEMPT-001`](./01-foundations/coding-standards.md#std-exempt-001) | Ngoại lệ chuẩn `rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD` | `WARN` | `[Active]` |
| [`STD-MEMO-001`](./01-foundations/coding-standards.md#std-memo-001) | Memoization tỉnh táo (`useMemo`/`useCallback` có lý do rõ) | `WARN` | `[Active]` |
| [`STD-MAGIC-001`](./01-foundations/coding-standards.md#std-magic-001) | Cấm magic pixel và magic z-index | `WARN` | `[Active]` |
| [`STD-VCL-001`](./01-foundations/coding-standards.md#std-vcl-001) | Render điều kiện dùng ternary `? : null` chống rò rỉ `"0"` (`rendering-conditional-render`) | `ERROR` | `[Active]` |

- **18 Vercel Sub-Rules đi kèm (xem bảng chi tiết tại `coding-standards.md`):**
  - [Nhóm 14 JS Performance Sub-Rules (`STD-JS-001..014`)](./01-foundations/coding-standards.md#std-js-group)
  - [Nhóm 4 Advanced React Sub-Rules (`STD-ADV-001..004`)](./01-foundations/coding-standards.md#std-adv-group)

### 5.2. Semantic Design System & Zero-Hex Styling (`SEM-*`: 19)

| Mã Quy Chuẩn | Trọng tâm | Mức độ |
| :---: | :--- | :---: |
| [`SEM-HTML-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-html-001) | Cấm thẻ HTML tương tác & nội dung thô; import trực tiếp `@mantine/core` | `ERROR` |
| [`SEM-HTML-002`](./02-ui-and-design-system/design-system-and-styling.md#sem-html-002) | Cấm `<div>`/`<span>` thô; bảo toàn landmarks bằng `AppShell.*` / `Box component` | `ERROR` |
| [`SEM-HTML-003`](./02-ui-and-design-system/design-system-and-styling.md#sem-html-003) | Cấm gắn `onClick` vào `Box`, `Paper`, `Card`, `Text` | `ERROR` |
| [`SEM-TOKEN-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-001) | Zero-Hex & Semantic Alias duy nhất qua `DEFAULT_THEME.colors` (`brand: blue`) tại `src/theme.ts` | `ERROR` |
| [`SEM-TOKEN-002`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-002) | JSX `color`/`c` chỉ dùng 5 vai trò ngữ nghĩa (`brand..neutral`) & `dimmed` | `ERROR` |
| [`SEM-TOKEN-003`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-003) | Cấm `bd=`, `bdrs=`, và inline `style={{...}}` trong JSX | `ERROR` |
| [`SEM-TOKEN-004`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-004) | CSS Modules dùng semantic `--mantine-*` + duy nhất ngoại lệ `light-dark(gray-0, dark-6)` | `ERROR` |
| [`SEM-TOKEN-005`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-005) | Cô lập CSS 2 tầng (`src/styles/*.module.css` -> domain `*.module.css`) & `@container` | `WARN` |
| [`SEM-TOKEN-006`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-006) | Cấm Tailwind/CVA/`cn()` trên code Mantine mới; áp dụng Styling 3 bậc & `@layer mantine, components;` | `ERROR` |
| [`SEM-TOKEN-007`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-007) | Zero-FOUC Light/Dark qua script khởi tạo `index.html` + `MantineProvider defaultColorScheme="auto"` | `ERROR` |
| [`SEM-TOKEN-008`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-008) | Cấm hardcode `px` cho typography, spacing, radius (dùng scale / `rem()`) | `ERROR` |
| [`SEM-TOKEN-009`](./02-ui-and-design-system/design-system-and-styling.md#sem-token-009) | Tuân thủ thang Z-Index Mantine (`100`–`400`), cấm `z-index: 9999` | `WARN` |
| [`SEM-PROPS-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-props-001) | Tận dụng `variant`, `size`, `radius` & Styles API thay vì tạo wrapper lặp | `WARN` |
| [`SEM-PROPS-002`](./02-ui-and-design-system/design-system-and-styling.md#sem-props-002) | Custom domain component dựng trên Mantine primitives | `ERROR` |
| [`SEM-PROPS-003`](./02-ui-and-design-system/design-system-and-styling.md#sem-props-003) | Chuẩn `mod={{ active, selected }}` + `&[data-*]` trong `*.module.css` | `WARN` |
| [`SEM-PROPS-004`](./02-ui-and-design-system/design-system-and-styling.md#sem-props-004) | Quy trình 4 bước adapt snippet từ `ui.mantine.dev` sang Vite SPA + `react-router-dom` | `WARN` |
| [`SEM-PROPS-005`](./02-ui-and-design-system/design-system-and-styling.md#sem-props-005) | Cấm `key={index}`, rò rỉ `0` và inline `<svg>` (dùng `@tabler/icons-react`) | `ERROR` |
| [`SEM-GOV-001`](./02-ui-and-design-system/design-system-and-styling.md#sem-gov-001) | Ngoại lệ có thời hạn chuẩn `rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD` | `WARN` |
| [`SEM-GOV-002`](./02-ui-and-design-system/design-system-and-styling.md#sem-gov-002) | Storybook Living Catalog (`*.stories.tsx` CSF 3.0 + Light/Dark + A11y) `[Target]` | `WARN` |

### 5.3. Accessibility WCAG 2.2 AA (`A11Y-*`: 12)

| Mã Quy Chuẩn | Trọng tâm | Mức độ |
| :---: | :--- | :---: |
| [`A11Y-001`](./02-ui-and-design-system/accessibility.md#a11y-001) | Tương phản màu WCAG 2.2 AA >= 4.5:1 (text) & >= 3:1 (UI) | `ERROR` |
| [`A11Y-002`](./02-ui-and-design-system/accessibility.md#a11y-002) | Vùng chạm cảm ứng mobile tối thiểu `rem(44px)` | `WARN` |
| [`A11Y-003`](./02-ui-and-design-system/accessibility.md#a11y-003) | Landmarks (`AppShell.*` / `main` / `nav`) & Skip-link | `ERROR` |
| [`A11Y-004`](./02-ui-and-design-system/accessibility.md#a11y-004) | Phân cấp `Title order={1..6}` tuyến tính không nhảy cóc | `WARN` |
| [`A11Y-005`](./02-ui-and-design-system/accessibility.md#a11y-005) | `alt` trên `Image`/`Avatar` & `aria-label` trên mọi nút icon-only | `WARN` |
| [`A11Y-006`](./02-ui-and-design-system/accessibility.md#a11y-006) | Liên kết A11y Form Controls (`label`, `error`, `aria-describedby`) | `WARN` |
| [`A11Y-007`](./02-ui-and-design-system/accessibility.md#a11y-007) | Cấm `outline: none` thiếu `:focus-visible` rõ nét | `ERROR` |
| [`A11Y-008`](./02-ui-and-design-system/accessibility.md#a11y-008) | Điều hướng bàn phím đầy đủ, `useFocusTrap` & `useHotkeys` | `ERROR` |
| [`A11Y-009`](./02-ui-and-design-system/accessibility.md#a11y-009) | ARIA Live Regions (`@mantine/notifications`, `VisuallyHidden` milestone) | `WARN` |
| [`A11Y-010`](./02-ui-and-design-system/accessibility.md#a11y-010) | Tôn trọng `useReducedMotion()` & `prefers-reduced-motion` | `WARN` |
| [`A11Y-011`](./02-ui-and-design-system/accessibility.md#a11y-011) | Cấm dùng màu sắc làm phương tiện duy nhất (luôn kèm icon/chữ) | `WARN` |
| [`A11Y-012`](./02-ui-and-design-system/accessibility.md#a11y-012) | Kiểm thử A11y tự động 0 vi phạm qua `jest-axe` trong Vitest | `ERROR` |

### 5.4. View Transitions & Motion (`MOTION-*`: 8)

| Mã Quy Chuẩn | Trọng tâm | Mức độ |
| :---: | :--- | :---: |
| [`MOTION-001`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-001) | Ý nghĩa không gian, GPU-only (`transform`/`opacity`), `150ms–300ms` | `ERROR` |
| [`MOTION-002`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-002) | Điều hướng có hướng bằng `document.startViewTransition` / `transitionTypes` | `WARN` |
| [`MOTION-003`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-003) | Placement Rule: đặt ranh giới chuyển cảnh trước DOM node, không bọc layout thừa | `ERROR` |
| [`MOTION-004`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-004) | `view-transition-name` duy nhất theo ID cho Shared Element đang mount | `ERROR` |
| [`MOTION-005`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-005) | Khai báo `default="none"` có chủ đích khi dùng named transition | `WARN` |
| [`MOTION-006`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-006) | List identity theo `item.id` & Mantine `Collapse` | `WARN` |
| [`MOTION-007`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-007) | Dual-Track trên React 19 + Vite 5 + React Router v6 (`Transition` + `view-transitions.css`) | `WARN` |
| [`MOTION-008`](./02-ui-and-design-system/view-transitions-and-motion.md#motion-008) | An toàn tiền đình qua `useReducedMotion()` & `@media (prefers-reduced-motion)` | `ERROR` |

### 5.5. Responsive Web & Touch UX (`MOB-*`: 10)

| Mã Quy Chuẩn | Trọng tâm | Mức độ |
| :---: | :--- | :---: |
| [`MOB-001`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-001) | 5 breakpoints chuẩn `$mantine-breakpoint-xs..xl` (`postcss.config.mjs`) | `ERROR` |
| [`MOB-002`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-002) | Ưu tiên CSS-First (`hiddenFrom`/`visibleFrom`, responsive props) tránh resize flicker | `WARN` |
| [`MOB-003`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-003) | Touch target tối thiểu `rem(44px)` trên thiết bị cảm ứng | `ERROR` |
| [`MOB-004`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-004) | Điều hướng mobile bằng `AppShell` + `Drawer` + `Burger` | `ERROR` |
| [`MOB-005`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-005) | Bọc bảng rộng bằng `<Table.ScrollContainer>` chống tràn ngang | `ERROR` |
| [`MOB-006`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-006) | Thích ứng Safe Area Insets (`env(safe-area-inset-*)`) | `WARN` |
| [`MOB-007`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-007) | Sử dụng `100dvh` chống nhảy viewport bàn phím ảo | `WARN` |
| [`MOB-008`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-008) | Responsive Modal (`fullScreen={isMobile}`) & Bottom Drawer | `WARN` |
| [`MOB-009`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-009) | Mobile Media/Image Upload, Emoji/Chat Input & Exam Keyboard UX | `WARN` |
| [`MOB-010`](./02-ui-and-design-system/responsive-and-touch-ux.md#mob-010) | Viewport Accessibility (`[Active]`, zoom 200%) & PWA Readiness (`[Target]`) | `WARN` |

### 5.6. API Contracts & Resilience (`API-*`: 12)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`API-001`](./03-quality-and-security/api-contracts-and-resilience.md#api-001) | Contract-First đồng bộ DTO từ OpenAPI staging (`scripts/generate-domain-types.mjs`) | `ERROR` | `[Active/Target]` |
| [`API-002`](./03-quality-and-security/api-contracts-and-resilience.md#api-002) | Chuẩn hóa lỗi API qua `src/lib/api-error.ts` + `rfc7807-parser.ts` | `ERROR` | `[Active]` |
| [`API-003`](./03-quality-and-security/api-contracts-and-resilience.md#api-003) | Chuyển tiếp `signal?: AbortSignal` xuống Axios / HTTP client | `ERROR` | `[Active]` |
| [`API-004`](./03-quality-and-security/api-contracts-and-resilience.md#api-004) | Backoff/Jitter (`src/utils/backoff-retry.ts` `[Active]`) & `Idempotency-Key` (`[Target]`) | `WARN` | `[Active/Target]` |
| [`API-005`](./03-quality-and-security/api-contracts-and-resilience.md#api-005) | Giám sát kết nối mạng qua `useNetwork()` (`@mantine/hooks`) + `Alert` | `WARN` | `[Target]` |
| [`API-006`](./03-quality-and-security/api-contracts-and-resilience.md#api-006) | Lưu nháp ngoại tuyến / hàng đợi gửi lại có khóa chống trùng | `WARN` | `[Target]` |
| [`API-007`](./03-quality-and-security/api-contracts-and-resilience.md#api-007) | Cấm hardcode endpoint & cấm gọi Axios trực tiếp trong UI (`src/services/*.service.ts`) | `ERROR` | `[Active]` |
| [`API-008`](./03-quality-and-security/api-contracts-and-resilience.md#api-008) | Xác thực payload phản hồi trọng yếu bằng Zod v4 tại tầng service | `WARN` | `[Active]` |
| [`API-009`](./03-quality-and-security/api-contracts-and-resilience.md#api-009) | Phân tầng `staleTime`, `gcTime` & `refetchOnWindowFocus` trên TanStack Query theo độ biến động | `WARN` | `[Active]` |
| [`API-010`](./03-quality-and-security/api-contracts-and-resilience.md#api-010) | Chuẩn hóa Mock Service Worker (`msw` v2) cho integration test | `ERROR` | `[Target]` |
| [`API-011`](./03-quality-and-security/api-contracts-and-resilience.md#api-011) | Triệt tiêu request waterfall bằng `Promise.all` (`async-parallel`) | `ERROR` | `[Active]` |
| [`API-012`](./03-quality-and-security/api-contracts-and-resilience.md#api-012) | Khử trùng lặp request client bằng TanStack Query Cache & `queryKeys` (`client-swr-dedup`) | `WARN` | `[Active]` |

### 5.7. Frontend Security & Auth (`SEC-*`: 11)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`SEC-001`](./03-quality-and-security/security-and-auth.md#sec-001) | Cấm render HTML thô không qua `DOMPurify.sanitize()` | `ERROR` | `[Active]` |
| [`SEC-002`](./03-quality-and-security/security-and-auth.md#sec-002) | Cấu hình Content Security Policy (CSP) chặt trong `nginx.conf` & `vercel.json` | `ERROR` | `[Target]` |
| [`SEC-003`](./03-quality-and-security/security-and-auth.md#sec-003) | Quản trị phiên: `authStore` persist + Mutex Refresh `[Active]` -> HttpOnly Cookie `[Target]` | `ERROR` | `[Active/Target]` |
| [`SEC-004`](./03-quality-and-security/security-and-auth.md#sec-004) | Che giấu PII bằng `src/utils/pii-masker.ts`, không lộ email/token vào log hay URL | `ERROR` | `[Active]` |
| [`SEC-005`](./03-quality-and-security/security-and-auth.md#sec-005) | Chống Clickjacking (`X-Frame-Options` trong `nginx.conf` & `vercel.json`) | `ERROR` | `[Active]` |
| [`SEC-006`](./03-quality-and-security/security-and-auth.md#sec-006) | Phòng chống DOM Clobbering & Prototype Pollution (`Map`, `Object.hasOwn`, Zod) | `WARN` | `[Active]` |
| [`SEC-007`](./03-quality-and-security/security-and-auth.md#sec-007) | `<Anchor target="_blank" rel="noopener noreferrer">` & `getSafeNext()` chống Open Redirect | `ERROR` | `[Active]` |
| [`SEC-008`](./03-quality-and-security/security-and-auth.md#sec-008) | Mutex Refresh Queue chống 401 race condition trong `src/services/api.ts` | `ERROR` | `[Active]` |
| [`SEC-009`](./03-quality-and-security/security-and-auth.md#sec-009) | Kiểm soát CORS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` & HSTS `[Target]` | `ERROR` | `[Active/Target]` |
| [`SEC-010`](./03-quality-and-security/security-and-auth.md#sec-010) | Session Purge sạch khi logout (`onLogout` -> `clearAuth()` + `queryClient.clear()` + STOMP disconnect) | `ERROR` | `[Active]` |
| [`SEC-011`](./03-quality-and-security/security-and-auth.md#sec-011) | Bảo vệ Route Guard theo vai trò (`STUDENT`/`LECTURER`/`ADMIN`) + xác thực RBAC phía backend | `ERROR` | `[Active]` |

### 5.8. Performance & Core Web Vitals (`PERF-*`: 13)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`PERF-001`](./04-performance-and-ops/performance-and-web-vitals.md#perf-001) | Đạt ngưỡng Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) | `ERROR` | `[Active]` |
| [`PERF-002`](./04-performance-and-ops/performance-and-web-vitals.md#perf-002) | Ngân sách First Load JS <= 180KB (gzip), Vite `manualChunks` & `rollup-plugin-visualizer` `[Target]` | `ERROR` | `[Active/Target]` |
| [`PERF-003`](./04-performance-and-ops/performance-and-web-vitals.md#perf-003) | Code-splitting route & widget nặng qua `React.lazy` + `src/lib/lazyWithRetry.ts` | `ERROR` | `[Active]` |
| [`PERF-004`](./04-performance-and-ops/performance-and-web-vitals.md#perf-004) | Ảo hóa danh sách/bảng > 100 dòng bằng `@tanstack/react-virtual` | `ERROR` | `[Active]` |
| [`PERF-005`](./04-performance-and-ops/performance-and-web-vitals.md#perf-005) | Tối ưu hình ảnh qua Mantine `<Image>` (`loading="lazy"`, kích thước tường minh, WebP/AVIF) | `WARN` | `[Active]` |
| [`PERF-006`](./04-performance-and-ops/performance-and-web-vitals.md#perf-006) | Dùng `useMemo`/`useCallback` có đo lường (`rerender-simple-expression-in-memo`) | `WARN` | `[Active]` |
| [`PERF-007`](./04-performance-and-ops/performance-and-web-vitals.md#perf-007) | Font `Be Vietnam Pro` (`preconnect` + `display=swap` `[Active]`, self-host `@fontsource` `[Target]`) | `WARN` | `[Active/Target]` |
| [`PERF-008`](./04-performance-and-ops/performance-and-web-vitals.md#perf-008) | Tách đọc/ghi DOM chống Layout Thrashing | `WARN` | `[Active]` |
| [`PERF-009`](./04-performance-and-ops/performance-and-web-vitals.md#perf-009) | Zustand atomic selector & độ hạt TanStack Query 17 domains chống re-render lan rộng | `WARN` | `[Active]` |
| [`PERF-010`](./04-performance-and-ops/performance-and-web-vitals.md#perf-010) | Direct imports (`NO_BARREL_IMPORT_LIB`, `NO_BARREL_IMPORT_UTILS`) + chunk `vendor-mantine` | `ERROR` | `[Active]` |
| [`PERF-011`](./04-performance-and-ops/performance-and-web-vitals.md#perf-011) | `content-visibility: auto` cho khối below-the-fold (`rendering-content-visibility`) | `WARN` | `[Active]` |
| [`PERF-012`](./04-performance-and-ops/performance-and-web-vitals.md#perf-012) | Hoisting phần tử JSX/hằng số tĩnh khỏi render scope (`rendering-hoist-jsx`) | `WARN` | `[Active]` |
| [`PERF-013`](./04-performance-and-ops/performance-and-web-vitals.md#perf-013) | Trì hoãn script/SDK bên thứ ba sau mount (`bundle-defer-third-party`) | `ERROR` | `[Active]` |

### 5.9. Observability & Telemetry (`OBS-*`: 9)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`OBS-001`](./04-performance-and-ops/observability-and-telemetry.md#obs-001) | Bắt lỗi tập trung tại Root & Route ErrorBoundary với giao diện fallback Mantine v9 | `ERROR` | `[Active]` |
| [`OBS-002`](./04-performance-and-ops/observability-and-telemetry.md#obs-002) | Lan truyền ngữ cảnh truy vết W3C `traceparent` qua `src/lib/trace-context.ts` | `ERROR` | `[Active]` |
| [`OBS-003`](./04-performance-and-ops/observability-and-telemetry.md#obs-003) | Cấu hình `@sentry/react` phân cấp sampling theo môi trường | `WARN` | `[Target]` |
| [`OBS-004`](./04-performance-and-ops/observability-and-telemetry.md#obs-004) | Lọc bỏ PII qua `src/utils/pii-masker.ts` / `beforeSend` trước khi gửi telemetry | `ERROR` | `[Active]` |
| [`OBS-005`](./04-performance-and-ops/observability-and-telemetry.md#obs-005) | Structured Logger phân cấp qua `src/lib/logger.ts` | `WARN` | `[Active]` |
| [`OBS-006`](./04-performance-and-ops/observability-and-telemetry.md#obs-006) | Thu thập chỉ số RUM không chặn luồng qua `sendBeacon` | `WARN` | `[Target]` |
| [`OBS-007`](./04-performance-and-ops/observability-and-telemetry.md#obs-007) | Chỉ log Plain Objects (POJO), cấm Circular DOM / `SyntheticEvent` | `WARN` | `[Active]` |
| [`OBS-008`](./04-performance-and-ops/observability-and-telemetry.md#obs-008) | Khử bỏ debug console trong production build | `ERROR` | `[Active]` |
| [`OBS-009`](./04-performance-and-ops/observability-and-telemetry.md#obs-009) | Đo lường RUM trên Vercel (`@vercel/analytics` & `@vercel/speed-insights`) | `WARN` | `[Target]` |

### 5.10. Internationalization & Localization (`I18N-*`: 9)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`I18N-001`](./04-performance-and-ops/internationalization.md#i18n-001) | Zero Hardcoded UI Strings qua `react-i18next` (`vi` + `ja`, 7 namespaces) | `ERROR` | `[Active]` |
| [`I18N-002`](./04-performance-and-ops/internationalization.md#i18n-002) | Cấu trúc khóa dịch phân cấp `[namespace]:[screen].[section].[element]` | `WARN` | `[Active]` |
| [`I18N-003`](./04-performance-and-ops/internationalization.md#i18n-003) | Bản địa hóa số & tiền tệ qua `Intl.NumberFormat` / `src/utils/currency.ts` | `ERROR` | `[Active]` |
| [`I18N-004`](./04-performance-and-ops/internationalization.md#i18n-004) | Bản địa hóa ngày giờ tường minh `Asia/Ho_Chi_Minh` qua `src/utils/date.ts` | `ERROR` | `[Active]` |
| [`I18N-005`](./04-performance-and-ops/internationalization.md#i18n-005) | Bố cục đa hướng RTL bằng `<DirectionProvider>` & CSS Logical Properties | `WARN` | `[Active]` |
| [`I18N-006`](./04-performance-and-ops/internationalization.md#i18n-006) | Nạp động namespace / ngôn ngữ phụ (`ja`) tránh phình bundle khởi tạo | `WARN` | `[Active/Target]` |
| [`I18N-007`](./04-performance-and-ops/internationalization.md#i18n-007) | Pluralization & nội suy biến an toàn trên `i18next` | `WARN` | `[Active]` |
| [`I18N-008`](./04-performance-and-ops/internationalization.md#i18n-008) | Type-safe message keys & fallback locale về `vi` | `WARN` | `[Active]` |
| [`I18N-009`](./04-performance-and-ops/internationalization.md#i18n-009) | Hoisting instance `Intl.*` khỏi vòng lặp render | `ERROR` | `[Active]` |

### 5.11. Release Engineering & DevOps (`OPS-*`: 12)

| Mã Quy Chuẩn | Trọng tâm | Mức độ | Trạng thái |
| :---: | :--- | :---: | :---: |
| [`OPS-001`](./04-performance-and-ops/release-and-devops.md#ops-001) | Fail-fast Zod validation cho biến môi trường `VITE_API_URL`, `VITE_WS_URL` | `ERROR` | `[Target]` |
| [`OPS-002`](./04-performance-and-ops/release-and-devops.md#ops-002) | Triển khai `vercel.json` & Multi-stage `Dockerfile` (`nginx-unprivileged`, USER 101) | `ERROR` | `[Active]` |
| [`OPS-003`](./04-performance-and-ops/release-and-devops.md#ops-003) | SPA fallback rewrite (`vercel.json`, `nginx.conf`), `LegacyRedirect.tsx` & nén Gzip | `ERROR` | `[Active]` |
| [`OPS-004`](./04-performance-and-ops/release-and-devops.md#ops-004) | Phân tầng Cache-Busting (`/assets/*` immutable 1 năm, `/index.html` `no-cache`) | `ERROR` | `[Active]` |
| [`OPS-005`](./04-performance-and-ops/release-and-devops.md#ops-005) | Thiết lập Security Headers tập trung trong `nginx.conf` & `vercel.json` | `ERROR` | `[Active]` |
| [`OPS-006`](./04-performance-and-ops/release-and-devops.md#ops-006) | Maintenance Mode & Feature Flags cho phát hành từng phần | `WARN` | `[Target]` |
| [`OPS-007`](./04-performance-and-ops/release-and-devops.md#ops-007) | SemVer 2.0 & Conventional Commits | `WARN` | `[Active]` |
| [`OPS-008`](./04-performance-and-ops/release-and-devops.md#ops-008) | Healthcheck endpoint `/healthz` (HTTP 200) trong `nginx.conf` & `Dockerfile` | `WARN` | `[Active]` |
| [`OPS-009`](./04-performance-and-ops/release-and-devops.md#ops-009) | Phân tách biến công khai `VITE_*` — tuyệt đối không nhúng secret vào SPA bundle | `ERROR` | `[Active]` |
| [`OPS-010`](./04-performance-and-ops/release-and-devops.md#ops-010) | Chốt chặn CI Gate (`type-check`, `lint`, `stylelint`, `ui:lint`, `audit:strict`, `verify:docs`, `test`, `build`) | `ERROR` | `[Active]` |
| [`OPS-011`](./04-performance-and-ops/release-and-devops.md#ops-011) | Chính sách Edge Cache an toàn (public asset cache dài, tuyệt đối không cache API auth) | `WARN` | `[Active]` |
| [`OPS-012`](./04-performance-and-ops/release-and-devops.md#ops-012) | Bảo mật triển khai Vercel Production & CLI Token Hygiene | `ERROR` | `[Active]` |

### 5.12. 10 Quy Tắc Vàng Bắt Buộc Cho Lập Trình Viên SQB HUST

| STT | Mã Quy Tắc | Nội dung bắt buộc | Lỗi thường gặp cần tránh |
| :---: | :--- | :--- | :--- |
| **01** | `RULE-MANTINE-FIRST` | Import trực tiếp `@mantine/core`, `@mantine/hooks`, `@tabler/icons-react`; đóng băng `src/components/ui/`. | Viết `<div onClick={...}>`, `<button>`, hoặc tạo wrapper mỏng mới. |
| **02** | `RULE-ZERO-HEX-D2` | Chỉ dùng 5 vai trò ngữ nghĩa (`brand: blue`, `success`, `warning`, `danger`, `neutral`), `c="dimmed"`, và `--mantine-*`. | Viết `#06c384`, `color="blue"`, `c="white"`, `bg="brand.6"`, `style={{...}}`. |
| **03** | `RULE-THREE-TIER-STYLE` | Styling 3 bậc: Style Props -> 2-Tier `*.module.css` (`rem()`, `$mantine-breakpoint-*`, `mod`) -> Styles API. | Viết `mt="16px"`, `bd="1px solid ..."`, hoặc Tailwind trên file Mantine mới. |
| **04** | `RULE-MANTINE-FORM-ZOD` | Form mới 100% dùng `@mantine/form` (`uncontrolled`, `form.key()`) + Zod v4 `schemaResolver({ sync: true })`. | Tạo `useState` rời rạc cho từng input hoặc dùng `<Form>` legacy cho tính năng mới. |
| **05** | `RULE-QUERY-STOMP-STATE` | Server state qua TanStack Query v5 (`queryKeys` 17 domains), auth qua Zustand `authStore`, realtime qua STOMP đồng bộ `QueryClient`. | Fetch bằng `useEffect` hoặc gọi Axios trực tiếp trong component. |
| **06** | `RULE-ABORT-AND-ZOD` | Service trong `src/services/*.service.ts` hỗ trợ `signal?: AbortSignal`, Zod parse biên mạng, và `rfc7807-parser.ts`. | Hardcode URL `/api/v1/...` trực tiếp trong page. |
| **07** | `RULE-I18N-AND-TIME` | 100% chuỗi hiển thị qua `useTranslation()` (`vi`/`ja`); hiển thị ngày giờ UTC+7 `Asia/Ho_Chi_Minh` qua hoisted `Intl.DateTimeFormat`. | Hardcode văn bản tiếng Việt trong JSX hoặc nối chuỗi ngày thủ công. |
| **08** | `RULE-EXEMPT-GOVERNANCE` | Ngoại lệ hiếm hoi bắt buộc ghi `// rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD`. | Bỏ qua cảnh báo bằng comment không ghi mã rule hoặc thiếu hạn `until:`. |
| **09** | `RULE-DIRECT-IMPORT-PERF` | Cấm barrel `@/lib` / `@/utils`, giữ First Load JS <= 180KB gzip, lazy-load route/widget nặng qua `React.lazy` + `lazyWithRetry`. | Import nguyên cục từ barrel file hoặc bỏ qua virtualization cho list > 100 dòng. |
| **10** | `RULE-TEST-UTILS-A11Y` | Unit test Mantine import từ `@test-utils`, query bằng `getByRole`, xác minh `axe(container)` 0 vi phạm. | Import `render` trực tiếp từ RTL hoặc query bằng `.className`. |

---

## 6. Các Lệnh CLI Hàng Ngày Cho Kỹ Sư

```bash
# 1. Phát triển cục bộ (Vite dev server tại :5173)
npm run dev

# 2. Kiểm toán tĩnh (TypeScript, ESLint, Prettier, Stylelint, Mantine Zero-Hex, Legacy Audit)
npm run type-check
npm run lint
npm run format:check
npm run stylelint
npm run ui:lint
npm run ui:lint -- src/pages/NewPage.tsx
npm run audit:strict

# 3. Kiểm thử Unit, A11y & E2E
npm test
npm run test:coverage
npm run test:ui

# 4. Kiểm toán tài liệu & Build sản phẩm
npm run verify:docs
npm run build
```
