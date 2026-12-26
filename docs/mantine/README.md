# Hướng dẫn áp dụng & tra cứu Mantine UI (`@sqb/frontend`)

Thư mục này quy định chuẩn phát triển UI cho **SQB HUST Frontend (`@sqb/frontend`)** dựa trên **Vite 5 + React 19 + React Router v6 + Mantine v9 (Zero-Hex Semantic-Only)** và chỉ dẫn cách tra cứu chính xác trên [`https://mantine.dev/`](https://mantine.dev/) cùng [`https://ui.mantine.dev/`](https://ui.mantine.dev/).

> **Cổng tài liệu chính của Frontend**: Xem thêm [Master Hub Quy chuẩn Frontend (`docs/README.md`)](../README.md), [Bảng Tra Cứu Nhanh (`docs/QUICK_REFERENCE.md`)](../QUICK_REFERENCE.md), [Tổng quan chuyển đổi (`FRONTEND_CONVENTIONS.md`)](../../FRONTEND_CONVENTIONS.md) và [Bộ luật AI Agents (`AGENTS.md`)](../../AGENTS.md).

## 1. Stack & Cấu trúc thực tế (`@sqb/frontend`)

| Thành phần                  | Giá trị / Vai trò thực tế                                                                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core SPA & Routing          | `vite` `5.2.10`, `react` `19.0.0`, `react-router-dom` `6.23.1`, `typescript` `5.4.5` ([package.json](../../package.json), [vite.config.ts](../../vite.config.ts))                                                            |
| Server State, Realtime, i18n | `@tanstack/react-query` `^5.35.1` ([src/lib/query-keys.ts](../../src/lib/query-keys.ts) — 17 domains), `@tanstack/react-virtual` `^3.14.20`, `zod` `^4.6.7`, `zustand` `^4.5.2` (`authStore`), `axios` `^1.6.8`, `@stomp/stompjs` `^7.5.0`, `i18next` + `react-i18next` (`vi`, `ja`, 7 namespaces), `dompurify` `^3.4.17` |
| UI Stack Mantine v9 (`[Active]`) | `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications`, `@mantine/modals`, `@mantine/dates`, `@mantine/dropzone` (`^9.9.2`), `@tabler/icons-react` (`^3.62.0`), `dayjs` (`^1.11.23`) |
| Gói mở rộng hoãn cài `[Target]` | `@mantine/charts`, `recharts`, Storybook (`@storybook/react-vite`), `@mantine/spotlight`, `@mantine/tiptap` (luôn đối chiếu [package.json](../../package.json) trước khi import)                                              |
| Entry, Theme & CSS Layers   | [index.html](../../index.html), [src/main.tsx](../../src/main.tsx), [src/styles/globals.css](../../src/styles/globals.css), [src/theme.ts](../../src/theme.ts) (Zero-Hex, `brand: blue`, font `Be Vietnam Pro`) |
| PostCSS & CSS Lint (`[Active]`) | [postcss.config.mjs](../../postcss.config.mjs) (`postcss` `^8.5.35`, `postcss-preset-mantine` `^1.18.0`, `postcss-simple-vars` `^7.0.1`), [.stylelintrc.json](../../.stylelintrc.json) (`stylelint` `^17.16.0`, `stylelint-config-standard` `^40.0.0`) |
| Test, Lint & Governance     | `vitest` `2.1.9` ([vitest.config.ts](../../vitest.config.ts), [src/test/setup.ts](../../src/test/setup.ts)), `@test-utils` ([src/test/test-utils/index.ts](../../src/test/test-utils/index.ts)), `@testing-library/react` `16.1.0`, `jest-axe` `^11.0.0`, `@playwright/test` `1.64.1`, ESLint `8.57.0`, Prettier `3.2.5`, [scripts/check-ui-rules.mjs](../../scripts/check-ui-rules.mjs), [scripts/audit-conventions.mjs](../../scripts/audit-conventions.mjs), [scripts/verify-docs-integrity.mjs](../../scripts/verify-docs-integrity.mjs) |

## 2. Bản đồ tra cứu chính thức (`mantine.dev` & `ui.mantine.dev`)

Không đoán API hoặc dùng cú pháp cũ của Mantine v6/v7/v8. Trước khi code UI, tra cứu đúng nguồn theo nhu cầu:

### A. Tra cứu API, Props, Hooks, Form & Styling (`https://mantine.dev/`)

| Nhu cầu                                  | Đường dẫn tra cứu trên `mantine.dev`                                                            | Ghi chú cho dự án SQB HUST                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Tích hợp Vite 5 SPA                      | [`https://mantine.dev/guides/vite/`](https://mantine.dev/guides/vite/)                          | Chuẩn cài đặt `postcss-preset-mantine`, `postcss-simple-vars` và `MantineProvider` cho Vite    |
| Tất cả UI components (`@mantine/core`)   | `https://mantine.dev/core/package/` (hoặc `/core/<ten-component>/`)                             | Kiểm tra props, accessibility, Styles API selectors                                            |
| Tất cả hooks (`@mantine/hooks`)          | `https://mantine.dev/hooks/package/` (hoặc `/hooks/<ten-hook>/`)                                | Luôn ưu tiên hook sẵn thay vì tự viết `useEffect` thủ công                                     |
| Form & Validation (`@mantine/form`)      | `https://mantine.dev/form/use-form/` (và `/form/schema-validation/`)                            | Dùng `mode: 'uncontrolled'`, `form.key()`, `schemaResolver(schema, { sync: true })` với Zod v4 |
| Styles, PostCSS, `rem()`, `light-dark()` | `https://mantine.dev/styles/postcss-preset/`                                                    | Cấu hình tập trung trong `postcss.config.mjs` (`$mantine-breakpoint-xs`..`xl`)                 |
| Styles API & CSS Variables               | `https://mantine.dev/styles/styles-api/`, `/styles/css-variables/`                              | Dùng `classNames`, `styles`, `vars`, `--mantine-*` ngữ nghĩa (Zero-Hex)                        |
| Theme & Color Scheme                     | `https://mantine.dev/theming/theme-object/`, `/theming/color-schemes/`                          | Cấu hình tập trung trong `src/theme.ts` (`brand: blue`, `Be Vietnam Pro`)                      |
| Extensions (`/x/`)                       | `https://mantine.dev/x/notifications/`, `/x/modals/`, `/x/dropzone/`, `/dates/getting-started/` | Chỉ cài thêm bằng `npm install` khi tính năng thực sự cần và đã có phê duyệt                   |

### B. Tra cứu UI Blocks dựng sẵn (`https://ui.mantine.dev/`)

Khi cần layout hoàn chỉnh (navigation, auth, dashboard, bảng duyệt câu hỏi, dropzone), tra cứu theo nhóm tại `https://ui.mantine.dev/`:

- **Application UI**: Navbars, Headers, Footers, Inputs (floating label, password strength...), Buttons/Sliders, Cards, Stats, Tables, Overlays, Dropzones.
- **Page Sections**: Hero Headers, Features, Announcement Banners, FAQs, Contact.
- **Blog & Content**: Article cards, Grids cho bảng tin học tập và thảo luận đề thi.

#### Quy trình 4 bước bắt buộc khi adapt snippet từ `ui.mantine.dev`

1. **Đối chiếu dependency trong [package.json](../../package.json)**: Dùng `@tabler/icons-react` (`stroke={1.5}`) và `Link` từ `react-router-dom` (`to="..."`); không tự ý import gói `[Target]` chưa cài.
2. **Rà soát quy tắc UI nghiêm ngặt & i18n**: Thay mọi raw HTML tag hay non-semantic `onClick` bằng Mantine component theo [01-strict-rules-and-styling.md](./01-strict-rules-and-styling.md), đồng thời bọc toàn bộ chuỗi hiển thị bằng `useTranslation()` (`vi`/`ja`).
3. **Chuẩn hóa CSS Module & Zero-Hex**: Chuyển mọi đơn vị font/spacing sang `rem()`, `$mantine-breakpoint-*`, biến CSS ngữ nghĩa của Mantine (không HEX/RGB/HSL, không tên màu vật lý, không hardcode `px`) và đặt trong `*.module.css`.
4. **Đồng bộ Theme tập trung**: Giữ cấu hình token duy nhất tại `src/theme.ts` (`primaryColor: 'brand'`, `brand: DEFAULT_THEME.colors.blue`, font `Be Vietnam Pro`) và không tạo biến `--rogym-*`/`--app-*` mới.

## 3. Hướng dẫn áp dụng Project Skills (`.agents/skills/`)

Dự án có sẵn bộ skills tại `.agents/skills/`. Khi triển khai hoặc review code React/UI trong `@sqb/frontend`, đọc đúng tệp `SKILL.md` tương ứng trước khi làm:

| Nhu cầu / Tác vụ                                                                               | Skill cần đọc (`.agents/skills/...`)                                                                     | Cách áp dụng vào SQB HUST (`Vite 5 + React 19 + Mantine v9`)                                                                          |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Áp dụng quy chuẩn SQB HUST, Mantine v9 Zero-Hex và ranh giới chuyển đổi legacy                 | [`sqb-frontend-conventions`](../../.agents/skills/sqb-frontend-conventions/SKILL.md)                     | Bản tóm tắt progressive-disclosure đồng bộ 100% với `docs/` v9.0                                                                      |
| Viết, refactor, tối ưu hiệu năng React 19 SPA (async, bundle, re-render)                       | [`vercel-react-best-practices`](../../.agents/skills/vercel-react-best-practices/SKILL.md)               | Áp dụng các rule client/bundle/re-render cho React 19 + Vite SPA (bỏ qua rule server-only không áp dụng cho SPA)                      |
| Thiết kế custom component tái sử dụng, compound components, tránh phình boolean props          | [`vercel-composition-patterns`](../../.agents/skills/vercel-composition-patterns/SKILL.md)               | Áp dụng tư duy composition và **dựng trên Mantine primitives** (`Box`, `Paper`, `UnstyledButton`, `createPolymorphicComponent`)       |
| Thêm animation chuyển trang / chuyển trạng thái UI thuần React                                 | [`vercel-react-view-transitions`](../../.agents/skills/vercel-react-view-transitions/SKILL.md)           | Kết hợp `document.startViewTransition` / `<ViewTransition>` với CSS Modules (`*.module.css`)                                          |
| Review UI/UX, accessibility, layout & interaction                                              | [`web-design-guidelines`](../../.agents/skills/web-design-guidelines/SKILL.md)                           | Kết hợp kiểm tra cùng checklist của [01-strict-rules-and-styling.md](./01-strict-rules-and-styling.md)                                |
| Review văn phong tài liệu kỹ thuật                                                             | [`writing-guidelines`](../../.agents/skills/writing-guidelines/SKILL.md)                                 | Dùng khi viết hoặc rà soát tài liệu trong `docs/` và README của module                                                                |

- **Nhóm chỉ dùng khi deploy Vercel**: `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-optimize` — chỉ kích hoạt khi có tác vụ deploy hoặc tối ưu trên Vercel.
- **Không áp dụng**: `vercel-react-native-skills` (dự án này là Vite web SPA, không phải React Native/Expo).
- **Nguyên tắc ưu tiên bắt buộc**: Quy chuẩn Mantine v9 Zero-Hex trong [AGENTS.md](../../AGENTS.md) và [01-strict-rules-and-styling.md](./01-strict-rules-and-styling.md) luôn có độ ưu tiên cao hơn ví dụ minh họa trong skill. Nếu skill dùng raw HTML (`<div>`, `<button>`) hoặc Tailwind class để minh họa, phải chuyển đổi hoàn toàn sang Mantine components + CSS Modules (`rem()`).

## 4. Mục lục tài liệu trong dự án

1. [01-strict-rules-and-styling.md](./01-strict-rules-and-styling.md) — Quy tắc bắt buộc (Mantine-First, Zero-Hex Semantic-Only Colors, cấm `bd`/`bdrs`/`style={{}}`, cấm raw HTML/non-semantic `onClick`, cấm hardcode `px`) & chuẩn CSS Modules 2 tầng.
2. [02-setup-forms-hooks-guide.md](./02-setup-forms-hooks-guide.md) — Setup Vite 5 SPA (`@layer` + `.layer.css`, `postcss.config.mjs`, `src/main.tsx`), `src/theme.ts` Zero-Hex (`brand: blue`, `Be Vietnam Pro`), hướng dẫn `@mantine/form` + Zod v4, `@mantine/hooks`, và trạng thái package.
3. [03-testing-and-tooling.md](./03-testing-and-tooling.md) — Vitest 2 (`jsdom`) với `@test-utils` (`QueryClientProvider` + `MemoryRouter` + `MantineProvider`), `jest-axe`, Playwright E2E, ranh giới Two-Linter (`ui:lint` + `stylelint` vs `audit:strict`), và bảng lệnh CLI.
4. [04-tanstack-query-guide.md](./04-tanstack-query-guide.md) — Cẩm nang thực chiến TanStack Query v5 (`queryOptions`, 17-domain `queryKeys`, `AbortSignal`, Optimistic Updates, và đồng bộ Realtime WebSocket STOMP vào `QueryClient`).
5. [05-mantine-templates-catalog.md](./05-mantine-templates-catalog.md) — Catalog 7 nhóm Full-Stack UI Templates (`ui.mantine.dev` adapted Zero-Hex cho nghiệp vụ SQB HUST, kết nối sẵn TanStack Query v5 và `@mantine/form` Zod v4).
6. [docs/README.md](../README.md) — Master Hub hệ thống quy chuẩn kiến trúc Frontend toàn diện (16 chuyên đề theo 4 miền + Quick Reference).
7. [AGENTS.md](../../AGENTS.md) — Bộ luật súc tích dành cho AI coding agents.
