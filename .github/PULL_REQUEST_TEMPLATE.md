<!--
Vui lòng điền đầy đủ các mục bên dưới trước khi mở Pull Request.
Tiêu đề PR tuân thủ Conventional Commits, ví dụ:
  feat(practice): bổ sung màn hình luyện tập câu hỏi theo môn học
  fix(chat): sửa lỗi đồng bộ tin nhắn STOMP khi mất kết nối
  docs: cập nhật quy chuẩn Mantine v9 và kiến trúc 4 miền
  ci: bổ sung bước kiểm toán ui:lint và verify:docs
-->

## Mô tả

<!-- Mô tả ngắn gọn thay đổi trong PR và lý do kỹ thuật. -->

## Issue liên quan

- Closes #

## Loại thay đổi

- [ ] Bug fix (sửa lỗi, không phá vỡ tương thích)
- [ ] Feature (thêm tính năng mới)
- [ ] Breaking change (thay đổi phá vỡ tương thích ngược)
- [ ] Documentation (chỉ cập nhật tài liệu)
- [ ] Refactor / Migration (chuyển đổi legacy sang Mantine v9, không đổi hành vi)
- [ ] Performance (tối ưu hiệu năng / Core Web Vitals)
- [ ] Test (bổ sung hoặc sửa unit / E2E test)
- [ ] Chore / CI (build, cấu hình, script kiểm toán)

## Khu vực ảnh hưởng

- [ ] `src/` (React 19 + Vite 5 + Mantine v9 / legacy UI)
- [ ] `docs/` (Hệ thống quy chuẩn 4 miền & `docs/mantine/`)
- [ ] `scripts/` (`check-ui-rules.mjs`, `verify-docs-integrity.mjs`, `audit/`)
- [ ] `.agents/` (Skills & Markdown rules)
- [ ] `.github/` (CI / Templates)

## Checklist Definition of Done (12 Tiêu Chí SQB HUST v9.0)

- [ ] Type safety: `npm run type-check` đạt Exit 0, không dùng `any` / `as unknown as`.
- [ ] Mantine-First: Code mới/migrate đạt 0 raw HTML, 0 non-semantic `onClick`, 0 Tailwind/CVA/`cn()`.
- [ ] Zero-Hex Styling: 100% dùng 5 vai trò ngữ nghĩa (`brand`, `success`, `warning`, `danger`, `neutral`), `c="dimmed"`, CSS Modules + `rem()`.
- [ ] Forms & Zod v4: Form mới dùng `@mantine/form` (`uncontrolled`) + `schemaResolver` + `<Box component="form" noValidate>`.
- [ ] State & Realtime: Không fetch trong `useEffect`; dùng TanStack Query v5 (`queryKeys`) + `AbortSignal` + đồng bộ STOMP vào `QueryClient`.
- [ ] i18n & Time: Dùng `useTranslation()` (`vi`/`ja`), 0 chuỗi UI cứng; định dạng ngày giờ UTC+7 (`Asia/Ho_Chi_Minh`).
- [ ] Accessibility: Đủ `aria-label`, heading tuyến tính, touch target `rem(44px)`, và `jest-axe` 0 vi phạm.
- [ ] Testing: Unit test mới dùng `@test-utils`; `npm test` pass 100%.
- [ ] Static UI & CSS Gate: `npm run lint`, `npm run stylelint`, `npm run ui:lint`, `npm run audit:strict` đều Exit 0.
- [ ] Docs Gate: `npm run verify:docs` đạt 0 errors, 0 warnings (khi đụng tài liệu).
- [ ] Build Gate: `npm run build` thành công không lỗi.
- [ ] Security & Hygiene: Không commit `.env`, secrets, `console.log`, hay file build (`dist/`, `node_modules/`).

## Ghi chú dành cho Reviewer

<!-- Lưu ý đặc biệt, vùng cần review kỹ, hoặc trade-off kỹ thuật. -->
