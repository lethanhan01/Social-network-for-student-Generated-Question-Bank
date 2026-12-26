# Chuyên Đề 01: Kiến Trúc Ứng Dụng & Cấu Trúc Thư Mục (Architecture & Project Structure)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST React 19 + Vite 5 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md) | [AGENTS.md](../../AGENTS.md)  
> **Tài liệu liên quan:** [Coding Standards](./coding-standards.md) | [State Management](./state-management.md) | [Component Patterns](../02-ui-and-design-system/component-patterns.md) | [Design System & Styling](../02-ui-and-design-system/design-system-and-styling.md)  
> **Tính chất tài liệu:** Chuẩn mực kiến trúc mục tiêu (Normative Standard) cho toàn bộ tính năng mới và các màn hình chuyển đổi sang React 19 + Vite 5 + React Router v6 + Mantine v9 Zero-Hex; không sao chép mẫu từ mã nguồn legacy Tailwind/Radix chưa chuẩn hóa trong `src/`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Vite 5 — Features & Production Build](https://vite.dev/guide/features)
> - [React 19 — Official Documentation](https://react.dev/reference/react)
> - [React Router v6 — Route Configuration & Outlets](https://reactrouter.com/en/6.23.1)
> - [Mantine v9 — Usage with Vite](https://mantine.dev/guides/vite/)
> - [Vercel React Best Practices](../../.agents/skills/vercel-react-best-practices/SKILL.md)

---

## MỤC LỤC

1. [Triết Lý Kiến Trúc SPA & Luồng Phụ Thuộc Một Chiều](#1-triết-lý-kiến-trúc-spa-luồng-phụ-thuộc-một-chiều)
2. [Cấu Trúc Thư Mục Mục Tiêu `src/` Của `@sqb/frontend`](#2-cấu-trúc-thư-mục-mục-tiêu-src-của-sqbfrontend)
3. [Phân Tách Định Tuyến `react-router-dom` v6, 4 Nhóm Route & 3 Layouts](#3-phân-tách-định-tuyến-react-router-dom-v6-4-nhóm-route-3-layouts)
4. [Quy Tắc Hybrid Co-location, Rule of Three & Đóng Băng `src/components/ui/`](#4-quy-tắc-hybrid-co-location-rule-of-three-đóng-băng-srccomponentsui)
5. [Component Anatomy 4 Khối, Direct Imports, Assets & Naming Guard](#5-component-anatomy-4-khối-direct-imports-assets-naming-guard)
6. [Case Study Co-location & Bảng Đối Chiếu Anti-Pattern vs Best Practice](#6-case-study-co-location-bảng-đối-chiếu-anti-pattern-vs-best-practice)
7. [Ánh Xạ Tooling Kiểm Toán CI](#7-ánh-xạ-tooling-kiểm-toán-ci)
8. [Checklist Định Lượng PR Review Gate](#8-checklist-định-lượng-pr-review-gate)

---

## 1. Triết Lý Kiến Trúc SPA & Luồng Phụ Thuộc Một Chiều

Kiến trúc Frontend của **SQB HUST** (`@sqb/frontend`) ưu tiên ba thuộc tính cốt lõi: **tính dự đoán được (Predictability)**, **cô lập thay đổi theo miền nghiệp vụ học thuật & mạng xã hội (Feature Isolation)**, và **lộ trình chuyển đổi an toàn (Boy Scout Migration)** từ tầng giao diện legacy sang **Mantine v9 Zero-Hex**. Mọi tệp mới phải trả lời rõ ngay ba câu hỏi: _thuộc miền nghiệp vụ nào_, _nằm ở tầng phụ thuộc nào_, và _có tách biệt rõ UI khỏi hạ tầng HTTP/STOMP không_.

```mermaid
flowchart TD
    ENTRY["src/main.tsx & src/App.tsx<br/>MantineProvider + QueryClientProvider + I18nextProvider"] --> ROUTES["src/routes/ (react-router-dom v6)<br/>Route Guards & lazyWithRetry"]

    subgraph RGROUPS ["4 Nhóm Route Chuẩn"]
        R1["public.routes.tsx: Auth & Landing"]
        R2["student.routes.tsx: Practice, Questions, Proposals, Gamification"]
        R3["teacher.routes.tsx: Classes, Exams, Reviews, Dashboard"]
        R4["common.routes.tsx: Feed, Post, Chat, Profile, Friends, Search, Settings"]
    end

    ROUTES --> RGROUPS
    RGROUPS --> LAYOUTS["src/layouts/<br/>AuthLayout, DashboardLayout, SocialLayout"]
    LAYOUTS --> PAGES["src/pages/ (Thin Route Entry Shells)"]
    PAGES --> COMP["src/components/<domain>/ (Domain Co-location)<br/>academic, social, chat, gamification, portal, shared"]
    COMP --> STYLES["src/styles/*.module.css (Tier 1) & src/theme.ts (Zero-Hex)"]
    COMP --> HOOKS["src/hooks/ & src/hooks/queries/ (TanStack Query v5)"]
    COMP --> STORES["src/stores/authStore.ts (Zustand Session)"]
    HOOKS --> QKEYS["src/lib/query-keys.ts (17 Domains)"]
    HOOKS --> SVC["src/services/*.service.ts & websocket.service.ts"]
    SVC --> INFRA["src/lib/ & src/utils/ & src/types/ (Pure TS)"]
```

### Quy tắc phụ thuộc một chiều (Unidirectional Dependency Rule)

- `src/routes/` và `src/layouts/` điều phối điều hướng, phân quyền (`ProtectedRoute`), và khung `AppShell`; được import `pages/`, `components/shared/`, `stores/`, `config/`, `lib/lazyWithRetry.ts`.
- `src/pages/` đóng vai trò vỏ trang mỏng (Thin Page Shell): đọc route params / `useSearchParams`, nối query hooks và render các khối từ `src/components/<domain>/`. **Cấm** chứa hàng trăm dòng logic nghiệp vụ hay gọi Axios trực tiếp.
- `src/components/` được import `@mantine/*`, `@tabler/icons-react`, `react-router-dom`, `react-i18next`, `styles/`, `hooks/`, `stores/`, `types/`, `lib/`, `utils/`, và tệp trong cùng miền `components/<domain>/`. **Cấm** import ngược từ `pages/` hoặc `routes/`; **cấm** import CSS Module chéo giữa hai miền độc lập.
- `src/hooks/queries/` chỉ phụ thuộc `@tanstack/react-query`, `lib/query-keys.ts`, `services/`, `types/`, `lib/api-error.ts`. **Cấm** import UI component hay CSS Module.
- `src/services/` chỉ phụ thuộc Axios instance (`services/api.ts`), `@stomp/stompjs`, `zod`, `types/`, `lib/`. **Tuyệt đối không** import `react`, `react-router-dom`, `components/`, hay `@mantine/core`.
- `src/types/`, `src/utils/`, và `src/lib/` (trừ UI toast helper) giữ nguyên tính thuần khiết (Pure TypeScript), không phụ thuộc vòng tròn vào `components/` hay `pages/`.
- **Kiến trúc CSS Modules 2 tầng (`src/styles/*.module.css` -> Domain `*.module.css`):** Ưu tiên Mantine Style Props -> Tái sử dụng **Tier 1 Shared CSS Modules** (`layout.module.css`, `surfaces.module.css`, `interactions.module.css`, `typography.module.css`) -> Chỉ tạo **Tier 2 Domain CSS Modules** (`src/components/<domain>/<domain>.module.css`) cho layout/animation đặc thù của miền đó.

---

## 2. Cấu Trúc Thư Mục Mục Tiêu `src/` Của `@sqb/frontend`

SQB HUST là ứng dụng **Single-Page Application (SPA)** xây dựng trên `vite` `5.2.10`, `react` `19.0.0`, `react-router-dom` `6.23.1`, `typescript` `5.4.5`, `@tanstack/react-query` `^5.35.1`, `zustand` `^4.5.2`, `axios` `^1.6.8`, `@stomp/stompjs` `^7.5.0`, `zod` `^4.6.7`, `react-i18next` (`vi`, `ja`) và mục tiêu UI **Mantine v9 Zero-Hex**.

```text
Social-network-for-student-Generated-Question-Bank/
├── index.html                        # SPA entry HTML (font Be Vietnam Pro, root mount)
├── vite.config.ts                    # Vite 5 config, dev proxy /api + ws, manualChunks
├── postcss.config.mjs                # postcss-preset-mantine + postcss-simple-vars ($mantine-breakpoint-*)
├── tsconfig.json                     # TypeScript 5 strict, path alias @/* & @test-utils
├── src/
│   ├── main.tsx                      # React 19 createRoot + globals.css + Mantine/Query/i18n bootstrap
│   ├── App.tsx                       # Root Providers (MantineProvider, Notifications, Modals, Router)
│   ├── theme.ts                      # SSOT Mantine v9 Theme (Zero-Hex, brand=blue, 5 semantic roles)
│   ├── routes/                       # Định tuyến react-router-dom v6 theo vai trò
│   │   ├── index.tsx                 # Route tree tổng hợp
│   │   ├── public.routes.tsx         # Đăng nhập, đăng ký, khôi phục mật khẩu
│   │   ├── student.routes.tsx        # Dashboard, luyện tập, ngân hàng câu hỏi, đề xuất, gamification
│   │   ├── teacher.routes.tsx        # Lớp học phần, đề thi, duyệt câu hỏi, dashboard giảng viên
│   │   ├── common.routes.tsx         # Bảng tin, bài viết, chat, bạn bè, tìm kiếm, thông báo, cài đặt
│   │   ├── RootRedirect.tsx          # Điều hướng mặc định theo vai trò đăng nhập
│   │   └── LegacyRedirect.tsx        # Tương thích đường dẫn cũ
│   ├── layouts/                      # 3 khung bố cục chính dựng trên Mantine AppShell
│   │   ├── AuthLayout.tsx            # Khung màn hình xác thực
│   │   ├── DashboardLayout.tsx       # Khung học thuật sinh viên / giảng viên
│   │   └── SocialLayout.tsx          # Khung mạng xã hội 3 cột & nhắn tin
│   ├── pages/                        # Thin Route Pages tách theo 4 nhóm: auth/, student/, teacher/, common/
│   ├── components/                   # Domain Co-location UI Components
│   │   ├── academic/                 # Luyện tập, ngân hàng câu hỏi, phản hồi học thuật
│   │   ├── social/                   # Bảng tin, bài đăng, bình luận, media grid, báo cáo
│   │   ├── chat/                     # Hội thoại, danh sách tin nhắn, soạn thảo STOMP realtime
│   │   ├── gamification/             # Điểm danh, bảng xếp hạng, cửa hàng vật phẩm, dự đoán
│   │   ├── portal/                   # Quản lý nhóm, thành viên, cài đặt portal
│   │   ├── shared/                   # Thành phần dùng chung xuyên miền (error-boundary, protected-route, topbar, navigation)
│   │   └── ui/                       # ĐÓNG BĂNG (Legacy wrappers chờ chuyển đổi sang @mantine/core)
│   ├── hooks/                        # Shared hooks (useDebounce, useLanguageSwitch, useNetworkStatus, ...)
│   │   └── queries/                  # TanStack Query v5 domain hooks (useAcademicQuery, usePostsQuery, ...)
│   ├── services/                     # Domain Axios HTTP services & websocket.service.ts (STOMP)
│   ├── stores/                       # Zustand stores: authStore.ts (active) & themeStore.ts (legacy -> useMantineColorScheme)
│   ├── lib/                          # Hạ tầng Pure TS: query-keys.ts (17 domains), api-error.ts, rfc7807-parser.ts, i18n.ts, lazyWithRetry.ts, logger.ts, trace-context.ts
│   ├── styles/                       # globals.css (@layer mantine, components) + Tier 1 *.module.css + legacy tokens
│   ├── utils/                        # Pure helpers: date.ts (UTC+7), backoff-retry.ts, pii-masker.ts, formatters.ts, score-utils.ts, status.ts
│   ├── locales/                      # i18n JSON: vi/ & ja/ (7 namespaces: common, auth, academic, chat, gamification, portal, validation)
│   ├── types/                        # Pure TypeScript Domain & API DTO Contracts
│   └── test/                         # setup.ts, test-utils/ (@test-utils), docs-integrity.test.ts, mantine-setup.test.tsx
├── e2e/                              # Playwright end-to-end specs
├── scripts/                          # check-ui-rules.mjs, audit-conventions.mjs, verify-docs-integrity.mjs
└── docs/                             # Master Hub, Quick Reference, 4 Domain folders & docs/mantine/
```

---

## 3. Phân Tách Định Tuyến `react-router-dom` v6, 4 Nhóm Route & 3 Layouts

SQB HUST tổ chức định tuyến phía client bằng **`react-router-dom` v6** theo 4 tệp route chuyên biệt, kết hợp `lazyWithRetry()` cho code-splitting theo tuyến và `ProtectedRoute` để bảo vệ quyền truy cập theo vai trò (`STUDENT`, `LECTURER`, `ADMIN`).

### Bảng phân định trách nhiệm giữa 4 nhóm Route & 3 Layouts

| Tệp định tuyến / Khung | Phạm vi nghiệp vụ SQB HUST | Quy định kiến trúc bắt buộc |
| :--- | :--- | :--- |
| `routes/public.routes.tsx` + `AuthLayout.tsx` | Đăng nhập, đăng ký, quên mật khẩu | Chuyển hướng tự động người dùng đã đăng nhập về không gian tương ứng qua `RootRedirect`. |
| `routes/student.routes.tsx` + `DashboardLayout.tsx` | Dashboard, môn học, ngân hàng câu hỏi, đề xuất câu hỏi, luyện tập, gamification | Bọc trong `ProtectedRoute` kiểm tra quyền sinh viên; lazy-load từng màn hình nặng qua `lazyWithRetry`. |
| `routes/teacher.routes.tsx` + `DashboardLayout.tsx` | Dashboard giảng viên, lớp học phần, quản lý đề thi, duyệt câu hỏi sinh viên đóng góp | Bọc trong `ProtectedRoute` kiểm tra quyền `LECTURER`/`ADMIN`; không trộn logic chấm duyệt vào layout chung. |
| `routes/common.routes.tsx` + `SocialLayout.tsx` | Bảng tin cộng đồng, chi tiết bài viết, chat realtime, bạn bè, tìm kiếm, thông báo, cài đặt | Cho phép cả sinh viên và giảng viên truy cập sau xác thực; giữ URL params nhất quán khi lọc bài viết/tìm kiếm. |

### Ví dụ chuẩn điều hướng nội bộ với `react-router-dom` & Mantine v9 Polymorphic `component={Link}`

```tsx
// Incorrect: Dùng thẻ <a> thuần làm tải lại toàn bộ SPA hoặc gắn onClick lên Paper
import { Paper, Text } from '@mantine/core'

function BadQuestionLink({ id, title }: { id: number; title: string }) {
  return (
    <Paper onClick={() => window.location.assign(`/student/questions/${id}`)}>
      <a href={`/student/questions/${id}`}>
        <Text>{title}</Text>
      </a>
    </Paper>
  )
}

// Correct: Dùng Anchor / NavLink / Button của Mantine v9 với polymorphic component={Link} từ react-router-dom
import { Anchor, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router-dom'

export interface QuestionLinkCardProps {
  questionId: number
  title: string
  subjectCode: string
  ctaLabel: string
}

export function QuestionLinkCard({
  questionId,
  title,
  subjectCode,
  ctaLabel,
}: QuestionLinkCardProps) {
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            {subjectCode}
          </Text>
          <Anchor
            component={Link}
            to={`/student/questions/${questionId}`}
            size="sm"
            fw={500}
          >
            {ctaLabel}
          </Anchor>
        </Group>
        <Title order={3} size="h5">
          {title}
        </Title>
      </Stack>
    </Paper>
  )
}
```

---

## 4. Quy Tắc Hybrid Co-location, Rule of Three & Đóng Băng `src/components/ui/`

### 4.1. Hybrid Co-location & Nguyên tắc Rule of Three

1. **Thin `src/pages/`:** Thư mục `src/pages/<role>/<feature>/` chỉ chứa tệp Page Entry điều phối route params, tiêu đề trang, và ghép các module từ `src/components/<domain>/`. Không tạo cây thư mục widget sâu nhiều tầng bên trong `src/pages/`.
2. **Domain Co-location trong `src/components/<domain>/`:** Toàn bộ UI component, modal, schema Zod đặc thù, `<domain>.module.css` (Tier 2), và `*.test.tsx` thuộc một miền (`academic`, `social`, `chat`, `gamification`, `portal`) đặt đồng vị cùng miền.
   - Tối đa **1 cấp thư mục con** (`kebab-case`) khi miền có trên ~15 tệp hoặc nhiều cụm chức năng độc lập.
   - Import trong cùng thư mục dùng đường dẫn tương đối `./ComponentName`; import khác thư mục dùng alias `@/...` thay vì `../../../` leo nhiều cấp.
3. **Thăng cấp theo Rule of Three:**
   - **Lần 1:** Viết cục bộ trong `src/components/<domain>/` của đúng miền nghiệp vụ.
   - **Lần 2:** Đánh giá xem hai miền có chia sẻ cùng hợp đồng dữ liệu và tương tác hay chỉ giống nhau tạm thời về hình thức.
   - **Lần 3:** Bắt buộc trích xuất lên `src/components/shared/` (dùng xuyên miền trên toàn ứng dụng, ví dụ Error Boundary, Empty State, Topbar, Protected Route).
4. **Đóng băng `src/components/ui/` (Mantine-First & Boy Scout Migration):**
   - Mọi UI primitive (`Button`, `TextInput`, `Select`, `Modal`, `Table`, `Paper`, `Tabs`, `Badge`, `ActionIcon`) phải import **trực tiếp** từ `@mantine/core`, `@mantine/hooks`, `@mantine/form`.
   - **Tuyệt đối cấm** thêm thin wrapper mới vào `src/components/ui/`. Thư mục này chỉ tồn tại cho mã legacy chưa migrate và được thu gọn dần theo nguyên tắc **Boy Scout**: khi chạm vào màn hình legacy có chỉnh sửa chức năng, thay thế dần các wrapper cũ bằng Mantine v9 trực tiếp.

### 4.2. Phân tách trách nhiệm `layouts/`, `components/shared/`, và `components/<domain>/`

- **`src/layouts/`:** Chỉ đảm nhiệm cấu trúc khung `AppShell`, vùng điều hướng, khe `<Outlet />`, và trạng thái responsive khung trang — không chứa mutation nộp bài hay chỉnh sửa hồ sơ.
- **`src/components/shared/`:** Chứa các khối hạ tầng giao diện tái sử dụng xuyên nhiều miền (Error Boundary, Navigation, ProtectedRoute, Notification Bell, BrandLogo).
- **`src/components/<domain>/`:** Đóng gói toàn bộ logic hiển thị và tương tác đặc thù từng miền (`academic`, `social`, `chat`, `gamification`, `portal`).

---

## 5. Component Anatomy 4 Khối, Direct Imports, Assets & Naming Guard

### 5.1. Component Anatomy chuẩn 4 khối

Mọi tệp `.tsx` (giới hạn <= 250 dòng theo [`STD-SIZE-001`](./coding-standards.md#std-size-001)) sắp xếp theo 4 khối cố định:

1. **Imports có thứ tự:** React & `react-router-dom` -> `@mantine/*` & `@tabler/icons-react` -> thư viện bên thứ 3 (`@tanstack/react-query`, `react-i18next`, `zod`) -> module nội bộ (`@/...` hoặc `./...`) -> CSS Module (`import classes from './Feature.module.css'`).
2. **Types & Hằng số ngoài render:** `interface Props`, Zod schema, hằng số, và biểu thức tĩnh hoisted ra module scope (`rendering-hoist-jsx`).
3. **Component Body:** Hooks (`useTranslation`, `useSearchParams`, `useQuery`, `useForm`) -> Derived values (tính trực tiếp) -> Event handlers (`handle*`) -> Early returns (`isPending`/`isError`) -> Mantine v9 JSX.
4. **Pure helpers nội bộ:** Chỉ giữ helper thuần <= 30 dòng; lớn hơn tách sang tệp riêng cùng miền.

### 5.2. Direct Imports (`NO_BARREL_IMPORT_LIB` / `NO_BARREL_IMPORT_UTILS`) & Vite `manualChunks`

Theo quy tắc `bundle-barrel-imports` trong `vercel-react-best-practices` và hai luật kiểm toán kiến trúc `NO_BARREL_IMPORT_LIB`, `NO_BARREL_IMPORT_UTILS` trong `npm run audit:arch`:

- **Cấm tạo và cấm import từ barrel `index.ts`** của `src/lib/`, `src/utils/`, `src/services/`, `src/hooks/`, và các miền mới trong `src/components/` — luôn import trực tiếp từ tệp đích để tối ưu tree-shaking và giữ HMR Vite dưới 100ms.
- Tách vendor chunk có chủ đích qua `build.rollupOptions.output.manualChunks` trong `vite.config.ts` (`vendor-react`, `vendor-query`, `vendor-stomp`, `vendor-zod`, `vendor-i18n`, `vendor-mantine`).
- **Chống Circular Dependencies:** Khi hai module dùng chung một contract kiểu dữ liệu, tách interface đó sang tệp `src/types/<domain>.types.ts` trung lập.

```ts
// Incorrect: Import qua barrel file kéo toàn bộ thư mục vào đồ thị module (vi phạm NO_BARREL_IMPORT_UTILS)
import { formatVietnamDate, maskEmail } from '@/utils'

// Correct: Direct import từ tệp nguồn cụ thể & cấu hình Vite manualChunks cho vendor nặng
// Cấu hình mẫu trong vite.config.ts (build.rollupOptions.output.manualChunks)
export function resolveVendorChunk(moduleId: string): string | undefined {
  if (!moduleId.includes('node_modules')) return undefined
  if (moduleId.includes('@mantine/') || moduleId.includes('@tabler/icons-react')) {
    return 'vendor-mantine'
  }
  if (moduleId.includes('@tanstack/react-query')) {
    return 'vendor-query'
  }
  if (moduleId.includes('@stomp/stompjs')) {
    return 'vendor-stomp'
  }
  return undefined
}
```

### 5.3. Static Assets Pipeline, Icons & Cross-Platform Case-Sensitive Naming

- **Hình ảnh & Media:** Dùng `<Image>` hoặc `<Avatar>` của `@mantine/core` với kích thước tường minh (`w`, `h`, hoặc `aspect-ratio` trong `*.module.css`) để tránh CLS; tài nguyên tĩnh đặt tại `src/assets/` hoặc `public/`.
- **Web Fonts:** Nạp `Be Vietnam Pro` qua `@fontsource` hoặc `index.html` và cấu hình tập trung tại `src/theme.ts`.
- **Icons (`@tabler/icons-react`):** Toàn bộ màn hình mới và đã migrate sang Mantine v9 dùng `@tabler/icons-react` với `stroke={1.5}`; không thêm inline `<svg>` hay thư viện icon mới (từng bước thay thế legacy `lucide-react`).
- **Cross-Platform Case-Sensitive Naming:** Môi trường dev Windows không phân biệt hoa/thường nhưng CI Linux và Vercel phân biệt tuyệt đối. Quy ước bắt buộc:
  - React Component, CSS Module, Test: `PascalCase` (`QuestionCard.tsx`, `QuestionCard.module.css`, `QuestionCard.test.tsx`) hoặc tên miền `kebab-case` cho Domain CSS Module (`academic.module.css`).
  - Custom Hook: `camelCase` có tiền tố `use` (`useAcademicQuery.ts`, `useDebounce.ts`).
  - Service, Lib, Utility, Types, Route config: `kebab-case` (`question.service.ts`, `query-keys.ts`, `rfc7807-parser.ts`, `student.routes.tsx`).

---

## 6. Case Study Co-location & Bảng Đối Chiếu Anti-Pattern vs Best Practice

### Case Study: Cấu trúc Thin `pages/` & Domain Co-location cho Ngân Hàng Câu Hỏi & Thảo Luận Học Thuật

```text
src/routes/
├── student.routes.tsx                    # Khai báo tuyến /student/practice, /student/questions (lazyWithRetry)
└── common.routes.tsx                     # Khai báo tuyến /feed, /post/:postId, /chat

src/pages/student/practice/
└── PracticeSessionPage.tsx               # Thin Page Shell: đọc params, nối useExamQuery, ghép components/academic/

src/components/academic/
├── academic.module.css                   # Tier 2 Domain CSS Module (rem(), --mantine-color-*)
├── AcademicLayout.tsx                    # Khung bố cục nội bộ miền học thuật
├── AcademicFeedback.tsx                  # Trạng thái loading / error / empty cho học thuật
├── QuestionRunner.tsx                    # Điều phối phiên làm bài luyện tập
└── QuestionRunner.test.tsx               # Unit test đồng vị dùng @test-utils

src/components/social/
├── social.module.css                     # Tier 2 Domain CSS Module cho bảng tin câu hỏi
├── PostCard.tsx                          # Thẻ bài đăng chia sẻ câu hỏi / tài liệu
├── PostCard.test.tsx                     # Unit test đồng vị
├── PostCommentSection.tsx                # Khu vực thảo luận & giải thích đáp án
└── ReportPostModal.tsx                   # Modal báo cáo nội dung vi phạm
```

### Bảng đối chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--- | :--- | :--- |
| Tạo nút, input, modal mới | Thêm wrapper `src/components/ui/PrimaryButton.tsx` | Import trực tiếp `<Button color="brand">` từ `@mantine/core` |
| Điều hướng giữa các trang SPA | Dùng `<a href="/student/questions">` hoặc `window.location.href` | Dùng `<Anchor component={Link} to="...">` hoặc `useNavigate()` từ `react-router-dom` |
| Tổ chức import nội bộ | Import gom qua `@/utils` hoặc `@/lib` barrel (`index.ts`) | Direct import từng tệp nguồn (`NO_BARREL_IMPORT_LIB`, `NO_BARREL_IMPORT_UTILS`) |
| Chia sẻ style giữa nhiều miền | Import `social.module.css` vào `components/academic/` | Đưa pattern lặp >= 2 nơi lên Tier 1 `src/styles/*.module.css` |
| Component chỉ dùng trong 1 miền | Đẩy ngay vào `src/components/shared/` hoặc viết thẳng trong `pages/` | Đặt trong `src/components/<domain>/`; chỉ thăng cấp lên `shared/` khi đạt Rule of Three |
| Đặt tên tệp trên Windows | Import `./postCard` khi tệp thực tế là `PostCard.tsx` | Khớp chính xác 100% chữ hoa/thường để không lỗi build trên Linux CI / Vercel |

---

## 7. Ánh Xạ Tooling Kiểm Toán CI

| Khía cạnh kiến trúc | Công cụ kiểm tra (`@sqb/frontend`) | Lệnh thực thi |
| :--- | :--- | :--- |
| An toàn kiểu, path alias (`@/*`, `@test-utils`), ranh giới import | TypeScript 5 (`tsconfig.json`) | `npm run type-check` |
| Quy tắc React Hooks, React Refresh & TypeScript ESLint | ESLint 8 (`src --ext .ts,.tsx`) | `npm run lint` |
| Kiểm tra Mantine-First, Zero-Hex, cấm raw HTML trên tệp Mantine | `scripts/check-ui-rules.mjs` | `npm run ui:lint -- <files>` |
| Kiểm tra CSS Modules tuân thủ token & cấu trúc chuẩn | Stylelint (`.stylelintrc.json`) | `npm run stylelint` |
| Kiểm toán kiến trúc (`NO_BARREL_IMPORT_*`, 64 quy tắc + baseline) | `scripts/audit-conventions.mjs` | `npm run audit:arch && npm run audit:strict` |
| Đóng gói Vite 5, `manualChunks` & kiểm tra toàn vẹn tài liệu | Vite 5 Build + `verify-docs-integrity.mjs` | `npm run build && npm run verify:docs` |

---

## 8. Checklist Định Lượng PR Review Gate

- [ ] **1. Đúng Route Group & Thin `pages/`:** Màn hình mới khai báo đúng trong `public/student/teacher/common.routes.tsx` kèm `ProtectedRoute` và `lazyWithRetry`; trang trong `src/pages/` giữ mỏng, không chứa logic gọi Axios trực tiếp.
- [ ] **2. Hybrid Co-location & Rule of Three:** UI component, CSS Module và test đồng vị trong `src/components/<domain>/`; chỉ trích xuất lên `src/components/shared/` khi đạt Rule of Three.
- [ ] **3. Đóng băng `src/components/ui/`:** Không thêm bất kỳ wrapper mới nào vào `src/components/ui/`; import trực tiếp từ `@mantine/core`, `@mantine/hooks`, `@mantine/form`.
- [ ] **4. Chiều phụ thuộc một chiều:** `services/` không import React/UI; `hooks/queries/` không import UI; `components/` không import ngược từ `pages/` hay `routes/` và không import chéo CSS Module giữa các miền.
- [ ] **5. Direct Imports & Zero Circular Dep:** Không tạo barrel `index.ts` mới trong `lib/`, `utils/`, `services/`, `components/`; vượt qua `NO_BARREL_IMPORT_LIB` và `NO_BARREL_IMPORT_UTILS`.
- [ ] **6. 2-Tier CSS Modules & Naming:** Tái sử dụng Tier 1 `src/styles/*.module.css` trước khi tạo Tier 2 `<domain>.module.css`; 100% đường dẫn import khớp chính xác chữ hoa/thường cho Linux CI.
- [ ] **7. Điều hướng SPA chuẩn `react-router-dom`:** Mọi liên kết nội bộ dùng `Link` (hoặc Mantine `component={Link}`), không dùng thẻ `<a>` gây full reload.
- [ ] **8. Static & Build Gate:** Đạt Exit Code `0` cho `npm run type-check`, `npm run lint`, `npm run ui:lint -- <touched>`, `npm run audit:strict`, `npm test`, và `npm run build`.
