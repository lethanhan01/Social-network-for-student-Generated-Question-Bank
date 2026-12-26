# Client State Stores (`src/stores/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn đang áp dụng:** Zustand `authStore` + `useMantineColorScheme`

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/stores/` chỉ quản lý **Global Client State** tối giản ở phía trình duyệt:

```text
src/stores/
└── authStore.ts       # Phiên xác thực: user, token, refreshToken, isAuthenticated, hasHydrated, onLogout/notifyLogout (persist sessionStorage: sqb-auth-storage)
```

---

## 2. Phân lớp State

| Lớp State | Công cụ đang dùng | Quy chuẩn |
| :--- | :--- | :--- |
| Phiên đăng nhập (`authStore.ts`) | `useAuthStore` + `onLogout` Pub/Sub | SSOT phiên client & dọn cache TanStack Query + STOMP khi đăng xuất (`SEC-*`) |
| Color Scheme | `useMantineColorScheme` + `MantineProvider` (`data-mantine-color-scheme`) | Quản lý hoàn toàn bởi `@mantine/core` (`mantine-color-scheme-value`) |
| Server State (Đề thi, Bài viết, Chat) | TanStack Query v5 (`src/hooks/queries/`) | Quản lý tập trung qua `src/lib/query-keys.ts` (17 domains) |
| URL & Local UI State | `useSearchParams` / `useState` / `@mantine/hooks` | Filter/tab/pagination nằm trên URL |

---

## 3. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [State Management](../../docs/01-foundations/state-management.md)
- [Security & Auth (`SEC-*`)](../../docs/03-quality-and-security/security-and-auth.md)
- [Design System & Styling (Color Schemes)](../../docs/02-ui-and-design-system/design-system-and-styling.md)
