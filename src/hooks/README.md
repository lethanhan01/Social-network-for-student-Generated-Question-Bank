# Custom Hooks & Server State Queries (`src/hooks/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** TanStack Query v5 + `@mantine/hooks` + React 19

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/hooks/` đóng vai trò cầu nối phản ứng giữa giao diện React với tầng dịch vụ mạng (`src/services/`), `src/lib/query-keys.ts` và browser APIs. Hiện có 5 hook gốc (kèm 3 file test) và 18 module query/mutation trong `queries/`:

| Nhóm | Tệp thực tế trong `src/hooks/` | Vai trò chính |
| :--- | :--- | :--- |
| **Root Utility & Feature Hooks** | `useDebounce.ts`, `useLanguageSwitch.ts`, `useNetworkStatus.ts`, `usePostReaction.ts`, `useSocialFeed.ts` | Debounce tìm kiếm, đổi ngôn ngữ `vi`/`ja`, trạng thái mạng, reaction optimistic, dữ liệu sidebar bảng tin |
| **Academic, Exam & Review Queries** | `queries/useAcademicQuery.ts`, `queries/useCourseQuery.ts`, `queries/useExamQuery.ts`, `queries/useReviewQuery.ts`, `queries/useSessionsQuery.ts` | Môn học, lớp học phần, luyện tập, sinh/xuất đề thi, thẩm định & phiên đề xuất câu hỏi |
| **Social & Relationships Queries** | `queries/usePostsQuery.ts`, `queries/useCommentsQuery.ts`, `queries/useSocialListsQuery.ts`, `queries/useRelationshipsQuery.ts`, `queries/useReportMutation.ts` | Bảng tin, bài viết, bình luận đa cấp, danh sách bạn bè/follow/block, báo cáo vi phạm |
| **Chat, Portal & Notification Queries** | `queries/useChatQuery.ts`, `queries/useMessengerQuery.ts`, `queries/usePortalQuery.ts`, `queries/useBlockedSettings.ts` | Hội thoại, tin nhắn STOMP realtime, cài đặt thông báo đẩy & quản trị nhóm chat |
| **Profile, Search & Gamification** | `queries/useProfileQuery.ts`, `queries/useSearchQuery.ts`, `queries/useGamificationQuery.ts`, `queries/useCosmeticsQuery.ts` | Hồ sơ người dùng, tìm kiếm toàn văn, điểm danh, minigame, bảng xếp hạng, cửa hàng vật phẩm |

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Nhóm hook | Trạng thái hiện tại | Hướng chuyển đổi Pha 2 |
| :--- | :--- | :--- |
| `src/hooks/queries/*` (18 files) | `[Active]` TanStack Query v5 + `queryKeys` + STOMP | Giữ nguyên kiến trúc cốt lõi; ưu tiên tách `queryOptions()` tái sử dụng và chuẩn hóa Zod v4 |
| Browser & UI helper hooks | `[Active]` `useDebounce`, `useNetworkStatus`, `useLanguageSwitch` | Với nhu cầu DOM/UI mới (`useDisclosure`, `useDebouncedValue`, `useMediaQuery`, `useNetwork`, `useReducedMotion`), dùng trực tiếp `@mantine/hooks` |
| Feedback side-effects trong hooks | `[Legacy -> Migrating]` Đang dùng `@/lib/toast` (Sonner) | Chuyển dần sang `@mantine/notifications` (`notifications.show`) và chuẩn hóa lỗi qua `ApiClientError` |

---

## 3. Quy tắc trọng tâm

- **Cấm fetch API trong `useEffect` (`STD-ASYNC-001`):** Mọi server state phải đi qua TanStack Query v5 (`useQuery`, `useInfiniteQuery`, `useMutation`) trong `src/hooks/queries/`, tuyệt đối không tự viết `useEffect` + `useState` để gọi API trên UI.
- **Query Keys SSOT & `queryOptions()`:** Mọi `queryKey` bắt buộc lấy từ factory tập trung `@/lib/query-keys` (17 domains), không dùng chuỗi tự do; luôn gọi `queryClient.invalidateQueries` hoặc cập nhật cache trong `onSuccess` của mutation.
- **Bắt buộc truyền `AbortSignal` (`API-003`):** Mọi `queryFn` phải giải nén `{ signal }` từ `QueryFunctionContext` và chuyển xuống hàm tương ứng trong `src/services/`.
- **Ưu tiên `@mantine/hooks` & không sao chép Derived State:** Không viết lại hook mới cho debounce, disclosure, intersection, clipboard hay media query khi `@mantine/hooks` đã có; không dùng `useEffect` để đồng bộ props/query data sang local state.
- **Co-location theo Rule of Three:** Hook chỉ phục vụ một trang/feature đặt ngay cạnh page/domain tương ứng; chỉ đặt tại `src/hooks/` khi tái sử dụng từ 3 nơi trở lên.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [TanStack Query v5 + STOMP Guide](../../docs/mantine/04-tanstack-query-guide.md)
- [State Management](../../docs/01-foundations/state-management.md)
- [Coding Standards (`STD-*`)](../../docs/01-foundations/coding-standards.md)
- [API Contracts & Resilience (`API-*`)](../../docs/03-quality-and-security/api-contracts-and-resilience.md)
