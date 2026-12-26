# Social-network-for-student-Generated-Question-Bank

Đây là Frontend của dự án Hệ Thống Mạng Xã Hội Học Tập & Ngân Hàng Đề Thi — **SQB HUST (`@sqb/frontend`)**.

Backend đã được nghiên cứu và phát triển xong. Repo này chỉ chứa Frontend của dự án.

- Link Swagger: https://hieudv.id.vn/api/v1/swagger-ui/index.html
- Backend URL: https://hieudv.id.vn/api/v1/

## Tech Stack

- **SPA Core (`[Active]`):** Vite 5, React 19, TypeScript 5.4, React Router v6, TanStack Query v5, TanStack Virtual, Zod v4, Zustand (`authStore`), Axios, STOMP WebSocket (`@stomp/stompjs`), `react-i18next` (`vi`, `ja`), DOMPurify.
- **UI & Styling Standard:** Mantine UI v9 Zero-Hex Semantic-Only (`brand: blue`, 2-Tier CSS Modules, PostCSS, Stylelint), đồng tồn tại theo lộ trình Boy Scout với vùng legacy Tailwind v4 / Radix UI.
- **Testing & QA:** Vitest 2.1, React Testing Library (`@test-utils`), `jest-axe`, Playwright E2E, `ui:lint`, `audit:strict`, `verify:docs`.

## Quickstart & Verification Scripts

```bash
npm install
npm run dev           # Khởi chạy Vite dev server tại http://localhost:5173
npm run type-check    # Kiểm tra TypeScript strict
npm run lint          # Kiểm tra ESLint
npm run ui:lint       # Kiểm toán Mantine v9 Zero-Hex
npm run stylelint     # Kiểm toán CSS Modules Zero-Hex
npm run audit:strict  # Kiểm toán 64 luật kiến trúc & baseline legacy
npm run verify:docs   # Kiểm toán toàn vẹn hệ thống tài liệu (14 cổng)
npm test              # Chạy Vitest unit & docs integrity tests
npm run build         # Build production bundle
```

## Hệ Thống Tài Liệu Kiến Trúc

| Tài liệu | Mục đích |
| :--- | :--- |
| [Bộ luật AI Agents (`AGENTS.md`)](./AGENTS.md) | 6 mục quy chuẩn bắt buộc, lookup protocol và bảng ánh xạ skills |
| [Master Hub (`docs/README.md`)](./docs/README.md) | Sitemap 16 chuyên đề theo 4 miền kiến trúc và 4 lộ trình đọc theo vai trò |
| [Quick Reference (`docs/QUICK_REFERENCE.md`)](./docs/QUICK_REFERENCE.md) | Sổ tay 15 phút, 12 tiêu chí DoD PR, 4 Cheat-Recipes và Ma trận 131 Rule IDs |
| [Cẩm nang Mantine v9 (`docs/mantine/README.md`)](./docs/mantine/README.md) | Tra cứu nhanh Mantine v9 cho Vite 5, Forms/Hooks, TanStack Query + STOMP và Templates |
| [Executive Portal (`FRONTEND_CONVENTIONS.md`)](./FRONTEND_CONVENTIONS.md) | Tổng quan 4 trụ cột kỹ thuật và lộ trình chuyển đổi Legacy sang Mantine v9 |

## Tài khoản được cung cấp

- student:

```text
student_1
user:       an.lt235631@sis.hust.edu.vn
password:   20235631

student_2
user:       Anh.BT235635@sis.hust.edu.vn
password:   20235635

student_3
user:       Loc.ns235766@sis.hust.edu.vn
password:   20235766

student_4
user:       tiep.nm235845@sis.hust.edu.vn
password:   20235845

student_5
user:       kien.nt235759@sis.hust.edu.vn
password:   20235759
```

- teacher:

```text
teacher_1:
user:      giangvientest01@mail.com
password:  Hust@123456

teacher_2:
user:      giangvientest02@mail.com
password:  Hust@123456

teacher_3:
user:      giangvientest03@mail.com
password:  Hust@123456

teacher_4:
user:      giangvientest04@mail.com
password:  Hust@123456

teacher_5:
user:      giangvientest05@mail.com
password:  Hust@123456
```
