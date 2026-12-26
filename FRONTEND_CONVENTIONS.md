# Quy Chuẩn Kỹ Thuật Frontend SQB HUST (Executive Portal)

> **Dự án:** Hệ Thống Mạng Xã Hội Học Tập & Ngân Hàng Đề Thi — SQB HUST (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (React 19 + Vite 5 SPA + Mantine UI v9 Zero-Hex Standard)  
> **Nguồn chân lý chính thức (SSOT):** [Master Hub (`docs/README.md`)](./docs/README.md) | [Quick Reference (`docs/QUICK_REFERENCE.md`)](./docs/QUICK_REFERENCE.md) | [Cẩm nang Mantine v9 (`docs/mantine/README.md`)](./docs/mantine/README.md) | [Bộ luật AI Agents (`AGENTS.md`)](./AGENTS.md)

---

## MỤC LỤC

1. [4 Trụ Cột Kỹ Thuật Cốt Lõi](#1-4-trụ-cột-kỹ-thuật-cốt-lõi)
2. [Chiến Lược Chuyển Đổi Legacy Sang Mantine v9 Zero-Hex](#2-chiến-lược-chuyển-đổi-legacy-sang-mantine-v9-zero-hex)
3. [Ranh Giới 2 Bộ Kiểm Toán Tĩnh & Cổng Chất Lượng](#3-ranh-giới-2-bộ-kiểm-toán-tĩnh-cổng-chất-lượng)
4. [Bản Đồ Điều Hướng Tài Liệu Chuyên Sâu](#4-bản-đồ-điều-hướng-tài-liệu-chuyên-sâu)

---

## 1. 4 Trụ Cột Kỹ Thuật Cốt Lõi

1. **Predictability (Dự đoán được):** Phân định rõ 4 tầng state — TanStack Query v5 (`src/lib/query-keys.ts` 17 domains) cho server state, Zustand `useAuthStore` cho phiên đăng nhập, React Router `useSearchParams` cho URL state, và `@mantine/hooks` cho local/DOM state. Không sao chép derived state bằng `useEffect`.
2. **Modularity (Mô-đun hóa):** Co-location theo miền nghiệp vụ (`academic`, `social`, `chat`, `gamification`, `portal`), quy tắc Rule of Three, không tạo wrapper mỏng dư thừa trong `src/components/ui/`.
3. **Accessibility (Tiếp cận chuẩn WCAG 2.2 AA):** Mantine-First Semantic Landmarks, bàn phím chuẩn W3C APG, vùng chạm tối thiểu `rem(44px)`, kiểm chứng tự động bằng `jest-axe`.
4. **Testability (Dễ kiểm thử):** Tách biệt service Axios/STOMP khỏi UI, unit test Vitest qua `@test-utils` ưu tiên `getByRole`, E2E qua Playwright.

---

## 2. Chiến Lược Chuyển Đổi Legacy Sang Mantine v9 Zero-Hex

```mermaid
flowchart LR
    LEG["Vung Legacy (Tailwind v4 + Radix + --rogym-*)"] -->|"Boy Scout Migration"| MAN["Chuan Mantine v9 Zero-Hex (brand=blue, 2-Tier CSS Modules)"]
    MAN --> GATE["CI Gate: ui:lint + stylelint + audit:strict + verify:docs"]
```

- **Xương sống SPA giữ nguyên (`[Active]`):** Vite 5, React 19, React Router v6 (`public/student/teacher/common`), TanStack Query v5, Zod v4, Zustand `authStore`, `@stomp/stompjs`, `react-i18next` (`vi`/`ja`, 7 namespaces), Axios, Vitest, Playwright.
- **Tầng UI chuyển đổi sang Mantine v9 Zero-Hex:** Import trực tiếp `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications`, `@mantine/modals`, `@mantine/dates`, `@mantine/dropzone`, `@tabler/icons-react`; dùng 5 vai trò ngữ nghĩa (`brand=blue`, `success`, `warning`, `danger`, `neutral`) trong `src/theme.ts` và 2-Tier CSS Modules (`src/styles/*.module.css` -> domain `*.module.css`).
- **Định danh kỹ thuật bảo toàn:** Giữ nguyên cú pháp miễn trừ `rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD` và không phá vỡ `--rogym-*` ở vùng legacy chưa chuyển đổi.

---

## 3. Ranh Giới 2 Bộ Kiểm Toán Tĩnh & Cổng Chất Lượng

| Công cụ / Lệnh | Phạm vi quản lý | Mục tiêu |
| :--- | :--- | :--- |
| `npm run ui:lint` + `npm run stylelint` | Vùng Mantine v9 (`src/theme.ts`, `src/styles/*.module.css`, `src/test/test-utils/*`, file mới/migrate) | Ép 100% Zero-Hex, 0 raw HTML, 0 Tailwind/CVA/`cn()`, 0 hardcode `px` |
| `npm run audit:strict` | 64 luật kiến trúc & vùng legacy kèm baseline snapshot (`scripts/audit/`) | Ngăn lỗi kiến trúc (`NO_DIRECT_AXIOS_IN_UI`, `NO_BARREL_IMPORT_*`) và ngăn hồi quy legacy |
| `npm run verify:docs` | Toàn bộ 24 tài liệu chuẩn + cổng vào + `src/*/README.md` | Xác thực 14 cổng kiểm toán: links, TOC, 0 emoji, 6-Part Anatomy, 131 Rule IDs, Mantine code blocks |
| `npm run type-check && npm run lint && npm test && npm run build` | Toàn bộ mã nguồn SPA | Đảm bảo type-safety, lint, unit/a11y test và production build xanh |

---

## 4. Bản Đồ Điều Hướng Tài Liệu Chuyên Sâu

- **[`AGENTS.md`](./AGENTS.md):** Bộ luật súc tích 6 mục cho AI Coding Assistants.
- **[`docs/QUICK_REFERENCE.md`](./docs/QUICK_REFERENCE.md):** Sổ tay 15 phút, 12 tiêu chí DoD PR, 4 Cheat-Recipes tự chứa và Ma trận 131 Core Rule IDs (+ 18 Vercel Sub-Rules).
- **[`docs/README.md`](./docs/README.md):** Master Hub điều phối 16 chuyên đề theo 4 miền (`01-foundations`, `02-ui-and-design-system`, `03-quality-and-security`, `04-performance-and-ops`).
- **[`docs/mantine/README.md`](./docs/mantine/README.md):** Cẩm nang thực chiến Mantine v9 cho Vite 5 (Strict Rules, Setup/Forms/Hooks, Testing, TanStack Query + STOMP, Templates Catalog).
