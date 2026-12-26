# Chuyên Đề 06: Hệ Thống Thiết Kế Ngữ Nghĩa, Zero-Hex Styling & Governance (`SEM-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Quy tắc UI chặt chẽ (`docs/mantine/01`)](../mantine/01-strict-rules-and-styling.md) | [Setup Theme & CSS Layers (`docs/mantine/02`)](../mantine/02-setup-forms-hooks-guide.md) | [Component Patterns](./component-patterns.md) | [Accessibility (`A11Y-*`)](./accessibility.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **toàn bộ 19 mã quy chuẩn `SEM-*`** (`SEM-HTML-001..003`, `SEM-TOKEN-001..009`, `SEM-PROPS-001..005`, `SEM-GOV-001..002`), bao gồm kiến trúc Styling 3 bậc Zero-Hex, 2-Tier CSS Modules, CSS Cascade Layers, 3 Enterprise Layout Archetypes (adapted từ `ui.mantine.dev`) và quy chế Governance.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Mantine v9 — Theme Object, CSS Variables & PostCSS Preset](https://mantine.dev/styles/postcss-preset/)
> - [Mantine v9 — Color Schemes & Vite Integration](https://mantine.dev/guides/vite/)
> - [Mantine UI — Application UI & Page Sections (`ui.mantine.dev`)](https://ui.mantine.dev/)
> - [MDN Web Docs — CSS Cascade Layers (`@layer`) & Container Queries (`@container`)](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)

---

## MỤC LỤC

1. [Triết Lý Zero-Hex Mantine-First & Kiến Trúc 5 Trụ Cột](#1-triết-lý-zero-hex-mantine-first-kiến-trúc-5-trụ-cột)
2. [Trụ Cột S1: Mantine-First Primitive Boundary (`SEM-HTML-001..003`)](#2-trụ-cột-s1-mantine-first-primitive-boundary-sem-html-001003)
3. [Trụ Cột S2: Zero-Hex Semantic Tokens, Styling 3 Bậc & CSS Layers (`SEM-TOKEN-001..009`)](#3-trụ-cột-s2-zero-hex-semantic-tokens-styling-3-bậc-css-layers-sem-token-001009)
4. [Trụ Cột S3: Mantine Props, Styles API & Quy Trình `ui.mantine.dev` (`SEM-PROPS-001..005`)](#4-trụ-cột-s3-mantine-props-styles-api-quy-trình-uimantinedev-sem-props-001005)
5. [Trụ Cột S4 & S5: Semantic Accessibility & Governance (`SEM-GOV-001..002`)](#5-trụ-cột-s4-s5-semantic-accessibility-governance-sem-gov-001002)
6. [3 Enterprise Layout Archetypes (Adapted Từ `ui.mantine.dev`)](#6-3-enterprise-layout-archetypes-adapted-từ-uimantinedev)
7. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#7-bảng-đối-chiếu-anti-pattern-vs-best-practice)
8. [Ánh Xạ Tooling Kiểm Toán CI](#8-ánh-xạ-tooling-kiểm-toán-ci)
9. [Checklist Định Lượng PR Review Gate (12 Tiêu Chí)](#9-checklist-định-lượng-pr-review-gate-12-tiêu-chí)

---

## 1. Triết Lý Zero-Hex Mantine-First & Kiến Trúc 5 Trụ Cột

Hệ thống thiết kế của **SQB HUST** loại bỏ gánh nặng duy trì bảng màu thủ công và các framework CSS cạnh tranh. Toàn bộ giao diện mới và đã migrate dựa trên **1 nguồn chân lý duy nhất `src/theme.ts`** (Zero-Hex, ánh xạ 5 vai trò ngữ nghĩa trực tiếp từ `DEFAULT_THEME.colors` của Mantine v9, font `Be Vietnam Pro`) và tuân theo **thứ tự ưu tiên Styling 3 bậc**:

1. **Bậc 1 — Mantine Style Props:** Cho spacing, màu ngữ nghĩa, typography, kích thước (`p="md"`, `gap="sm"`, `c="dimmed"`, `w={{ base: '100%', sm: '50%' }}`).
2. **Bậc 2 — 2-Tier CSS Modules (`*.module.css`) + `postcss-preset-mantine`:** Cho hover (`@mixin hover`), trạng thái `mod` (`&[data-active]`), `:focus-visible`, `@container` queries, đơn vị `rem()`/`em()`, và `$mantine-breakpoint-xs..xl`.
3. **Bậc 3 — Mantine Styles API (`classNames`, `styles`, `vars`):** Khi cần tùy biến phần tử con bên trong component Mantine.

```mermaid
flowchart TD
    THEME["src/theme.ts (Zero-Hex, Be Vietnam Pro)<br/>brand=blue / success=green / warning=yellow / danger=red / neutral=gray"] --> S1["S1: SEM-HTML-001..003<br/>Mantine-First & Semantic Landmarks"]
    THEME --> S2["S2: SEM-TOKEN-001..009<br/>Zero-Hex Tokens, 2-Tier CSS Modules, Zero-FOUC"]
    THEME --> S3["S3: SEM-PROPS-001..005<br/>Styles API, mod, ui.mantine.dev 4-Step"]
    THEME --> S4["S4: Accessibility SSOT<br/>Dẫn chiếu thẳng A11Y-001..012"]
    THEME --> S5["S5: SEM-GOV-001..002<br/>Time-bound Exemptions & Storybook Target"]
```

### Kiến trúc CSS Cascade Layers & Color Scheme Trên Vite 5 SPA

Trong giai đoạn chuyển tiếp Boy Scout từ legacy Tailwind/Radix sang Mantine v9, tầng CSS và chế độ màu được cô lập rõ ràng:

```mermaid
flowchart LR
    L1["@layer mantine<br/>(@mantine/*/styles.layer.css)"] --> L2["@layer components<br/>(2-Tier CSS Modules *.module.css)"]
    INIT["index.html init script<br/>(Zero-FOUC trước React mount)"] --> MP["MantineProvider<br/>(defaultColorScheme=auto)"]
    TOGGLE["ColorSchemeToggle<br/>(useMantineColorScheme)"] --> MP
```

- `src/styles/globals.css` đặt `@layer mantine, components;` và các tệp `@mantine/*/styles.layer.css` ở đầu tệp; giữ bộ lọc `:not(.mantine-UnstyledButton-root)` trên quy tắc nút legacy chưa bọc layer để tránh ghi đè style Mantine.
- `MantineProvider defaultColorScheme="auto"` kết hợp `useMantineColorScheme()` thay thế hoàn toàn `themeStore` legacy (`rogym-theme`).

---

## 2. Trụ Cột S1: Mantine-First Primitive Boundary (`SEM-HTML-001..003`)

<a id="sem-html-001"></a>

### 2.1. `SEM-HTML-001` — Cấm Thẻ HTML Tương Tác & Nội Dung Thô (`ERROR` · `[Active]`)

Tuyệt đối cấm viết `<button>`, `<a>`, `<form>`, `<input>`, `<select>`, `<textarea>`, `<p>`, `<h1>`–`<h6>`, `<ul>`/`<ol>`/`<li>`, `<table>`, `<hr>`, `<img>`, và inline `<svg>` trong JSX của file Mantine mới/migrate. Import trực tiếp thành phần tương đương từ `@mantine/core` và `@tabler/icons-react`. _(Xem bảng thay thế 1-1 đầy đủ tại [Quy tắc UI chặt chẽ (`docs/mantine/01`)](../mantine/01-strict-rules-and-styling.md).)_

<a id="sem-html-002"></a>

### 2.2. `SEM-HTML-002` — Cấm Container Phi Ngữ Nghĩa Thô & Bảo Toàn Landmarks (`ERROR` · `[Active]`)

Không viết `<div>`, `<span>` trực tiếp trong JSX; dùng `Box`, `Stack`, `Group`, `Flex`, `Center`, `Container`, `Paper`, `Text span`. Bảo toàn cấu trúc ngữ nghĩa HTML5 bằng `AppShell.Header`/`Navbar`/`Main`/`Footer` hoặc `<Box component="main"|"nav"|"section"|"article"|"aside">`.

<a id="sem-html-003"></a>

### 2.3. `SEM-HTML-003` — Cấm Non-Semantic `onClick` (`ERROR` · `[Active]`)

Tuyệt đối không gắn `onClick` lên `<Box>`, `<Paper>`, `<Card>`, hoặc `<Text>`:

- Hành động tại chỗ → dùng `<Button>`, `<ActionIcon aria-label="...">`, hoặc `<UnstyledButton>`.
- Điều hướng URL → dùng `<Anchor component={Link} to="...">`, `<NavLink component={Link} to="...">`, hoặc `<Button component={Link} to="...">` từ `react-router-dom`.

---

## 3. Trụ Cột S2: Zero-Hex Semantic Tokens, Styling 3 Bậc & CSS Layers (`SEM-TOKEN-001..009`)

<a id="sem-token-001"></a>

### 3.1. `SEM-TOKEN-001` — Zero-Hex & Semantic Alias Duy Nhất Tại `src/theme.ts` (`ERROR` · `[Active]`)

Cấm tuyệt đối mã màu HEX (`#...`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `virtualColor()`, `colorsTuple()`, mảng `MantineColorsTuple` tự định nghĩa, biến `--rogym-*`/`--app-*`, và shade số đứng đơn lẻ (`brand.6`, `--mantine-color-gray-0`) trong mọi file Mantine v9. Chỉ đăng ký duy nhất 5 vai trò ngữ nghĩa qua `DEFAULT_THEME.colors` và font `Be Vietnam Pro` trong `src/theme.ts`:

- `brand`: `DEFAULT_THEME.colors.blue` (`primaryColor: 'brand'`)
- `success`: `DEFAULT_THEME.colors.green`
- `warning`: `DEFAULT_THEME.colors.yellow`
- `danger`: `DEFAULT_THEME.colors.red`
- `neutral`: `DEFAULT_THEME.colors.gray`

<a id="sem-token-002"></a>

### 3.2. `SEM-TOKEN-002` — Chỉ Dùng 5 Vai Trò Ngữ Nghĩa & `dimmed` Trong JSX (`ERROR` · `[Active]`)

Trên props `color` và `c` trong JSX, chỉ được phép dùng: `brand`, `success`, `warning`, `danger`, `neutral`, và `c="dimmed"` (cộng `currentColor`/`inherit`). Chặn hoàn toàn tên màu vật lý (`blue`, `teal`, `yellow`, `red`, `gray`, `green`, `orange`, `white`, `black`, `dark`...).

<a id="sem-token-003"></a>

### 3.3. `SEM-TOKEN-003` — Cấm `bd=`, `bdrs=`, và Inline `style={{...}}` (`ERROR` · `[Active]`)

Không truyền border shorthand `bd="1px solid ..."`, `bdrs="..."` hay inline `style={{...}}` trong JSX. Dùng `<Paper withBorder radius="md">`, `<Card>`, `<Table.ScrollContainer>`, và 2-Tier CSS Modules (`src/styles/*.module.css` hoặc domain `*.module.css`).

<a id="sem-token-004"></a>

### 3.4. `SEM-TOKEN-004` — CSS Variables Ngữ Nghĩa Mặc Định Mantine (`ERROR` · `[Active]`)

Trong `*.module.css`, chỉ dùng các biến ngữ nghĩa tự thích ứng Light/Dark của Mantine (`--mantine-color-body`, `--mantine-color-default`, `--mantine-color-default-hover`, `--mantine-color-default-border`, `--mantine-color-text`, `--mantine-color-dimmed`, `--mantine-primary-color-*`, `--mantine-color-(brand|success|warning|danger|neutral)-(filled|light|outline|contrast)`).

- **Ngoại lệ duy nhất cho bề mặt phụ lồng nhau (Nested Subtle Surface) tại `src/styles/surfaces.module.css`:** `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))`.

<a id="sem-token-005"></a>

### 3.5. `SEM-TOKEN-005` — Kiến Trúc CSS Modules 2 Tầng (`src/styles/` → Domain `*.module.css`) & Container Queries (`WARN` · `[Active]`)

Tổ chức CSS Modules theo 2 tầng (Rule of Three):

- **Tầng 1 (Shared CSS Modules trong `src/styles/`):** Tái sử dụng 4 module dùng chung (`layout.module.css`, `surfaces.module.css`, `interactions.module.css`, `typography.module.css`) cho pattern dùng chéo nhiều domain.
- **Tầng 2 (Domain CSS Modules):** Đặt style đặc thù nghiệp vụ (`@mixin hover`, `&[data-*]`, `@container` queries) trong `src/components/<domain>/<domain>.module.css` với prefix theo widget; không import chéo `*.module.css` giữa các domain không liên quan.

```css
/* Incorrect: Hardcode hex, px spacing và biến vật lý đứng đơn lẻ
.badCard {
  background-color: #f8fafc;
  padding: 16px;
  border-radius: 8px;
}
*/

/* Correct: CSS Module Zero-Hex + @container Query + light-dark duy nhất */
.container {
  container-type: inline-size;
}

.card {
  background-color: light-dark(
    var(--mantine-color-gray-0),
    var(--mantine-color-dark-6)
  );
  border: 1px solid var(--mantine-color-default-border);
  border-radius: var(--mantine-radius-md);
  padding: var(--mantine-spacing-md);
  transition: border-color 150ms ease;

  @mixin hover {
    background-color: var(--mantine-color-default-hover);
  }

  &[data-active] {
    background-color: var(--mantine-primary-color-light);
    border-color: var(--mantine-primary-color-filled);
  }
}

@container (min-width: 30rem) {
  .card {
    padding: var(--mantine-spacing-lg);
  }
}
```

<a id="sem-token-006"></a>

### 3.6. `SEM-TOKEN-006` — Cấm Cài Đặt Framework Styling Cạnh Tranh (`ERROR` · `[Active]`)

Không viết Tailwind CSS, `class-variance-authority` (`cva()`), `cn()`, `styled-components`, hay Emotion trên code UI Mantine v9 mới/migrate. Áp dụng Boy Scout migration khi sửa màn hình legacy; biến `--rogym-*` chỉ tồn tại tạm thời cho file chưa migrate.

<a id="sem-token-007"></a>

### 3.7. `SEM-TOKEN-007` — Thích Ứng Light/Dark Không Chớp Trắng (Zero-FOUC) Trên Vite SPA (`ERROR` · `[Active]`)

Trên Vite 5 SPA, chống chớp trắng (Zero-FOUC) được thực hiện bằng **inline blocking script trong `index.html`** chạy đồng bộ trước khi bundle React mount (đọc khóa màu lưu trữ hoặc `prefers-color-scheme` để thiết lập `data-mantine-color-scheme` và `document.documentElement.style.colorScheme`), kết hợp `<MantineProvider theme={theme} defaultColorScheme="auto">` trong `src/main.tsx` và `useMantineColorScheme()` cho nút chuyển đổi. Cấm tự ghi đè màu tối bằng selector `.dark` thủ công trong `*.module.css`.

<a id="sem-token-008"></a>

### 3.8. `SEM-TOKEN-008` — Cấm Hardcode `px` Cho Typography, Spacing & Radius (`ERROR` · `[Active]`)

Dùng theme scale (`xs`–`xl`), `--mantine-spacing-*`, PostCSS `rem()`/`em()`, hoặc numeric props (`mt={24}`, `maw={600}`). Ngoại lệ duy nhất trong `*.module.css` là `1px` hairline border (`border: 1px solid var(--mantine-color-default-border);`) hoặc kích thước ảnh cố định.

<a id="sem-token-009"></a>

### 3.9. `SEM-TOKEN-009` — Thang Z-Index Chuẩn Mantine (`WARN` · `[Active]`)

Tuân thủ 4 tầng Z-Index mặc định của Mantine: `100` (`AppShell`), `200` (`Modal`/`Drawer`), `300` (`Popover`/`Combobox`/`Menu`), `400` (`Notification`/`LoadingOverlay`). Cấm gán tùy tiện `z-index: 9999`.

---

## 4. Trụ Cột S3: Mantine Props, Styles API & Quy Trình `ui.mantine.dev` (`SEM-PROPS-001..005`)

<a id="sem-props-001"></a>

### 4.1. `SEM-PROPS-001` — Tận Dụng Props & Styles API Chuẩn Mantine (`WARN` · `[Active]`)

Sử dụng hệ thống `variant` (`filled`, `light`, `outline`, `subtle`, `default`), `size`, `radius`, `color` ngữ nghĩa và Styles API (`classNames`, `styles`, `vars`) thay vì tạo lớp wrapper variant trùng lặp.

<a id="sem-props-002"></a>

### 4.2. `SEM-PROPS-002` — Custom Component Dựng Trên Mantine Primitives (`ERROR` · `[Active]`)

Khi Mantine chưa có widget nghiệp vụ đặc thù (như thẻ câu hỏi trắc nghiệm, thẻ bài đăng thảo luận, bong bóng chat STOMP), bắt buộc lắp ghép từ Mantine primitives (`Box`, `Paper`, `UnstyledButton`, `Stack`, `Group`, `createPolymorphicComponent`) để kế thừa toàn bộ theme tokens và color scheme.

<a id="sem-props-003"></a>

### 4.3. `SEM-PROPS-003` — Chuẩn `mod` Data-Attributes Cho Trạng Thái UI (`WARN` · `[Active]`)

Truyền trạng thái trực quan qua prop `mod={{ active, selected, error }}` kết hợp selector `&[data-active]` trong `*.module.css` thay vì ghép chuỗi `className` có điều kiện phức tạp.

<a id="sem-props-004"></a>

### 4.4. `SEM-PROPS-004` — Quy Trình 4 Bước Adapt Snippet `ui.mantine.dev` (`WARN` · `[Active]`)

Khi tham khảo UI block từ [`https://ui.mantine.dev/`](https://ui.mantine.dev/), bắt buộc thực hiện đủ 4 bước trước khi commit: (1) Kiểm tra dependency với `package.json` (dùng `@tabler/icons-react` và `Link` từ `react-router-dom`), (2) Thay toàn bộ raw HTML tag và non-semantic `onClick` sang Mantine component và bọc chuỗi hiển thị bằng `useTranslation()`, (3) Chuẩn hóa mọi đơn vị `px` sang `rem()` và màu về Zero-Hex Semantic-Only trong `*.module.css`, (4) Giữ cấu hình theme tập trung tại `src/theme.ts` (`brand: blue`, `Be Vietnam Pro`).

<a id="sem-props-005"></a>

### 4.5. `SEM-PROPS-005` — Cấm `key={index}`, Rò Rỉ `0` & Inline `<svg>` (`ERROR` · `[Active]`)

Danh sách động bắt buộc dùng ID ổn định cho `key`; điều kiện hiển thị số dùng ternary `? : null` ([`STD-VCL-001`](../01-foundations/coding-standards.md#std-vcl-001)); biểu tượng bắt buộc nhập từ `@tabler/icons-react` (`stroke={1.5}`), cấm nhúng inline `<svg>` thủ công.

---

## 5. Trụ Cột S4 & S5: Semantic Accessibility & Governance (`SEM-GOV-001..002`)

### Trụ cột S4 — Semantic Accessibility (Không nhân bản mã trùng)

Toàn bộ tiêu chuẩn khả năng tiếp cận (tương phản màu, touch target `rem(44px)`, landmarks, heading order, focus trapping, ARIA live regions, `jest-axe`) được quản trị tập trung tại nguồn chân lý duy nhất **`A11Y-001..012`** trong [Chuyên đề Accessibility (`./accessibility.md`)](./accessibility.md).

<a id="sem-gov-001"></a>

### 5.1. `SEM-GOV-001` — Chú Thích Ngoại Lệ Có Thời Hạn (`WARN` · `[Active]`)

Ngoại lệ kỹ thuật hiếm hoi (ví dụ DOM mount node cho canvas hoặc thư viện bên thứ ba) dùng `<Box ref={...} />` kèm chú thích đúng cú pháp mà cả `scripts/check-ui-rules.mjs` và `scripts/audit-conventions.mjs` kiểm tra:
`// rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD`.
CI chạy cờ `--strict-expiry` sẽ chặn merge nếu có ngoại lệ quá hạn `until`.

<a id="sem-gov-002"></a>

### 5.2. `SEM-GOV-002` — Storybook Living Catalog & A11y Visual Gate (`WARN` · `[Target]`)

Storybook (`@storybook/react-vite`) hiện nằm trong nhóm **Deferred `[Target]`** (chưa cài đặt trong `package.json`). Khi kích hoạt ở giai đoạn mở rộng:

- Mọi component tái sử dụng trong `src/components/<domain>/` đi kèm tệp `<ComponentName>.stories.tsx` chuẩn CSF 3.0 đặt cùng thư mục.
- Decorator `MantineProvider` đồng bộ toolbar Light/Dark & Reduced Motion cùng `@storybook/addon-a11y` bật `parameters: { a11y: { test: 'error' } }`.

---

## 6. 3 Enterprise Layout Archetypes (Adapted Từ `ui.mantine.dev`)

### Archetype 1: Workspace Shell + StatsGrid (`AppShell` + `SimpleGrid` + `Paper`)

Adapted 4 bước Zero-Hex từ mẫu `NavbarSimple` & `StatsGrid` trên `https://ui.mantine.dev/`:

```tsx
// Correct: Workspace shell SQB HUST chuẩn Mantine v9 (Zero-Hex + React Router v6)
import {
  AppShell,
  Burger,
  Group,
  NavLink,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function WorkspaceArchetype({
  stats,
  children,
}: {
  stats: Array<{ id: string; label: string; value: string }>
  children: React.ReactNode
}) {
  const { t } = useTranslation('common')
  const [opened, { toggle }] = useDisclosure(false)

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md">
          <Burger
            opened={opened}
            onClick={toggle}
            hiddenFrom="sm"
            size="sm"
            aria-label={t('nav.toggleMenu')}
          />
          <Title order={3}>SQB HUST</Title>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <NavLink component={Link} to="/classes" label={t('nav.classes')} />
        <NavLink component={Link} to="/questions" label={t('nav.questions')} />
        <NavLink component={Link} to="/exams" label={t('nav.exams')} />
        <NavLink component={Link} to="/chat" label={t('nav.chat')} />
      </AppShell.Navbar>

      <AppShell.Main>
        <Stack gap="lg">
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            {stats.map((item) => (
              <Paper key={item.id} withBorder p="md" radius="md">
                <Text size="xs" c="dimmed">
                  {item.label}
                </Text>
                <Title order={2} mt="xs">
                  {item.value}
                </Title>
              </Paper>
            ))}
          </SimpleGrid>
          {children}
        </Stack>
      </AppShell.Main>
    </AppShell>
  )
}
```

### Archetype 2: Exam Workspace & Peer Review Split View (`Grid` 2 Cột)

```tsx
// Correct: Bố cục chia 2 cột cho màn hình làm bài thi hoặc duyệt câu hỏi ngang hàng
import { Badge, Grid, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'

export function SplitQuestionReviewArchetype({
  courseTitle,
  questionSlot,
  reviewSlot,
}: {
  courseTitle: string
  questionSlot: React.ReactNode
  reviewSlot: React.ReactNode
}) {
  const { t } = useTranslation('reviews')

  return (
    <Grid gutter="lg">
      <Grid.Col span={{ base: 12, lg: 7 }}>
        <Paper withBorder p="lg" radius="md">
          <Stack gap="md">
            <Group justify="space-between">
              <Title order={2} size="h3">
                {courseTitle}
              </Title>
              <Badge color="brand" variant="light">
                {t('badge.peerReview')}
              </Badge>
            </Group>
            {questionSlot}
          </Stack>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 5 }}>
        <Paper withBorder p="lg" radius="md">
          <Stack gap="md">
            <Title order={3} size="h4">
              {t('panel.criteriaTitle')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('panel.criteriaDescription')}
            </Text>
            {reviewSlot}
          </Stack>
        </Paper>
      </Grid.Col>
    </Grid>
  )
}
```

### Archetype 3: Question Bank & Class Data Table Panel (`Table.ScrollContainer` + `Pagination`)

Adapted từ nhóm `Tables` trên `https://ui.mantine.dev/category/tables/`:

```tsx
// Correct: Bảng danh sách câu hỏi học phần kèm Pagination chuẩn Zero-Hex
import {
  Badge,
  Group,
  Pagination,
  Paper,
  Stack,
  Table,
  Title,
} from '@mantine/core'
import { useTranslation } from 'react-i18next'

export interface QuestionBankRow {
  id: string
  courseCode: string
  summary: string
  difficultyLabel: string
  statusLabel: string
}

export function QuestionBankTableArchetype({
  rows,
  page,
  totalPages,
  onPageChange,
}: {
  rows: QuestionBankRow[]
  page: number
  totalPages: number
  onPageChange: (nextPage: number) => void
}) {
  const { t } = useTranslation('questions')

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="md">
        <Title order={2} size="h4">
          {t('table.title')}
        </Title>
        <Table.ScrollContainer minWidth={640}>
          <Table striped highlightOnHover withTableBorder>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('table.courseCode')}</Table.Th>
                <Table.Th>{t('table.summary')}</Table.Th>
                <Table.Th>{t('table.difficulty')}</Table.Th>
                <Table.Th>{t('table.status')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={row.id}>
                  <Table.Td>{row.courseCode}</Table.Td>
                  <Table.Td>{row.summary}</Table.Td>
                  <Table.Td>
                    <Badge color="neutral" variant="light">
                      {row.difficultyLabel}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Badge color="brand" variant="light">
                      {row.statusLabel}
                    </Badge>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="flex-end">
          <Pagination
            value={page}
            onChange={onPageChange}
            total={totalPages}
            color="brand"
          />
        </Group>
      </Stack>
    </Paper>
  )
}
```

---

## 7. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Hạng mục                  | Anti-Pattern (Tránh)                                              | Best Practice (Chuẩn mực)                                                                 |
| :------------------------ | :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| Màu nút và badge          | `color="blue"`, `color="teal"`, `c="white"`, `bg="brand.6"`       | `color="brand"`, `color="success"`, `c="dimmed"`                                          |
| Viền và bo góc            | `bd="1px solid #e2e8f0"`, `bdrs="8px"`, `style={{ padding: 16 }}` | `<Paper withBorder radius="md" p="md">`                                                   |
| Nền phụ lồng nhau         | `background: var(--mantine-color-gray-0);` đứng đơn lẻ            | `background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));` |
| Biểu tượng                | Nhúng `<svg viewBox="0 0 24 24">...</svg>` thủ công               | Import từ `@tabler/icons-react` (`stroke={1.5}`)                                          |
| Adapt từ `ui.mantine.dev` | Copy nguyên snippet có `<div>`, `14px`, màu vật lý                | Chạy đủ quy trình 4 bước (`SEM-PROPS-004`) sang Zero-Hex + `rem()` + `useTranslation()`   |

---

## 8. Ánh Xạ Tooling Kiểm Toán CI

| Quy chuẩn                                                                 | Công cụ kiểm toán tự động (`@sqb/frontend`)            | Lệnh thực thi                                                       |
| :------------------------------------------------------------------------ | :----------------------------------------------------- | :------------------------------------------------------------------ |
| `SEM-HTML-001..003`, `SEM-TOKEN-001..004`, `SEM-TOKEN-008`, `SEM-GOV-001` | `scripts/check-ui-rules.mjs` (8 nhóm luật tĩnh)        | `npm run ui:lint -- <files>` & `npm run ui:lint -- --strict-expiry` |
| `SEM-TOKEN-001`, `SEM-TOKEN-005`, `SEM-TOKEN-008` trên CSS Modules        | Stylelint (`.stylelintrc.json`)                        | `npm run stylelint`                                                 |
| Bảo vệ 64 quy tắc kiến trúc & baseline file legacy                        | `scripts/audit-conventions.mjs`                        | `npm run audit:strict`                                              |
| `SEM-GOV-002` Living Catalog & A11y trực quan (`[Target]`)                | Storybook (`@storybook/react-vite` — Deferred Target)  | Cấu hình khi kích hoạt giai đoạn Storybook                          |

---

## 9. Checklist Định Lượng PR Review Gate (12 Tiêu Chí)

- [ ] **1. Mantine-First:** Không còn thẻ raw HTML (`div`, `span`, `p`, `h1`–`h6`, `button`, `a`, `form`, `input`, `table`, `svg`) trong JSX (`SEM-HTML-001`, `SEM-HTML-002`).
- [ ] **2. Semantic Interaction:** Không có `onClick` trên `Box`/`Paper`/`Card`/`Text` (`SEM-HTML-003`).
- [ ] **3. Zero-Hex:** 0 mã màu HEX/RGB/HSL, 0 `virtualColor`/`colorsTuple`/`--rogym-*`/`--app-*` (`SEM-TOKEN-001`).
- [ ] **4. Semantic-Only JSX Colors:** Chỉ dùng 5 vai trò (`brand`, `success`, `warning`, `danger`, `neutral`) và `c="dimmed"` (`SEM-TOKEN-002`).
- [ ] **5. Zero Inline Overrides:** Không dùng `bd=`, `bdrs=`, `style={{...}}` (`SEM-TOKEN-003`).
- [ ] **6. Semantic CSS Vars:** `*.module.css` chỉ dùng biến ngữ nghĩa Mantine hoặc duy nhất `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))` (`SEM-TOKEN-004`).
- [ ] **7. 2-Tier CSS Modules & Zero Hardcode `px`:** Tái sử dụng `src/styles/*.module.css` trước khi tạo domain CSS Module; dùng `rem()`/`em()`/`$mantine-breakpoint-*` (`SEM-TOKEN-005`, `SEM-TOKEN-008`).
- [ ] **8. Zero Competing Styling & Zero-FOUC:** Không thêm Tailwind/CVA/`cn()` mới; giữ nguyên `@layer mantine, components;` và script khởi tạo màu trong `index.html` (`SEM-TOKEN-006`, `SEM-TOKEN-007`).
- [ ] **9. Mantine Z-Index & Styles API:** Không dùng `z-index: 9999`; dùng `mod={{ active }}` & Styles API (`SEM-TOKEN-009`, `SEM-PROPS-001..003`).
- [ ] **10. Clean Lists & Icons:** Không `key={index}`, không rò rỉ `0`, icon 100% từ `@tabler/icons-react` (`SEM-PROPS-005`).
- [ ] **11. Governance Exemptions:** Ngoại lệ đúng cú pháp `rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD` (`SEM-GOV-001`).
- [ ] **12. Automated Gates:** Đạt Exit Code `0` cho `npm run type-check`, `npm run stylelint`, `npm run ui:lint -- <files>`, và `npm run audit:strict`.
