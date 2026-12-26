# Network Services & Realtime STOMP (`src/services/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Axios + `AbortSignal` + `@stomp/stompjs` + TanStack Query v5

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/services/` là ranh giới giao tiếp HTTP/WebSocket duy nhất với Spring Boot Backend (`/api/v1`). Hiện có 21 module nguồn kèm 8 bộ unit/contract test (`*.test.ts`):

| Nhóm dịch vụ | Tệp thực tế trong `src/services/` | Trách nhiệm chính |
| :--- | :--- | :--- |
| **Core Transport & Realtime** | `api.ts`, `websocket.service.ts` | Axios instance duy nhất (JWT Bearer, `X-Device-Id`, `traceparent`, 401 Mutex silent refresh, `requestData<T>`); STOMP WebSocket client (`@stomp/stompjs`) |
| **Auth, User & Notifications** | `auth.service.ts`, `device.service.ts`, `user.service.ts`, `notification.service.ts` | Đăng nhập/đăng xuất/refresh/đổi mật khẩu, quản lý thiết bị & FID, `/users/me`, danh sách thông báo & đánh dấu đã đọc |
| **Social & Messaging** | `relationship.service.ts`, `post.service.ts`, `comment.service.ts`, `reaction.service.ts`, `feed.service.ts`, `chat.service.ts` | Bạn bè/follow/block, bài viết/video/ghi chú giảng viên, bình luận đa cấp, reaction, bảng tin hoạt động, hội thoại & tin nhắn |
| **Academic & Exam Bank** | `course.service.ts`, `session.service.ts`, `review.service.ts`, `practice.service.ts`, `exam.service.ts` | Môn học & lớp học phần, phiên đề xuất câu hỏi, giảng viên thẩm định câu hỏi, luyện tập trắc nghiệm, sinh/xuất đề thi |
| **Gamification, Media & Utility** | `gamification.service.ts`, `cosmetic.service.ts`, `media-upload.service.ts`, `utility.service.ts` | Điểm danh, bảng xếp hạng, minigames, huy hiệu, cửa hàng/túi đồ vật phẩm, tải lên media, tìm kiếm & báo cáo vi phạm |

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

`src/services/` là tầng thuần giao thức nên giữ trạng thái `[Active]` và độc lập hoàn toàn với quá trình chuyển UI sang Mantine v9 Zero-Hex:
- Toàn bộ 21 module service giữ nguyên luồng 4 lớp (`UI -> TanStack Query -> Domain Service -> api.ts / websocket.service.ts`) và DTO trong `src/types/`.
- Khi màn hình Mantine v9 tiêu thụ service, lỗi HTTP từ `api.ts` được chuẩn hóa qua `@/lib/api-error` + `@/lib/rfc7807-parser` và hiển thị tại tầng UI (`@mantine/notifications` hoặc `<Alert>`), không xử lý hiển thị trong service.

---

## 3. Quy tắc trọng tâm

- **Cấm gọi `axios` trực tiếp trong UI (`NO_DIRECT_AXIOS_IN_UI`):** Component và page chỉ gọi qua `src/hooks/queries/`, tuyệt đối không import `axios` hay `api.ts` trong UI hoặc `useEffect`.
- **Một Axios client duy nhất (`api.ts`):** Mọi request HTTP phải đi qua instance `api` để tự gắn `Authorization`, `X-Device-Id`, `traceparent` và dùng hàng đợi Mutex Silent Refresh khi gặp `401`.
- **Bắt buộc nhận `signal?: AbortSignal` (`API-003`):** Mọi hàm fetch/search phải nhận `{ signal }` từ TanStack Query `queryFn` và truyền vào `api.get/post(...)` để hủy request khi chuyển trang.
- **Service thuần vận chuyển dữ liệu (Dumb Transport):** Bóc tách phản hồi máy chủ qua `requestData<T>` (`GlobalResponse<T>` -> `data`). Cấm gọi `toast`, `notifications`, `navigate` hoặc giữ state UI bên trong service.
- **Đồng bộ STOMP & dọn dẹp phiên:** `websocket.service.ts` đồng bộ dữ liệu realtime vào `QueryClient` và ngắt kết nối khi `onLogout` được kích hoạt từ `authStore`.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [TanStack Query v5 + STOMP Guide](../../docs/mantine/04-tanstack-query-guide.md)
- [State Management](../../docs/01-foundations/state-management.md)
- [API Contracts & Resilience (`API-*`)](../../docs/03-quality-and-security/api-contracts-and-resilience.md)
- [Security & Auth (`SEC-*`)](../../docs/03-quality-and-security/security-and-auth.md)
