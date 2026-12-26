# Pure Utilities & Helpers (`src/utils/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Pure Functions + Direct Imports + UTC+7 `Asia/Ho_Chi_Minh`

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/utils/` chứa các hàm tiện ích thuần túy (deterministic, không side-effect mạng/UI) phục vụ định dạng, tính toán, bảo mật PII và retry. Hiện có 12 file nguồn (kèm 8 file `*.test.ts`):

| Nhóm tiện ích | Tệp thực tế trong `src/utils/` | Vai trò chính |
| :--- | :--- | :--- |
| **Formatting & Domain Helpers** | `date.ts`, `currency.ts`, `formatters.ts`, `score-utils.ts`, `status.ts` | Định dạng ngày giờ UTC+7 (`Asia/Ho_Chi_Minh`), tiền tệ VND, số học/tỷ lệ %, điểm đánh giá và ánh xạ trạng thái |
| **Security, Device & Resilience** | `pii-masker.ts`, `device.ts`, `backoff-retry.ts` | Che giấu PII (MSSV, email, SĐT) trước khi log, định danh thiết bị `sqb_web_device_id`, exponential backoff + jitter |
| **Legacy Compatibility (Frozen)** | `cn.ts`, `utils.ts`, `line-browser.ts`, `index.ts` | Helper `cn()` cho Tailwind cũ, kiểm tra user-agent cũ, barrel `index.ts` chỉ giữ cho code legacy |

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Nhóm | Trạng thái hiện tại | Hướng chuyển đổi Pha 2 |
| :--- | :--- | :--- |
| `date.ts`, `currency.ts`, `formatters.ts`, `pii-masker.ts`, `device.ts`, `backoff-retry.ts`, `status.ts` | `[Active]` Thuần logic & format | Giữ nguyên; ưu tiên hoisted `Intl.DateTimeFormat` / `Intl.NumberFormat` ở module scope (`I18N-*`, `STD-TIME-*`) |
| `score-utils.ts` | `[Legacy -> Migrating]` Dùng `SEMANTIC_TOKEN_COLORS` từ `token-values.ts` | Khi migrate UI sang Mantine v9, trả về 5 vai trò ngữ nghĩa (`brand`, `success`, `warning`, `danger`, `neutral`) thay cho mã màu runtime |
| `cn.ts`, `utils.ts`, `line-browser.ts`, `index.ts` | `[Legacy - Frozen]` Phục vụ vùng Tailwind/legacy cũ | Cấm dùng `cn()`, `line-browser.ts` hoặc import `@/utils` trong code Mantine v9 mới; thay styling bằng `*.module.css` + `mod={{ ... }}` |

---

## 3. Quy tắc trọng tâm

- **Cấm import qua barrel `@/utils` (`NO_BARREL_IMPORT_UTILS`):** Không thêm consumer mới cho `src/utils/index.ts`. Luôn import trực tiếp từ từng file đích danh (`@/utils/date`, `@/utils/pii-masker`, `@/utils/currency`) để bảo vệ tree-shaking.
- **Thuần túy & bất biến (`Pure Functions`):** Không giữ state `let` toàn cục trong module tiện ích, không mutate mảng/object đầu vào (`sort`, `splice` -> dùng `toSorted`, `slice`, spread).
- **Khóa cứng múi giờ `Asia/Ho_Chi_Minh` (UTC+7):** Mọi xử lý ngày tháng hiển thị dùng `src/utils/date.ts` hoặc hoisted `Intl.DateTimeFormat` với `timeZone: 'Asia/Ho_Chi_Minh'` (`STD-TIME-001..002`).
- **Ngừng sử dụng `cn.ts`, `utils.ts` và `line-browser.ts` trên Mantine v9:** Mantine v9 dùng CSS Modules + `mod` props thay cho `cn()`; `line-browser.ts` là helper legacy không thuộc luồng nghiệp vụ SQB HUST.
- **An toàn giá trị biên:** Mọi formatter/helper phải xử lý an toàn `null`, `undefined`, `NaN`, chuỗi rỗng và có unit test Vitest đi kèm.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [Coding Standards (`STD-*`)](../../docs/01-foundations/coding-standards.md)
- [Internationalization & Timezone (`I18N-*`)](../../docs/04-performance-and-ops/internationalization.md)
- [Observability & PII Masking (`OBS-*`)](../../docs/04-performance-and-ops/observability-and-telemetry.md)
