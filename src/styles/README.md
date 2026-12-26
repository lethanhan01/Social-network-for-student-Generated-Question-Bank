# Styles & CSS Modules Architecture (`src/styles/`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`) | **Chuẩn đang áp dụng:** Mantine UI v9 Zero-Hex (`brand: blue`) + 2-Tier CSS Modules

---

## 1. Vai trò & cấu trúc thư mục thực tế

`src/styles/` chỉ giữ stylesheet entrypoint tối giản của Mantine UI v9 và 4 Shared CSS Modules (Tier 1) dùng chung cho toàn bộ ứng dụng:

```text
src/styles/
├── globals.css              # Entry CSS toàn cục: @layer mantine, components + 4 @mantine/*/styles.layer.css
├── layout.module.css        # Tier 1: Shell, workspace, master-detail, panel/drawer flex helpers
├── surfaces.module.css      # Tier 1: subtleSurface (light-dark gray-0/dark-6), bodySurface, borders, stickyPanel
├── interactions.module.css  # Tier 1: focusRing, interactiveCard, selectableCard, optionCard, hoverRow
└── typography.module.css    # Tier 1: tabularNums, preLine, preWrap, srOnly
```

---

## 2. Quy tắc trọng tâm

- **Zero-Hex & Semantic-Only tuyệt đối (`SEM-TOKEN-001..008`):** Trong toàn bộ `src/` và `*.module.css`, cấm HEX (`#...`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `colorsTuple()`, `virtualColor()`, shade số đơn lẻ (`brand.6`, `--mantine-color-gray-0`), màu vật lý (`blue`, `teal`, `red`, `gray`, `white`, `black`, `dark`). Ngoại lệ duy nhất cho bề mặt lồng nhau tinh tế trong `surfaces.module.css`: `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))`.
- **Chỉ dùng 5 vai trò ngữ nghĩa + `c="dimmed"`:** `brand` (`blue`), `success` (`green`), `warning` (`yellow`), `danger` (`red`), `neutral` (`gray`), cấu hình tập trung tại `src/theme.ts`.
- **Thứ bậc Styling 3 tầng & Zero hardcode `px`:** Ưu tiên Style Props -> `*.module.css` (dùng `--mantine-spacing-*`, `--mantine-font-size-*`, `--mantine-radius-*`, PostCSS `rem()`/`em()`) -> Styles API (`classNames`/`styles`). Chỉ cho phép `1px` cho hairline border trong `*.module.css` hoặc kích thước media cố định.
- **2-Tier CSS Modules & State selectors:** Tái sử dụng Tier 1 trước khi tạo file mới; domain `*.module.css` (Tier 2) đặt cùng thư mục domain và không import chéo domain khác; gắn trạng thái bằng `mod={{ active, selected }}` + `&[data-*]` thay cho `style={{...}}`.

---

## 3. Liên kết SSOT

- [Master Hub Tài liệu Frontend](../../docs/README.md)
- [Quick Reference & Ma trận 131 Rule IDs](../../docs/QUICK_REFERENCE.md)
- [Cẩm nang thực chiến Mantine v9](../../docs/mantine/README.md)
- [Strict Rules & Zero-Hex Styling (Mantine)](../../docs/mantine/01-strict-rules-and-styling.md)
- [Setup, Forms & Hooks Guide (PostCSS & Theme)](../../docs/mantine/02-setup-forms-hooks-guide.md)
- [Testing & Tooling (`ui:lint`, `stylelint`, `audit:strict`)](../../docs/mantine/03-testing-and-tooling.md)
- [Design System & Styling (`SEM-*`)](../../docs/02-ui-and-design-system/design-system-and-styling.md)
- [Responsive & Touch UX (`MOB-*`)](../../docs/02-ui-and-design-system/responsive-and-touch-ux.md)
