# Master Hub: Hệ Thống Quy Chuẩn Kiến Trúc Frontend SQB HUST (`docs/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend` — Mạng Xã Hội Học Tập & Ngân Hàng Đề Thi)  
> **Phiên bản:** 9.0 (SQB HUST React 19 + Vite 5 SPA + Mantine v9 Standard)  
> **Cổng tra cứu nhanh:** [Quick Reference Sheet & Ma trận 131 Rule IDs](./QUICK_REFERENCE.md) | [Cẩm nang thực chiến Mantine v9](./mantine/README.md) | [Bộ luật AI Agents (`AGENTS.md`)](../AGENTS.md) | [Executive Portal (`FRONTEND_CONVENTIONS.md`)](../FRONTEND_CONVENTIONS.md)  
> **Trạng thái:** Nguồn chân lý duy nhất (Single Source of Truth — SSOT) định nghĩa chuẩn mực kiến trúc, quy chuẩn viết mã, kiểm thử, bảo mật và vận hành cho toàn bộ Frontend của SQB HUST.

---

## MỤC LỤC

1. [Giới Thiệu, Chính Sách Clean Normative Docs & Kiến Trúc 4 Miền](#1-giới-thiệu-chính-sách-clean-normative-docs-kiến-trúc-4-miền)
2. [Bối Cảnh Kỹ Thuật Chuẩn Hóa Của SQB HUST Frontend](#2-bối-cảnh-kỹ-thuật-chuẩn-hóa-của-sqb-hust-frontend)
3. [Sitemap Toàn Bộ 16 Chuyên Đề Theo 4 Miền Chức Năng](#3-sitemap-toàn-bộ-16-chuyên-đề-theo-4-miền-chức-năng)
4. [Khung Cấu Trúc 6 Phần Thống Nhất (Unified 6-Part Anatomy)](#4-khung-cấu-trúc-6-phần-thống-nhất-unified-6-part-anatomy)
5. [4 Lộ Trình Đọc Tài Liệu Theo Vai Trò](#5-4-lộ-trình-đọc-tài-liệu-theo-vai-trò)
6. [Ma Trận Trách Nhiệm (RACI) & Quy Trình RFC Governance](#6-ma-trận-trách-nhiệm-raci-quy-trình-rfc-governance)
7. [Các Câu Hỏi Thường Gặp (FAQ) Cho Kỹ Sư & AI Agents](#7-các-câu-hỏi-thường-gặp-faq-cho-kỹ-sư-ai-agents)

---

## 1. Giới Thiệu, Chính Sách Clean Normative Docs & Kiến Trúc 4 Miền

Hệ thống quy chuẩn Frontend của **SQB HUST** được tổ chức theo mô hình **Master Hub & 4 Miền Chức Năng** (16 chuyên đề + `QUICK_REFERENCE.md`, tổng **131 Core Rule IDs + 18 Vercel Sub-Rules**), đảm bảo nguyên tắc **1 File = 1 Tiền tố SSOT — 0 chồng lấn**:

- **`docs/` (4 miền tiêu chuẩn kiến trúc doanh nghiệp):** Giải thích _tại sao_ (triết lý, sơ đồ Mermaid), đặc tả từng Rule ID, Case Studies tự chứa, đối chiếu `Anti-Pattern` vs `Best Practice`, ánh xạ CI Gate và PR Review Checklist.
- **`docs/mantine/` (Cẩm nang tra cứu nhanh — Tactical Lookup):** Bản đồ URL `mantine.dev/guides/vite/` & `ui.mantine.dev`, bảng thay thế 1-1 Raw HTML sang Mantine v9, setup Vite/Forms/Hooks, TanStack Query v5 + STOMP WebSocket và Catalog Templates.

### Chính sách Clean Normative Docs (Tách biệt khỏi mã nguồn legacy)

Vì một số màn hình cũ trong `src/` đang trong quá trình chuyển đổi theo quy tắc Boy Scout (từ Tailwind v4 + Radix UI + `--rogym-*` sang Mantine v9 Zero-Hex), toàn bộ 24 tài liệu chuẩn trong `docs/` tuân thủ 3 nguyên tắc kiểm toán tự động bởi `scripts/verify-docs-integrity.mjs`:

1. **Không trích xuất code từ mã nguồn nghiệp vụ cũ trong `src/`:** 100% đoạn mã tích cực phải tự chứa, adapt từ [`https://mantine.dev/`](https://mantine.dev/), [`https://ui.mantine.dev/`](https://ui.mantine.dev/), [`https://tanstack.com/query/v5`](https://tanstack.com/query/v5) và bộ kỹ năng [`.agents/skills/`](../.agents/skills/vercel-react-best-practices/SKILL.md). Chỉ cho phép import hai alias nội bộ đã chuẩn hóa (`@/theme` và `@test-utils`).
2. **Mantine v9 Zero-Hex Precedence:** Mọi ví dụ dương tính đều được kiểm chứng tự động qua `analyzeSource()` (`scripts/check-ui-rules.mjs`) để đạt 0 raw HTML, 0 HEX/RGB/HSL, 0 Tailwind/CVA/`cn()` và 0 hardcode `px`. Ngoại lệ có thời hạn giữ nguyên định danh kỹ thuật đang chạy trong `scripts/audit/`: `rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD`.
3. **Zero Raw-Icon Typography:** Tài liệu sử dụng nhãn kỹ thuật chuẩn (`ERROR`, `WARN`, `PASS`, `ROADMAP`, `// Incorrect:`, `// Correct:`) thay cho raw Unicode emojis.

```mermaid
mindmap
  root(("SQB HUST<br/>Frontend v9.0"))
    01-foundations
      Architecture & Vite SPA
      Coding Standards STD
      State Query, Zustand & STOMP
    02-ui-and-design-system
      Component Patterns
      Forms Mantine & Zod
      Design System & Zero-Hex SEM
      Accessibility A11Y
      Motion & ViewTransition MOTION
      Responsive & Touch MOB
    03-quality-and-security
      Testing 4-Layer QA
      API Contracts & Resilience API
      Security & Auth SEC
    04-performance-and-ops
      Performance & CWV PERF
      Observability & Logs OBS
      i18n react-i18next I18N
      Release, Docker & Vercel OPS
```

```mermaid
flowchart TD
    HUB["Master Hub<br/>docs/README.md"] --> QR["Quick Reference<br/>docs/QUICK_REFERENCE.md (131 Core + 18 Sub)"]
    HUB --> MAN["Tactical Lookup<br/>docs/mantine/README.md"]
    HUB --> D1["01-foundations/ (3 file)<br/>Architecture, Coding (STD-*), State"]
    HUB --> D2["02-ui-and-design-system/ (6 file)<br/>Patterns, Forms, Design System (SEM-*),<br/>A11Y-*, MOTION-*, MOB-*"]
    HUB --> D3["03-quality-and-security/ (3 file)<br/>Testing, API (API-*), Security (SEC-*)"]
    HUB --> D4["04-performance-and-ops/ (4 file)<br/>Perf (PERF-*), Obs (OBS-*),<br/>i18n (I18N-*), DevOps (OPS-*)"]
```

---

## 2. Bối Cảnh Kỹ Thuật Chuẩn Hóa Của SQB HUST Frontend

| Thành phần | Stack chuẩn hóa (`package.json`) | Trạng thái & Ghi chú |
| :--- | :--- | :--- |
| **SPA Framework & Build** | Vite `5.2.10`, React `19.0.0`, TypeScript `5.4.5`, React Router DOM `6.23.1` (`npm`) | `[Active]` — 4 route modules: `public`, `student`, `teacher`, `common`; 3 layouts: `Auth`, `Dashboard`, `Social` |
| **UI Library & Icons** | Mantine UI v9 (`@mantine/core`, `hooks`, `form`, `notifications`, `modals`, `dates`, `dropzone` `^9.9.2`) + `@tabler/icons-react` `^3.62.0` + `dayjs` `^1.11.23` | `[Active]` — **Mantine-First & Zero-Hex Semantic-Only** (`src/theme.ts`, `brand: blue`, 5 vai trò); `@mantine/charts` & Storybook `[Target]` |
| **Styling & CSS Gate** | PostCSS `^8.5.35` (`postcss-preset-mantine` `^1.18.0`, `postcss-simple-vars` `^7.0.1`), 2-Tier CSS Modules (`*.module.css`), Stylelint `^17.16.0` | `[Active]` — `@layer mantine, components;` đồng tồn tại an toàn với vùng legacy Tailwind v4 / `--rogym-*` |
| **Data, Realtime & State** | `@tanstack/react-query` `5.35.1` (`src/lib/query-keys.ts` 17 domains), `@tanstack/react-virtual`, `zustand` `4.5.2` (`authStore`), `@stomp/stompjs` `7.5.0`, `axios` `1.6.8`, `zod` `4.6.7` | `[Active]` — Chuyển theme từ `themeStore` sang `useMantineColorScheme` khi migrate |
| **i18n & Security** | `i18next` + `react-i18next` (`vi`, `ja`, 7 namespaces), `dompurify` `3.4.17`, `src/utils/pii-masker.ts`, `src/lib/trace-context.ts` | `[Active]` — Zero hardcoded UI strings, UTC+7 `Asia/Ho_Chi_Minh` |
| **Testing & QA** | Vitest `2.1.9`, `@test-utils`, `jest-axe`, Playwright `1.64.1`, `ui:lint` (8 luật Mantine), `audit:strict` (64 luật kiến trúc/legacy), `verify:docs` (14 cổng) | `[Active]` — Hai linter khoanh vùng sạch qua `isMantineManagedFile` |
| **Deployment** | `vercel.json` + Multi-stage `Dockerfile` (`nginxinc/nginx-unprivileged:1.27-alpine-slim`, `nginx.conf`, `/healthz`) | `[Active]` — Immutable `/assets/*`, zero-cache `/index.html` |

---

## 3. Sitemap Toàn Bộ 16 Chuyên Đề Theo 4 Miền Chức Năng

### Miền 1 — `01-foundations/` (Nền tảng Kiến trúc, Coding & State)

| STT | Chuyên đề | Tiền tố SSOT | Nội dung trọng tâm |
| :---: | :--- | :---: | :--- |
| **01** | [Architecture & Structure](./01-foundations/architecture-and-structure.md) | _(Guidebook)_ | Bản đồ `src/`, 4 route modules, 3 layouts, Hybrid Co-location & Rule of Three, đóng băng `src/components/ui/` legacy, chống barrel imports |
| **02** | [Coding Standards](./01-foundations/coding-standards.md) | **`STD-*`** (16 + 18 Sub) | TypeScript Strict, `AbortSignal`, UTC+7 `Asia/Ho_Chi_Minh`, `ApiClientError` + RFC 7807/9457, React 19 `ref`, `rogym-convention-exempt`, 18 Vercel Sub-Rules |
| **03** | [State Management](./01-foundations/state-management.md) | _(Guidebook)_ | 4 lớp State (TanStack Query v5 17 domains, Zustand `authStore` + `useMantineColorScheme`, `useSearchParams`, `@mantine/hooks`), STOMP WebSocket realtime, Derived State |

### Miền 2 — `02-ui-and-design-system/` (UI, Forms, Zero-Hex Design System, A11y, Motion & Responsive)

| STT | Chuyên đề | Tiền tố SSOT | Nội dung trọng tâm |
| :---: | :--- | :---: | :--- |
| **04** | [Component Patterns](./02-ui-and-design-system/component-patterns.md) | _(Guidebook)_ | Compound Components (`architecture-avoid-boolean-props`), Container/Presentational, Error Boundaries 3 cấp, Polymorphic (`component={Link}`), Styles API, `useUncontrolled` |
| **05** | [Forms & Validation](./02-ui-and-design-system/forms-and-validation.md) | _(Guidebook)_ | `@mantine/form` `uncontrolled` + Zod v4 `schemaResolver({ sync: true })`, Boy Scout Migration từ `<Form>`/`<FormField>` cũ, `<Stepper>` + `createFormContext`, `<Dropzone>` |
| **06** | [Design System & Styling](./02-ui-and-design-system/design-system-and-styling.md) | **`SEM-*`** (19) | SSOT 19 `SEM-*`, Zero-Hex Semantic-Only (`brand: blue` tại `src/theme.ts`), Styling 3 bậc, 2-Tier CSS Modules, `@layer mantine, components;`, Storybook `[Target]` |
| **07** | [Accessibility (WCAG 2.2 AA)](./02-ui-and-design-system/accessibility.md) | **`A11Y-*`** (12) | SSOT 12 `A11Y-*`, Landmarks, Heading Order, Focus Trap, APG Keyboard Matrix, `VisuallyHidden` live announcer, `jest-axe` |
| **08** | [View Transitions & Motion](./02-ui-and-design-system/view-transitions-and-motion.md) | **`MOTION-*`** (8) | SSOT 8 `MOTION-*`, Dual-Track Vite 5 + React Router (`document.startViewTransition` / `view-transitions.css` + Mantine `Transition`/`Collapse`), GPU-only, `useReducedMotion` |
| **09** | [Responsive & Touch UX](./02-ui-and-design-system/responsive-and-touch-ux.md) | **`MOB-*`** (10) | SSOT 10 `MOB-*` thuần Web Mantine v9: 5 breakpoints `$mantine-breakpoint-*`, `hiddenFrom`/`visibleFrom`, `rem(44px)`, `AppShell` + `Drawer`, `<Table.ScrollContainer>`, `100dvh`, Mobile Media/Chat/Exam UX |

### Miền 3 — `03-quality-and-security/` (Kiểm thử, Hợp đồng API & Bảo mật)

| STT | Chuyên đề | Tiền tố SSOT | Nội dung trọng tâm |
| :---: | :--- | :---: | :--- |
| **10** | [Testing & QA](./03-quality-and-security/testing-and-qa.md) | _(Guidebook)_ | Kim tự tháp 4 tầng khớp `package.json`, Vitest 2.1 + `@test-utils`, Portal testing, Form Zod v4 testing, `jest-axe`, Playwright E2E, 12 tiêu chí DoD |
| **11** | [API Contracts & Resilience](./03-quality-and-security/api-contracts-and-resilience.md) | **`API-*`** (12) | SSOT 12 `API-*`, OpenAPI staging, Axios `api.ts` + `ApiClientError` + `rfc7807-parser.ts`, `AbortSignal`, `backoff-retry.ts`, Zod parse, `Promise.all`, `useNetwork()` |
| **12** | [Security & Auth](./03-quality-and-security/security-and-auth.md) | **`SEC-*`** (11) | SSOT 11 `SEC-*` (OWASP), `DOMPurify`, headers tại `nginx.conf` & `vercel.json`, `authStore` persist `[Active]` -> HttpOnly Cookie `[Target]`, Mutex 401 refresh, `onLogout` purge, role guards + backend RBAC |

### Miền 4 — `04-performance-and-ops/` (Hiệu năng, Giám sát, i18n & DevOps)

| STT | Chuyên đề | Tiền tố SSOT | Nội dung trọng tâm |
| :---: | :--- | :---: | :--- |
| **13** | [Performance & Web Vitals](./04-performance-and-ops/performance-and-web-vitals.md) | **`PERF-*`** (13) | SSOT 13 `PERF-*`, CWV, First Load JS <= 180KB gzip, Vite `manualChunks`, `React.lazy` + `lazyWithRetry`, `@tanstack/react-virtual`, `Be Vietnam Pro`, `content-visibility`, hoist JSX |
| **14** | [Observability & Telemetry](./04-performance-and-ops/observability-and-telemetry.md) | **`OBS-*`** (9) | SSOT 9 `OBS-*`, Mantine ErrorBoundary fallback, `trace-context.ts` W3C `traceparent`, `logger.ts`, `pii-masker.ts`, POJO context, `@sentry/react` & Vercel RUM `[Target]` |
| **15** | [Internationalization](./04-performance-and-ops/internationalization.md) | **`I18N-*`** (9) | SSOT 9 `I18N-*`, `react-i18next` `[Active]` (`vi` + `ja`, 7 namespaces), `date.ts` UTC+7, `currency.ts`, hoisted `Intl.*`, `<DirectionProvider>` + CSS Logical Properties |
| **16** | [Release Engineering & DevOps](./04-performance-and-ops/release-and-devops.md) | **`OPS-*`** (12) | SSOT 12 `OPS-*`, `VITE_*` Zod env `[Target]`, `vercel.json` + multi-stage `Dockerfile` Nginx unprivileged + `/healthz` `[Active]`, Cache-Busting, CI Gate, SemVer |

### Tài Liệu Module Nội Bộ & Ghi Chú Triển Khai

- Module READMEs gọn nhẹ: [`src/components/README.md`](../src/components/README.md), [`src/hooks/README.md`](../src/hooks/README.md), [`src/lib/README.md`](../src/lib/README.md), [`src/services/README.md`](../src/services/README.md), [`src/stores/README.md`](../src/stores/README.md), [`src/styles/README.md`](../src/styles/README.md), [`src/utils/README.md`](../src/utils/README.md).
- Ghi chú triển khai phân vùng tính năng: [`zone-2-implementation.md`](./zone-2-implementation.md), [`zone-3-implementation.md`](./zone-3-implementation.md), [`src/components/portal/README.md`](../src/components/portal/README.md).

---

## 4. Khung Cấu Trúc 6 Phần Thống Nhất (Unified 6-Part Anatomy)

Mọi chuyên đề trong 16 tài liệu đều tuân thủ 6 khối chuẩn (được kiểm tra tự động bởi `checkSixPartAnatomy` trong `verify:docs`):

1. **Header Metadata & Mục lục:** Khai báo `Phiên bản: 9.0`, vai trò SSOT, trạng thái `[Active]` / `[Target]`, và liên kết tham chiếu quốc tế.
2. **Triết lý Kiến trúc & Sơ đồ Mermaid:** Hình dung nhanh ranh giới, luồng dữ liệu hoặc cây quyết định.
3. **Đặc tả Kỹ thuật & Rule IDs:** Mỗi Rule ID gắn neo `<a id="...">` đối soát 2 chiều chính xác 131 Core IDs với `QUICK_REFERENCE.md`.
4. **Case Studies Tự Chứa & Bảng Đối Chiếu Anti-Pattern vs Best Practice:** Mã mẫu tự chứa theo `mantine.dev`, `ui.mantine.dev`, `tanstack.com/query/v5`, pass `analyzeSource()`.
5. **Bảng Ánh Xạ Tooling Kiểm Toán CI:** Liên kết trực tiếp tới lệnh `npm run ...` trong `package.json`.
6. **Checklist Định Lượng PR Review Gate:** Tối thiểu 6–12 tiêu chí checkbox kiểm chứng được cho tác giả và reviewer.

---

## 5. 4 Lộ Trình Đọc Tài Liệu Theo Vai Trò

| Vai trò | Thứ tự đọc khuyến nghị | Mục tiêu |
| :--- | :--- | :--- |
| **Kỹ sư mới (Onboarding — Ngày 1)** | `QUICK_REFERENCE.md` -> `mantine/README.md` -> `01-foundations/*` | Nắm 3 điều cấm kỵ, cấu trúc Vite SPA, TanStack Query + STOMP và bộ lệnh kiểm toán |
| **Feature Developer (UI / Migrate)** | `02-ui-and-design-system/*` -> `03-quality-and-security/testing-and-qa.md` | Xây giao diện Mantine v9 Zero-Hex, Form Zod v4, A11y & unit test `@test-utils` |
| **Tech Lead / Reviewer / QA** | `QUICK_REFERENCE.md` (Ma trận 131 Rule IDs) -> `03-quality-and-security/*` | Review PR theo DoD 12 tiêu chí, kiểm soát API contract, bảo mật & coverage |
| **DevOps / Performance Owner** | `04-performance-and-ops/*` | Kiểm soát First Load JS <= 180KB gzip, Docker Nginx / Vercel CI/CD, Observability & i18n |

---

## 6. Ma Trận Trách Nhiệm (RACI) & Quy Trình RFC Governance

| Tài liệu / Nhóm quy chuẩn | Responsible (R) | Accountable (A) | Consulted (C) | Informed (I) |
| :--- | :--- | :--- | :--- | :--- |
| `01-foundations/*` & `02-ui-and-design-system/*` | Frontend Core Engineer | Frontend Tech Lead | UI/UX & Feature Devs | Toàn bộ team |
| `03-quality-and-security/*` | QA & Security Owner | Tech Lead | Backend API Team | Toàn bộ team |
| `04-performance-and-ops/*` | DevOps & Perf Owner | Engineering Manager | Frontend Core | Toàn bộ team |
| `docs/mantine/*` & `AGENTS.md` | Maintainer / AI Ops | Frontend Tech Lead | Feature Devs | Toàn bộ team |

Mọi đề xuất thêm, sửa hoặc gỡ bỏ Rule ID đều đi qua quy trình RFC nhẹ gồm 3 bước: (1) mở PR kèm lý do kỹ thuật và cập nhật đồng thời file SSOT + `QUICK_REFERENCE.md`; (2) chạy `npm run verify:docs` đạt 0 errors, 0 warnings; (3) được Tech Lead phê duyệt trước khi merge.

---

## 7. Các Câu Hỏi Thường Gặp (FAQ) Cho Kỹ Sư & AI Agents

1. **Tại sao dự án vừa có `ui:lint` vừa có `audit:strict`?**
   `ui:lint` + `stylelint` áp dụng chuẩn Mantine v9 Zero-Hex trên các file mới/đã migrate (`src/theme.ts`, `src/styles/*.module.css`, `src/test/test-utils/*`); `audit:strict` (64 rules + baseline) bảo vệ các luật kiến trúc chung (`NO_DIRECT_AXIOS_IN_UI`, `NO_BARREL_IMPORT_*`) và ngăn hồi quy trên vùng legacy Tailwind/Radix. Hai bộ linter được khoanh vùng sạch qua `isMantineManagedFile` trong `scripts/audit/lib/files.mjs`.
2. **Tại sao cú pháp miễn trừ vẫn giữ tên `rogym-convention-exempt`?**
   Định danh kỹ thuật này đang gắn với hơn 600 vị trí trong `src/` và `scripts/audit/`. Giữ nguyên cú pháp giúp không gây breaking change hay churn git vô ích trong khi toàn bộ bối cảnh nghiệp vụ và chuẩn mới đã được đồng bộ 100% sang SQB HUST.
3. **Khi sửa màn hình legacy Tailwind/Radix, có phải chuyển toàn bộ sang Mantine v9 ngay không?**
   Áp dụng quy tắc Boy Scout: mọi component mới phải viết 100% bằng Mantine v9 Zero-Hex; khi sửa nhỏ trên màn hình legacy, ưu tiên tách phần mở rộng sang Mantine v9 và không thêm wrapper mới trong `src/components/ui/`.
