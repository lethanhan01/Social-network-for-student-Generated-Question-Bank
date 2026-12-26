# Core Infrastructure Libraries (`src/lib/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Mantine UI v9 Zero-Hex (`brand: blue`) + TanStack Query v5

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/lib/` là tầng hạ tầng kỹ thuật phi UI. Hiện có 12 module nguồn kèm 7 bộ test (`*.test.ts/tsx` và `__tests__/tone-styles.test.ts`):

| Nhóm hạ tầng | Tệp thực tế trong `src/lib/` | Vai trò chính |
| :--- | :--- | :--- |
| **API Errors, Tracing & Pagination** | `api-error.ts`, `rfc7807-parser.ts`, `trace-context.ts`, `pagination.ts` | Bóc tách lỗi HTTP (`getApiError`, `isNetworkError`, `isApiConflict`), chuẩn IETF RFC 7807/9457, header W3C `traceparent`, cursor pagination (`getNextCursor`, `afterParams`) |
| **TanStack Query Key Factory** | `query-keys.ts` | SSOT 17 domains: `auth`, `questions`, `exams`, `subjects`, `posts`, `comments`, `users`, `relationships`, `feed`, `conversations`, `courses`, `sessions`, `practice`, `gamification`, `cosmetics`, `notifications`, `search` |
| **Logging & Lazy Resilience** | `logger.ts`, `lazyWithRetry.ts` | `StructuredLogger` tự che PII và tắt debug trên production; wrapper `React.lazy` tự retry khi rớt mạng hoặc lệch chunk build mới |
| **i18n & Realtime Text** | `i18n.ts`, `notification-i18n.ts` | Khởi tạo `i18next` + `react-i18next` (`vi`, `ja`; 7 namespaces: `common`, `auth`, `validation`, `chat`, `portal`, `gamification`, `academic`) và dịch thông báo đẩy |
| **Legacy UI Bridges** | `toast.tsx`, `variants.ts`, `tone-styles.ts` | `[Legacy]` Sonner toast adapter và ma trận `TONES`/`EMPHASES`/`SIZES` phục vụ `src/components/ui/` cũ |

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Nhóm module | Trạng thái hiện tại | Hướng chuyển đổi Pha 2 |
| :--- | :--- | :--- |
| `api-error.ts`, `rfc7807-parser.ts`, `trace-context.ts`, `pagination.ts`, `query-keys.ts`, `logger.ts`, `i18n.ts`, `notification-i18n.ts`, `lazyWithRetry.ts` | `[Active]` Hạ tầng lõi SPA | Giữ nguyên kiến trúc; đồng bộ `ApiClientError` + validation Zod v4 |
| `toast.tsx` | `[Legacy -> Migrating]` Dùng `sonner` | Thay thế bằng `@mantine/notifications` (`Notifications` + `notifications.show`) tại các màn hình đã migrate |
| `variants.ts`, `tone-styles.ts` | `[Legacy - Frozen]` Phục vụ `src/components/ui/` cũ | Không mở rộng cho code Mantine v9; Mantine dùng trực tiếp 5 vai trò ngữ nghĩa (`brand`, `success`, `warning`, `danger`, `neutral`) tại `src/theme.ts` |

---

## 3. Quy tắc trọng tâm

- **Cấm tuyệt đối barrel import `@/lib` (`NO_BARREL_IMPORT_LIB`):** Không tạo `src/lib/index.ts`. Luôn import đích danh từng module (`@/lib/query-keys`, `@/lib/api-error`, `@/lib/logger`) để giữ tree-shaking và tránh kéo runtime nặng vào initial chunk.
- **Query Keys tập trung (`query-keys.ts`):** Mọi hook/cache TanStack Query trong toàn bộ 17 domain phải dùng factory `queryKeys`, không hardcode mảng key chuỗi tự do.
- **Ghi log & xử lý lỗi chuẩn (`STD-ERR-001`, `OBS-*`):** Cấm `console.log`/`console.error` trực tiếp trong code production; dùng `@/lib/logger` (tự masked PII) và bóc tách lỗi API qua `getApiError` / `parseRfc7807Error`.
- **Đa ngôn ngữ `vi`/`ja` (7 namespaces):** Mọi thông điệp i18n dùng qua `i18n.ts`; không hardcode chuỗi hiển thị UI hay thông báo lỗi thô.
- **Zero-Hex trong helper styling:** Không thêm hàm trả về mã HEX/RGB/HSL hoặc class Tailwind mới vào `src/lib/`.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [Coding Standards (`STD-*`)](../../docs/01-foundations/coding-standards.md)
- [API Contracts & Resilience (`API-*`)](../../docs/03-quality-and-security/api-contracts-and-resilience.md)
- [Observability & Telemetry (`OBS-*`)](../../docs/04-performance-and-ops/observability-and-telemetry.md)
- [Internationalization (`I18N-*`)](../../docs/04-performance-and-ops/internationalization.md)
- [Performance & Web Vitals (`PERF-*`)](../../docs/04-performance-and-ops/performance-and-web-vitals.md)
