# Styles & Design Tokens Architecture (`src/styles/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn mục tiêu:** Mantine UI v9 Zero-Hex (`brand: blue`) + 2-Tier CSS Modules

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/styles/` hiện quản lý stylesheet toàn cục và hệ thống Design Tokens 2 tầng của vùng legacy, đồng thời là nơi chứa cấu hình `@layer` và Shared CSS Modules khi triển khai Pha 2:

```text
src/styles/
├── globals.css              # Entry CSS toàn cục: Tailwind v4 + imports tokens/reset/portal/view-transitions/social-feed + button sweep legacy
├── reset.css                # Chuẩn hóa reset trình duyệt & font rendering
├── tokens.css               # Entry gom các file trong tokens/
├── theme.css                # Tailwind v4 @theme inline ánh xạ semantic tokens sang utility classes
├── portal.css               # Stylesheet cho Zone 2 portal (/messages, /settings, /notifications)
├── social-feed.css          # Stylesheet cho luồng social feed legacy
├── view-transitions.css     # Dual-track View Transitions API CSS rules
├── token-values.ts          # Runtime semantic color map cho JS/SVG/Canvas legacy
├── tokens/
│   ├── primitive.css        # Layer 1: Bảng màu vật lý thô (HEX)
│   ├── semantic.css         # Layer 2: Biến ngữ nghĩa (:root & [data-theme='light'])
│   ├── non-color.css        # Kích thước, radius, shadow, duration, z-index
│   ├── compat.css           # Lớp tương thích ngược cho 42 biến legacy --rogym-*
│   ├── shadcn.css           # Bridge biến cho Radix / shadcn legacy
│   └── contrast-pairs.json  # Dữ liệu kiểm toán 26 cặp tương phản WCAG AA
└── __tests__/               # semantic-tokens.test.ts, token-computed-snapshot.test.ts, token-values.test.ts, token-test-helpers.ts, __snapshots__/
```

---

## 2. Trạng thái chuyển đổi Legacy -> Mantine v9 Zero-Hex

| Thành phần | Trạng thái hiện tại | Chuẩn mục tiêu Pha 2 |
| :--- | :--- | :--- |
| Global CSS & Cascade | `[Legacy]` `@import "tailwindcss";` + unlayered `button` sweep | Bổ sung `@layer mantine, components;` và `@mantine/*/styles.layer.css` ở đầu `globals.css`; thêm `:not(.mantine-UnstyledButton-root)` vào rule `button` legacy |
| Theme & PostCSS | `[Target - Pha 2]` Chưa tạo `src/theme.ts`, `postcss.config.mjs`, `.stylelintrc.json` | Khai báo `src/theme.ts` (`brand: blue`, 5 vai trò ngữ nghĩa, font `Be Vietnam Pro`) + `postcss-preset-mantine` + `postcss-simple-vars` |
| 2-Tier CSS Modules | `[Target - Pha 2]` Chưa có `src/styles/*.module.css` | Tier 1 (`layout.module.css`, `surfaces.module.css`, `interactions.module.css`, `typography.module.css`) -> Tier 2 (`src/components/<domain>/<domain>.module.css`) |
| Legacy `--rogym-*` & `tokens/` | `[Legacy - Frozen]` Bảo toàn cho màn hình chưa migrate | Chỉ giữ cho vùng legacy; cấm dùng `--rogym-*`, `--app-*`, `token-values.ts` hoặc `tokens/compat.css` trong file Mantine v9 mới |

### Ranh giới 2 bộ kiểm toán tĩnh (Two-Linter Boundary)

| Công cụ (`package.json`) | Phạm vi áp dụng | Vai trò kiểm soát |
| :--- | :--- | :--- |
| `npm run ui:lint` + `npm run stylelint` | `src/theme.ts`, `src/styles/*.module.css`, file Mantine mới/migrate | Ép 100% Zero-Hex, 0 raw HTML, 0 Tailwind/CVA/`cn()`, 0 hardcode `px` |
| `npm run audit:strict` + `npm run audit:contrast` | Toàn bộ 64 luật kiến trúc, vùng legacy + baseline, `contrast-pairs.json` | Ngăn hồi quy vùng legacy `--rogym-*` và giữ chuẩn kiến trúc chung |

---

## 3. Quy tắc trọng tâm

- **Zero-Hex & Semantic-Only tuyệt đối (`SEM-TOKEN-001..008`):** Trong code Mantine v9 và `*.module.css`, cấm HEX (`#...`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `colorsTuple()`, `virtualColor()`, shade số đơn lẻ (`brand.6`, `--mantine-color-gray-0`), màu vật lý (`blue`, `teal`, `red`, `gray`, `white`, `black`, `dark`). Ngoại lệ duy nhất cho bề mặt lồng nhau tinh tế trong `surfaces.module.css`: `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))`.
- **Chỉ dùng 5 vai trò ngữ nghĩa + `c="dimmed"`:** `brand` (`blue`), `success` (`green`), `warning` (`yellow`), `danger` (`red`), `neutral` (`gray`), cấu hình tập trung tại `src/theme.ts`.
- **Thứ bậc Styling 3 tầng & Zero hardcode `px`:** Ưu tiên Style Props -> `*.module.css` (dùng `--mantine-spacing-*`, `--mantine-font-size-*`, `--mantine-radius-*`, PostCSS `rem()`/`em()`) -> Styles API (`classNames`/`styles`). Chỉ cho phép `1px` cho hairline border trong `*.module.css` hoặc kích thước media cố định.
- **2-Tier CSS Modules & State selectors:** Dùng lại Shared CSS Modules (Tier 1) trước khi tạo file mới; domain `*.module.css` (Tier 2) đặt cùng thư mục domain và không import chéo domain khác; gắn trạng thái bằng `mod={{ active, selected }}` + `&[data-*]` thay cho `style={{...}}`.
- **Bảo toàn tầng cascade khi migrate:** Luôn giữ `@layer mantine, components;` ở đỉnh `src/styles/globals.css` khi kích hoạt Mantine để tránh Tailwind hoặc reset legacy ghi đè lên Mantine styles.

---

## 4. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [Strict Rules & Zero-Hex Styling (Mantine)](../../docs/mantine/01-strict-rules-and-styling.md)
- [Setup, Forms & Hooks Guide (PostCSS & Theme)](../../docs/mantine/02-setup-forms-hooks-guide.md)
- [Testing & Tooling (`ui:lint`, `stylelint`, `audit:strict`)](../../docs/mantine/03-testing-and-tooling.md)
- [Design System & Styling (`SEM-*`)](../../docs/02-ui-and-design-system/design-system-and-styling.md)
- [View Transitions & Motion (`MOTION-*`)](../../docs/02-ui-and-design-system/view-transitions-and-motion.md)
- [Responsive & Touch UX (`MOB-*`)](../../docs/02-ui-and-design-system/responsive-and-touch-ux.md)
