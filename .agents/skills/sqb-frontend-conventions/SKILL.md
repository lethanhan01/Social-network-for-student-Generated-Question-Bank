---
name: sqb-frontend-conventions
description: >-
  Enterprise frontend development standards for the SQB HUST Frontend SPA (@sqb/frontend: Vite 5, React 19, React Router v6, Mantine UI v9 Zero-Hex, TanStack Query v5, Zustand authStore, STOMP WebSocket, react-i18next).
  Use when creating, editing, refactoring, or reviewing React components, pages, forms, hooks, CSS Modules, tests, or docs in this repository.
  Enforces Mantine-First Zero-Hex Semantic-Only tokens (brand=blue, 5 semantic roles, 2-Tier CSS Modules), @mantine/form + Zod v4, 17-domain queryKeys, i18n (vi/ja), WCAG 2.2 AA a11y, Boy Scout migration from legacy Tailwind/Radix, and dual static linting (ui:lint + audit:strict + verify:docs).
---

# SQB HUST Frontend Conventions Suite (v9.0)

Quy chuẩn lập trình Frontend bắt buộc cho dự án **SQB HUST (`@sqb/frontend`)** theo mô hình **Progressive Disclosure**. Đọc phần tóm tắt bên dưới cho mọi tác vụ UI/Logic và tra cứu tài liệu chuyên sâu tại [Master Hub (`docs/README.md`)](../../../docs/README.md) hoặc [Cẩm nang Mantine v9 (`docs/mantine/README.md`)](../../../docs/mantine/README.md).

---

## 1. Mantine-First & Ranh Giới Migration (Legacy vs Target)

- **Code mới và file đang chuyển đổi (Boy Scout)**: Import trực tiếp từ `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications`, `@mantine/modals`, `@mantine/dates`, `@mantine/dropzone`, `@tabler/icons-react`.
- **Đóng băng `src/components/ui/`**: Không thêm wrapper mới trong `src/components/ui/`; thay dần bằng Mantine primitives khi sửa màn hình cũ.
- **Cấm raw HTML & non-semantic `onClick`**: Thay `<div>`/`<span>`/`<button>`/`<a>`/`<form>`/`<table>`/`<svg>` bằng `Box`/`Stack`/`Group`/`Paper`, `Button`/`ActionIcon`/`UnstyledButton`, `Anchor` hoặc `component={Link}` (`react-router-dom`), `<Box component="form" noValidate>`, `Table`, `@tabler/icons-react`. Không gắn `onClick` vào `Box`, `Paper`, `Card`, `Text`.
- **Ngoại lệ có thời hạn bắt buộc**:
  ```tsx
  // rogym-convention-exempt: SEM-HTML-002 Canvas chart ref container until: 2027-06-30
  ```

---

## 2. Zero-Hex Semantic-Only & 2-Tier CSS Modules

- **5 vai trò ngữ nghĩa trong `src/theme.ts`**: `brand` (`blue`), `success` (`green`), `warning` (`yellow`), `danger` (`red`), `neutral` (`gray`), cộng `c="dimmed"`.
- **Cấm trong mọi file Mantine v9**: Mã HEX (`#...`), `rgb()`/`rgba()`/`hsl()`, tên màu vật lý (`blue`, `teal`, `red`, `gray`, `white`, `black`), shade số (`brand.6`, `--mantine-color-gray-0`), `--rogym-*`/`--app-*`, `bd=`, `bdrs=`, `style={{...}}`, hardcode `px` (trừ border `1px`), Tailwind/CVA/`cn()`.
- **Ngoại lệ duy nhất cho bề mặt chìm**: `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))` đặt tập trung trong `src/styles/surfaces.module.css`.
- **2-Tier CSS Modules**:
  - Tier 1 (`src/styles/`): Tái sử dụng `layout.module.css`, `surfaces.module.css`, `interactions.module.css`, `typography.module.css`.
  - Tier 2 (Domain): Đặt style đặc thù tại `src/components/<domain>/<domain>.module.css`, dùng `rem()` và `$mantine-breakpoint-xs..xl`.

---

## 3. Form, State, Realtime & i18n

- **Forms**: `@mantine/form` (`mode: 'uncontrolled'`, `form.key()`, `schemaResolver(zodSchema, { sync: true })` với Zod v4) + `<Box component="form" noValidate>`.
- **4 lớp State**:
  1. **Server State**: TanStack Query v5 (`queryOptions()`, `src/lib/query-keys.ts` 17 domains, `AbortSignal`, cấm fetch trong `useEffect`).
  2. **Global Client State**: Zustand `useAuthStore` (`onLogout` xóa `queryClient` và ngắt STOMP); chuyển theme sang `useMantineColorScheme` thay `themeStore` legacy.
  3. **URL State**: `useSearchParams` (`react-router-dom`) cho filter, tab, pagination.
  4. **Local/DOM State**: `@mantine/hooks` (`useDisclosure`, `useDebouncedValue`, `useMediaQuery`, `useReducedMotion`, `useHotkeys`, `useNetwork`).
- **Realtime**: `@stomp/stompjs` (`src/services/websocket.service.ts`) cập nhật trực tiếp vào `QueryClient` cache.
- **i18n & Thời gian**: `useTranslation()` (`vi`/`ja`, 7 namespaces, 0 chuỗi cứng); hiển thị ngày giờ qua hoisted `Intl.DateTimeFormat` hoặc `src/utils/date.ts` (UTC+7 `Asia/Ho_Chi_Minh`).
- **Lỗi & Logging**: Dùng `src/lib/api-error.ts`, `rfc7807-parser.ts`, `src/lib/logger.ts`, `pii-masker.ts`; cấm `console.log`.

---

## 4. Kiểm Thử & Cổng Kiểm Toán Tự Động

- **Unit Test**: Import `{ render, screen, userEvent }` từ `@test-utils`, query theo role (`getByRole`, `getByLabelText`), xác minh `axe(container)` 0 vi phạm (`jest-axe`).
- **Ranh giới 2 Linter**:
  - `npm run ui:lint` + `npm run stylelint`: Kiểm toán Mantine v9 Zero-Hex trên hạ tầng mới & `*.module.css`.
  - `npm run audit:strict`: Kiểm toán 64 luật kiến trúc & vùng legacy kèm baseline snapshot.
- **Lệnh bắt buộc trước khi kết thúc tác vụ**:
  ```bash
  npm run type-check
  npm run lint
  npm run ui:lint
  npm run stylelint
  npm run audit:strict
  npm run verify:docs
  npm test
  ```

---

## 5. Tài Liệu Chuyên Sâu (SSOT)

- [Bộ luật AI Agents (`AGENTS.md`)](../../../AGENTS.md)
- [Master Hub Quy chuẩn Frontend (`docs/README.md`)](../../../docs/README.md)
- [Quick Reference & 131 Rule IDs (`docs/QUICK_REFERENCE.md`)](../../../docs/QUICK_REFERENCE.md)
- [Cẩm nang tra cứu Mantine v9 (`docs/mantine/README.md`)](../../../docs/mantine/README.md)
