# Client State Stores (`src/stores/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Zustand `authStore` (`[Active]`) + `useMantineColorScheme` (`[Target - Pha 2]`)

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/stores/` chỉ quản lý **Global Client State** tối giản ở phía trình duyệt. Thư mục hiện có đúng 2 store module (và 1 file test):

```text
src/stores/
├── authStore.ts       # [Active] Phiên xác thực: user, token, refreshToken, isAuthenticated, hasHydrated, onLogout/notifyLogout (persist sessionStorage: sqb-auth-storage)
├── themeStore.ts      # [Legacy] Chế độ Dark/Light/System trên documentElement.dataset.theme (persist localStorage: rogym-theme)
└── themeStore.test.ts # Unit test cho themeStore
```

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Lớp State / Store | Công cụ hiện tại | Chuẩn mục tiêu Pha 2 |
| :--- | :--- | :--- |
| Phiên đăng nhập (`authStore.ts`) | `[Active]` `useAuthStore` + `onLogout` Pub/Sub | Giữ nguyên SSOT phiên client & `onLogout`; lộ trình bảo mật dài hạn chuyển refresh token sang HttpOnly Cookie (`SEC-*`) |
| Color Scheme (`themeStore.ts`) | `[Legacy -> Deprecating]` `useThemeStore` (`data-theme`) | Thay thế bằng `useMantineColorScheme` + `localStorageColorSchemeManager` của `@mantine/core` (`data-mantine-color-scheme`) |
| Server State (Đề thi, Bài viết, Chat) | `[Active]` TanStack Query v5 (`src/hooks/queries/`) | Tuyệt đối không đưa vào Zustand; quản lý tập trung qua `src/lib/query-keys.ts` (17 domains) |
| URL & Local UI State | `[Active]` `useSearchParams` / `useState` | Giữ filter/tab/pagination trên URL (`useSearchParams`); trạng thái mở đóng/UI dùng `@mantine/hooks` |

---

## 3. Quy tắc trọng tâm

- **Zustand = Client State ONLY:** Tuyệt đối không sao chép hoặc cache dữ liệu máy chủ (đề thi, câu hỏi, bài viết, tin nhắn, thông báo) vào Zustand; toàn bộ Server State thuộc quyền quản lý của TanStack Query v5 (`src/hooks/queries/`).
- **Atomic Selectors bắt buộc:** Luôn truy cập state theo từng thuộc tính riêng lẻ (ví dụ `useAuthStore((s) => s.user)`) thay vì destructure toàn bộ store object để tránh re-render dư thừa toàn cây component.
- **Dọn dẹp tập trung qua `onLogout`:** Khi `clearAuth()` chạy, `notifyLogout()` kích hoạt đồng bộ việc xóa cache TanStack Query (`queryClient.clear()`) và ngắt kết nối STOMP WebSocket mà không tạo circular dependency giữa `authStore` và các tầng khác.
- **Không mở rộng `themeStore.ts` cho code mới:** Mọi component Mantine v9 sử dụng `useMantineColorScheme()` / `useComputedColorScheme()` thay cho `useThemeStore`.
- **Không side-effect UI trong store:** Cấm gọi `toast`, `notifications`, `console.log` hoặc `navigate` bên trong Zustand actions.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [State Management](../../docs/01-foundations/state-management.md)
- [Security & Auth (`SEC-*`)](../../docs/03-quality-and-security/security-and-auth.md)
- [Design System & Styling (Color Schemes)](../../docs/02-ui-and-design-system/design-system-and-styling.md)
