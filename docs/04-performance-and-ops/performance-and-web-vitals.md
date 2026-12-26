# Chuyên Đề 13: Kỹ Thuật Hiệu Năng & Core Web Vitals (`PERF-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + React Router v6 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Architecture & Structure](../01-foundations/architecture-and-structure.md) | [Coding Standards (`STD-*`)](../01-foundations/coding-standards.md) | [State Management](../01-foundations/state-management.md) | [Observability & Telemetry (`OBS-*`)](./observability-and-telemetry.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **13 mã quy chuẩn `PERF-001` đến `PERF-013`**, khóa ngân sách **First Load JS ≤ 180KB (gzip)** trên Vite 5 SPA và đồng bộ các quy tắc client-side hiệu năng trong `vercel-react-best-practices`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [web.dev — Core Web Vitals (LCP, INP, CLS)](https://web.dev/articles/vitals)
> - [Vite 5 — Building for Production & Rollup `manualChunks`](https://vite.dev/guide/build.html)
> - [TanStack Virtual (`@tanstack/react-virtual`)](https://tanstack.com/virtual/latest)
> - [Vercel React Best Practices (`bundle-dynamic-imports`, `bundle-defer-third-party`, `rendering-content-visibility`, `rendering-hoist-jsx`)](../../.agents/skills/vercel-react-best-practices/SKILL.md)

---

## MỤC LỤC

1. [Triết Lý Hiệu Năng & Đường Ống Tối Ưu Core Web Vitals](#1-triết-lý-hiệu-năng-đường-ống-tối-ưu-core-web-vitals)
2. [Bộ 13 Quy Chuẩn SSOT `PERF-001` Đến `PERF-013`](#2-bộ-13-quy-chuẩn-ssot-perf-001-đến-perf-013)
3. [Case Study Chuẩn Mantine v9 & Vite SPA: `lazyWithRetry`, Hoist JSX & `content-visibility`](#3-case-study-chuẩn-mantine-v9-vite-spa-lazywithretry-hoist-jsx-content-visibility)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate)

---

## 1. Triết Lý Hiệu Năng & Đường Ống Tối Ưu Core Web Vitals

Hiệu năng trên **SQB HUST Frontend** (`@sqb/frontend`, Vite 5 SPA) tuân theo nguyên tắc **Đo lường trước — Tối ưu theo ngân sách**: kiểm soát chặt dung lượng bundle ngay từ lúc đóng gói Rollup (`manualChunks`, tree-shaking, lazy route splitting) đến lúc chạy trên trình duyệt sinh viên (ảo hóa danh sách câu hỏi/bài đăng bằng `@tanstack/react-virtual`, selector nguyên tử Zustand, độ hạt cache TanStack Query v5, hoisting JSX tĩnh và CSS `content-visibility: auto`).

```mermaid
flowchart TD
    B1["1. Build-Time Budget<br/>Vite 5 manualChunks (vendor-react, vendor-query, vendor-mantine)<br/>First Load JS <= 180KB gzip (PERF-002)"] --> B2["2. Route & Widget Splitting<br/>React.lazy + lazyWithRetry cho routes & widget nặng<br/>Defer 3rd-party scripts sau initial render"]
    B2 --> B3["3. Render & Layout Discipline<br/>Hoist static JSX + content-visibility: auto<br/>@tanstack/react-virtual > 100 dòng + Zustand atomic selectors"]
    B3 --> CWV["4. Core Web Vitals Target<br/>LCP <= 2.5s · INP <= 200ms · CLS <= 0.1"]
```

---

## 2. Bộ 13 Quy Chuẩn SSOT `PERF-001` Đến `PERF-013`

<a id="perf-001"></a>

### 2.1. `PERF-001` — Ngưỡng Chuẩn Mực Core Web Vitals (`ERROR` · `[Active]`)

Mọi tuyến đường trọng yếu của SQB HUST (bảng tin học thuật, ngân hàng câu hỏi, luyện tập & thi thử, lớp học phần, nhắn tin realtime, đăng nhập) phải đạt ngưỡng xanh trên phân vị p75 người dùng thực:

- **LCP (Largest Contentful Paint):** ≤ `2.5s`
- **INP (Interaction to Next Paint):** ≤ `200ms`
- **CLS (Cumulative Layout Shift):** ≤ `0.1`

<a id="perf-002"></a>

### 2.2. `PERF-002` — Ngân Sách First Load JS ≤ 180KB (gzip) & Vite `manualChunks` (`ERROR` · `[Active: manualChunks]` / `[Target: rollup-plugin-visualizer]`)

Khóa chặt ngân sách **First Load JS ≤ 180KB (gzip)** cho luồng khởi động SPA ban đầu:

- **`[Active in vite.config.ts]`:** Đã cấu hình Rollup `build.rollupOptions.output.manualChunks` tách riêng các nhóm thư viện ổn định (`vendor-react`, `vendor-query`, `vendor-emoji`, `vendor-stomp`, `vendor-zod`, `vendor-radix`, `vendor-i18n`, `vendor-ui`) để tối ưu hóa bộ đệm trình duyệt giữa các đợt phát hành.
- **`[Target Standard]`:** Bổ sung **`rollup-plugin-visualizer`** (`npm install -D rollup-plugin-visualizer`) vào chế độ phân tích build để kiểm toán treemap từng chunk trước khi merge dependency mới.

<a id="perf-003"></a>

### 2.3. `PERF-003` — Phân Tách Mã Bằng `React.lazy` & `lazyWithRetry` (`ERROR` · `[Active]`)

Áp dụng `bundle-dynamic-imports` cho mọi màn hình route và widget nặng không cần ở lần vẽ đầu tiên (bộ chọn emoji `emoji-picker-react`, trình soạn thảo đề thi, bảng thống kê điểm số):

- Bắt buộc nạp qua **`lazyWithRetry`** (`src/lib/lazyWithRetry.ts`, `[Active]`) thay vì `React.lazy` trần để tự động thử lại tối đa 2 lần (cách nhau `800ms`) và reload an toàn một lần nếu chunk cũ bị vô hiệu hóa sau đợt deploy mới.
- Luôn bọc `<Suspense fallback={<Skeleton ... />}>` với chiều cao giữ chỗ tương ứng để chống nhảy bố cục (CLS).

<a id="perf-004"></a>

### 2.4. `PERF-004` — Bắt Buộc Ảo Hóa Danh Sách/Bảng > 100 Phần Tử (`ERROR` · `[Active: @tanstack/react-virtual]`)

Bất kỳ danh sách hoặc bảng dữ liệu nào vượt quá **100 phần tử** (ngân hàng câu hỏi theo học phần, bảng xếp hạng gamification, lịch sử tin nhắn STOMP, bảng quản trị sinh viên) bắt buộc dùng phân trang server (`Pagination`) hoặc ảo hóa DOM bằng **`@tanstack/react-virtual`** (đã cài sẵn trong `package.json` và triển khai mẫu tại `VirtualDataTable.tsx`) để giữ số nút DOM ổn định và INP dưới `200ms`.

<a id="perf-005"></a>

### 2.5. `PERF-005` — Tối Ưu Hóa Hình Ảnh Qua Mantine `<Image>` (`WARN` · `[Active]`)

Sử dụng Mantine `<Image>` (hoặc `<Avatar>`) với kích thước tường minh (`w`, `h`, hoặc `<AspectRatio>`) để giữ chỗ khung hình chống CLS. Đặt `loading="lazy"` và `decoding="async"` cho toàn bộ ảnh đính kèm bài đăng/câu hỏi nằm dưới nếp gấp; chỉ giữ tải ưu tiên (`loading="eager"`, `fetchPriority="high"`) cho ảnh LCP duy nhất đầu trang.

<a id="perf-006"></a>

### 2.6. `PERF-006` — Memoization Có Đo Lường (`WARN` · `[Active]`)

Tuân thủ `rerender-simple-expression-in-memo` và [`STD-MEMO-001`](../01-foundations/coding-standards.md#std-memo-001): không bọc `useMemo`/`useCallback` cho phép tính nguyên thủy rẻ (`a + b`, chuỗi ngắn, cờ boolean); chỉ memoize phép biến đổi/lọc mảng lớn hoặc tham chiếu callback truyền vào component bọc `React.memo` và Context Provider.

<a id="perf-007"></a>

### 2.7. `PERF-007` — Tối Ưu Web Fonts `Be Vietnam Pro` (`WARN` · `[Active: preconnect + display=swap]` / `[Target: @fontsource]`)

- **`[Active in index.html]`:** Phông chữ `Be Vietnam Pro` (weight `400;500;600;700;800`) được tối ưu bằng `<link rel="preconnect">` tới `fonts.googleapis.com` / `fonts.gstatic.com` kèm tham số `display=swap` tránh chặn hiển thị văn bản (FOIT).
- **`[Target Standard]`:** Chuyển sang self-host bằng `@fontsource/be-vietnam-pro` (kèm subset tiếng Việt) để loại bỏ kết nối mạng tới domain ngoài và ổn định LCP trên mạng nội bộ/di động.

<a id="perf-008"></a>

### 2.8. `PERF-008` — Chống Layout Thrashing & Forced Synchronous Reflow (`WARN` · `[Active]`)

Không xen kẽ đọc thuộc tính hình học DOM (`offsetHeight`, `scrollHeight`, `getBoundingClientRect()`) với thao tác ghi style trong cùng vòng lặp (ví dụ tính vị trí cuộn danh sách tin nhắn); gom toàn bộ thao tác đọc trước rồi mới cập nhật trong `requestAnimationFrame` hoặc ủy thác cho `@tanstack/react-virtual` và CSS Modules.

<a id="perf-009"></a>

### 2.9. `PERF-009` — Selector Nguyên Tử Zustand & Độ Hạt TanStack Query 17 Domains (`WARN` · `[Active]`)

- **Zustand (`authStore`):** Luôn truy cập bằng selector nguyên tử `useAuthStore((s) => s.user)` — cấm destructure toàn bộ store gây re-render diện rộng khi trường khác thay đổi.
- **TanStack Query v5 (`src/lib/query-keys.ts`, 17 domains):** Tách khóa truy vấn theo thực thể (`questions.detail(id)`, `conversations.messageThread(id)`, `posts.comments(postId)`), tận dụng tùy chọn `select` khi component chỉ đọc một lát cắt dữ liệu.
- **Forms:** Sử dụng `@mantine/form` với `mode: 'uncontrolled'` để giới hạn re-render cục bộ trên từng ô nhập liệu.

<a id="perf-010"></a>

### 2.10. `PERF-010` — Direct Imports, Tree-Shaking & Chunk `vendor-mantine` (`ERROR` · `[Active: audit:strict]` / `[Target Phase 2: vendor-mantine]`)

- **`[Active]`:** Bộ kiểm toán `npm run audit:strict` chặn import kiểu barrel gây phình bundle (`NO_BARREL_IMPORT_LIB`, `NO_BARREL_IMPORT_UTILS`). Cấm nhập thư viện nguyên khối nặng (`moment`, `lodash` CommonJS nguyên gói) — dùng native `Intl.*`, `dayjs` (khi chuyển đổi Phase 2), và hàm ES chuẩn.
- **`[Target Phase 2]`:** Khi tích hợp Mantine v9, bổ sung nhánh `vendor-mantine` (cho `@mantine/*` và `@tabler/icons-react`) trong `vite.config.ts` `manualChunks` và gỡ dần `vendor-radix` sau khi hoàn tất migration.

<a id="perf-011"></a>

### 2.11. `PERF-011` — Tối Ưu Bỏ Qua Layout Ngoài Khung Nhìn (`WARN` · `[Active]`)

Áp dụng quy tắc `rendering-content-visibility`: đặt `content-visibility: auto;` kết hợp `contain-intrinsic-size` (viết bằng `rem()`) trong `*.module.css` cho các thẻ câu hỏi, bài đăng học thuật, hoặc bình luận dài nằm dưới nếp gấp để trình duyệt bỏ qua tính toán layout/paint ngoài viewport.

<a id="perf-012"></a>

### 2.12. `PERF-012` — Hoisting Phần Tử JSX Tĩnh Khỏi Render Scope (`WARN` · `[Active]`)

Áp dụng quy tắc `rendering-hoist-jsx`: mọi mảng option cố định (bộ lọc mức độ khó câu hỏi, danh mục học kỳ), icon tĩnh (`<IconBook size={16} stroke={1.5} aria-hidden="true" />`), và skeleton fallback cố định phải khai báo ở module scope bên ngoài function component để không cấp phát lại đối tượng JSX qua mỗi lần render.

<a id="perf-013"></a>

### 2.13. `PERF-013` — Trì Hoãn Script & Thư Viện Bên Thứ Ba (`ERROR` · `[Active]`)

Áp dụng quy tắc `bundle-defer-third-party`: các thư viện nặng hoặc script đo lường không cần cho lần vẽ đầu tiên (trình chọn biểu cảm trong khung chat, SDK analytics) phải được nạp lười sau tương tác người dùng (dynamic `import()` khi mở popover) hoặc sau khi trình duyệt rảnh (`requestIdleCallback`).

---

## 3. Case Study Chuẩn Mantine v9 & Vite SPA: `lazyWithRetry`, Hoist JSX & `content-visibility`

### Mẫu 1: `lazyWithRetry`, Hoisted Static JSX & `@tanstack/react-virtual` Với Mantine v9 Zero-Hex

```tsx
// Incorrect: Import tĩnh widget nặng và tạo mới Skeleton/Icon trong thân component
import { HeavyQuestionEditor } from './HeavyQuestionEditor'

function BadQuestionPanel({ isOpen }: { isOpen: boolean }) {
  return isOpen ? <HeavyQuestionEditor /> : <Skeleton height={180} radius="md" />
}

// Correct: Tách chunk qua lazyWithRetry + Hoist static JSX + Mantine v9 Zero-Hex
import { Suspense, lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { Group, Paper, Skeleton, Stack, Text } from '@mantine/core'
import { IconBook } from '@tabler/icons-react'
import classes from './QuestionBankPanel.module.css'

const BOOK_ICON = <IconBook size={16} stroke={1.5} aria-hidden="true" />
const EDITOR_SKELETON = <Skeleton height={180} radius="md" />

function loadWithChunkRetry<P extends object>(
  factory: () => Promise<{ default: ComponentType<P> }>,
  retries = 2
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    let lastError: unknown
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await factory()
      } catch (error) {
        lastError = error
      }
    }
    throw lastError
  })
}

const QuestionEditorWidget = loadWithChunkRetry(() => import('./QuestionEditorWidget'))

export function QuestionBankPanel({
  subjectTitle,
  isEditing,
}: {
  subjectTitle: string
  isEditing: boolean
}) {
  return (
    <Paper withBorder p="md" radius="md" className={classes.panel}>
      <Stack gap="sm">
        <Group gap="xs">
          {BOOK_ICON}
          <Text size="sm" fw={600}>
            {subjectTitle}
          </Text>
        </Group>
        {isEditing ? (
          <Suspense fallback={EDITOR_SKELETON}>
            <QuestionEditorWidget />
          </Suspense>
        ) : (
          <Text size="sm" c="dimmed">
            Chọn một câu hỏi trong ngân hàng để xem chi tiết hoặc chỉnh sửa.
          </Text>
        )}
      </Stack>
    </Paper>
  )
}
```

### Mẫu 2: CSS `content-visibility: auto` Cho Danh Sách Câu Hỏi & Bài Đăng (`rendering-content-visibility`)

```css
/* QuestionBankPanel.module.css — Zero-Hex + rem() + content-visibility */
.panel {
  content-visibility: auto;
  contain-intrinsic-size: 0 rem(240px);
}

.questionItem {
  content-visibility: auto;
  contain-intrinsic-size: 0 rem(96px);
  padding-block: var(--mantine-spacing-sm);
  border-bottom: 1px solid var(--mantine-color-default-border);
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--------- | :------------------- | :------------------------ |
| Nạp route hoặc widget nặng (editor, emoji picker) | Import tĩnh kéo toàn bộ mã vào entry chunk chính | Nạp lười qua `lazyWithRetry` + `<Suspense fallback={HOISTED_SKELETON}>` (`PERF-003`, `PERF-013`) |
| Render > 100 câu hỏi hoặc lịch sử chat dài | `.map()` trực tiếp hàng trăm hàng vào DOM cùng lúc | Dùng server `Pagination`, `@tanstack/react-virtual`, hoặc `content-visibility: auto` (`PERF-004`, `PERF-011`) |
| Đọc trạng thái đăng nhập từ Zustand | `const { user, logout } = useAuthStore()` không truyền selector | Dùng selector nguyên tử `useAuthStore((s) => s.user)` và khóa TanStack Query chi tiết (`PERF-009`) |
| Khai báo option bộ lọc và icon tĩnh | Khởi tạo lại mảng option và JSX `<Icon />` bên trong thân component | Hoist mảng hằng số và JSX tĩnh ra module scope (`PERF-012`) |
| Hiển thị ảnh đính kèm bài đăng | `<img src={url} />` không có kích thước gây nhảy bố cục (CLS > 0.1) | Dùng Mantine `<Image>` với `h`/`w` tường minh (hoặc `<AspectRatio>`) + `loading="lazy"` (`PERF-005`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate

### Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm toán | Công cụ | Lệnh thực thi |
| :----------------- | :------ | :------------ |
| Kiểm tra build output & kích thước từng chunk `manualChunks` | Vite 5 + Rollup Production Build | `npm run build` |
| Chặn barrel import nặng (`NO_BARREL_IMPORT_LIB` / `UTILS`) | SQB Convention Auditor (64 rules) | `npm run audit:strict` |
| Kiểm tra CSS Modules (`content-visibility`, `rem()`, Zero-Hex) | Stylelint + `scripts/check-ui-rules.mjs` | `npm run stylelint && npm run ui:lint -- <files>` |
| Kiểm thử đơn vị `lazyWithRetry` & `VirtualDataTable` | Vitest 2.1 | `npm test` |

### Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. CWV Safe:** Không gây tăng CLS; mọi ảnh có kích thước tường minh và `<Skeleton>` giữ đúng chiều cao (`PERF-001`, `PERF-005`).
- [ ] **2. Bundle Budget:** Giữ First Load JS ≤ 180KB (gzip); kiểm tra kích thước chunk mới trong output `npm run build` (`PERF-002`).
- [ ] **3. Resilient Code Splitting:** Route và widget nặng nạp qua `lazyWithRetry` kèm `<Suspense>` (`PERF-003`).
- [ ] **4. Large Lists Virtualized:** Danh sách/bảng > 100 phần tử dùng server pagination hoặc `@tanstack/react-virtual` (`PERF-004`).
- [ ] **5. Measured Memoization:** Không lạm dụng `useMemo`/`useCallback` cho biểu thức nguyên thủy đơn giản (`PERF-006`).
- [ ] **6. Font Strategy:** Không thêm liên kết font chặn render mới; giữ chiến lược `Be Vietnam Pro` (`display=swap` / `@fontsource`) (`PERF-007`).
- [ ] **7. Zero Layout Thrashing:** Không đọc/ghi thuộc tính layout DOM xen kẽ trong vòng lặp (`PERF-008`).
- [ ] **8. Scoped Rerenders:** Dùng Zustand selector nguyên tử, `queryKeys` chi tiết theo 17 domains, và `@mantine/form` `mode: 'uncontrolled'` (`PERF-009`).
- [ ] **9. Tree-Shaking & Hoisting:** Không dùng barrel import trái phép hay monolithic library; hoist JSX/option tĩnh và áp dụng `content-visibility: auto` khi phù hợp (`PERF-010`, `PERF-011`, `PERF-012`).
- [ ] **10. Deferred 3rd-Party Scripts:** Thư viện/script phụ nạp sau tương tác hoặc sau render ban đầu (`PERF-013`).
