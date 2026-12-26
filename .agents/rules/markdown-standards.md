# SQB HUST Markdown Documentation & Link Architecture Standards

> **Tiêu chuẩn Kỹ thuật Tài liệu Markdown & Cấu trúc Đường dẫn SQB HUST (`@sqb/frontend`)**  
> **Phiên bản:** 2.0 (Clean Normative Standard)  
> **Phạm vi áp dụng:** Toàn bộ lập trình viên, AI Agents và công cụ kiểm toán khi tạo mới, biên tập hoặc rà soát các tệp Markdown (`.md`) trong kho lưu trữ SQB HUST Frontend.

---

## 1. Quy Tắc Bắt Buộc: Chỉ Dùng Đường Dẫn Tương Đối (Relative Paths)

### 1.1 Danh mục CẤM tuyệt đối trong tệp `.md` đã commit

- `ERROR` — URI tệp cục bộ: `file:///...`, `file://c:/...`
- `ERROR` — Đường dẫn ổ đĩa Windows: `C:\Users\...`, `c:/Users/...`, `D:\...`
- `ERROR` — Đường dẫn thư mục gốc người dùng Unix/macOS: `/home/...`, `/Users/...`, `/root/...`
- `ERROR` — Link rỗng `[]()` hoặc link trỏ tới tệp / neo tiêu đề (`#heading-slug`) không tồn tại.

### 1.2 Quy chuẩn tính đường dẫn tương đối

Mọi liên kết tới tệp mã nguồn hoặc tài liệu phải tính **tương đối từ vị trí tệp Markdown hiện tại**:

| Vị trí tệp Markdown | Tệp đích cần trỏ tới | Cách viết ĐÚNG (Relative Path) |
| :--- | :--- | :--- |
| `AGENTS.md` | `docs/README.md` | `` `[docs/README.md](./docs/README.md)` `` |
| `docs/README.md` | `docs/01-foundations/architecture-and-structure.md` | `` `[Architecture](./01-foundations/architecture-and-structure.md)` `` |
| `docs/01-foundations/coding-standards.md` | `docs/QUICK_REFERENCE.md` | `` `[Quick Reference](../QUICK_REFERENCE.md)` `` |
| `src/components/README.md` | `docs/02-ui-and-design-system/component-patterns.md` | `` `[Component Patterns](../../docs/02-ui-and-design-system/component-patterns.md)` `` |
| `.agents/skills/sqb-frontend-conventions/SKILL.md` | `docs/mantine/README.md` | `` `[Mantine Guide](../../../docs/mantine/README.md)` `` |

---

## 2. Chính Sách Zero Raw-Icon & Clean Normative Code Blocks

1. **Zero Raw Unicode Emojis**: Cấm sử dụng biểu tượng Unicode thô trong toàn bộ tài liệu Markdown của kho lưu trữ. Sử dụng nhãn kỹ thuật rõ ràng: `ERROR`, `WARN`, `PASS`, `FAIL`, `NOTE`, `ROADMAP`, `// Incorrect:`, `// Correct:`.
2. **Khai báo ngôn ngữ cho Code Fence**: Mọi khối mã phải gắn thẻ ngôn ngữ tường minh (`ts`, `tsx`, `css`, `bash`, `json`, `mermaid`, `markdown`, `text`).
3. **Clean Normative Code Blocks**: Mọi đoạn mã dương tính trong `docs/` và `docs/mantine/` phải tự chứa (chỉ cho phép alias `@/theme` và `@test-utils`), đạt 100% quy chuẩn Mantine v9 Zero-Hex qua `analyzeSource()` (`scripts/check-ui-rules.mjs`). Các khối minh họa lỗi bắt buộc mở đầu bằng `// Incorrect:` hoặc `// Anti-Pattern:`.
4. **Mục lục khớp GFM Heading Slugs**: Mọi liên kết `#slug` trong `## MỤC LỤC` phải khớp chính xác với tiêu đề tương ứng hoặc thẻ `<a id="...">`.

---

## 3. Quy Chuẩn Cú Pháp Biểu Đồ Mermaid An Toàn

1. Luôn khai báo loại biểu đồ hợp lệ (`flowchart`, `graph`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `mindmap`, `xychart-beta`).
2. Luôn bọc nhãn node trong `"..."` khi chứa ngoặc đơn `()`, ngoặc vuông `[]`, dấu phẩy `,`, dấu gạch đứng `|`, hoặc `<br/>`:
   - `// Incorrect:` `Start([Cần hiển thị lớp phủ (Overlay)?])`
   - `// Correct:` `Start(["Cần hiển thị lớp phủ (Overlay)?"])`
3. Luôn bọc nhãn cạnh `|...|` trong `|"..."|` khi có ngoặc đơn hoặc ký tự đặc biệt:
   - `// Incorrect:` `A -->|Panel trượt (Drawer)| B`
   - `// Correct:` `A -->|"Panel trượt (Drawer)"| B`

---

## 4. Tự Động Hóa Kiểm Toán Toàn Vẹn (`verify:docs`)

Chạy lệnh sau tại thư mục gốc trước khi kết thúc mọi thay đổi tài liệu:

```bash
npm run verify:docs
# Kiểm tra phạm vi cụ thể:
node scripts/verify-docs-integrity.mjs --files docs/mantine/ AGENTS.md
```

Script `scripts/verify-docs-integrity.mjs` sẽ báo `FAIL` (Exit Code 1) khi phát hiện đường dẫn tuyệt đối, emoji thô, cú pháp Mermaid lỗi, link/TOC hỏng, thuật ngữ kế thừa bị cấm, thiếu cấu trúc 6 phần, lệch ma trận 131 Rule IDs, hoặc code block vi phạm Mantine v9 Zero-Hex.
