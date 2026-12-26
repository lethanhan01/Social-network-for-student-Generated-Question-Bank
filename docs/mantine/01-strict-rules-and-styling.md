# Quy tắc UI chặt chẽ & Chuẩn Styling Mantine v9

Tài liệu này quy định các nguyên tắc bắt buộc khi phát triển giao diện trong **SQB HUST Frontend (`@sqb/frontend`)**. Mọi component mới, màn hình chuyển đổi theo nguyên tắc Boy Scout hoặc snippet điều chỉnh từ [`https://ui.mantine.dev/`](https://ui.mantine.dev/) đều phải tuân thủ tuyệt đối.

---

## 1. Mantine-First & Cách xây dựng Custom Component

Quy trình 3 bước trước khi viết UI:

1. **Dùng component/hook có sẵn của Mantine**: Tra cứu [`https://mantine.dev/core/package/`](https://mantine.dev/core/package/) và [`https://mantine.dev/hooks/package/`](https://mantine.dev/hooks/package/) trước tiên. Đóng băng lớp wrapper legacy trong `src/components/ui/`; không tạo thêm wrapper mỏng thừa khi `@mantine/core` đã đáp ứng trực tiếp.
2. **Tùy biến qua Theme / Style Props / Styles API**: Mở rộng giao diện từ `src/theme.ts`, Style Props hoặc `classNames`/`styles`/`vars`.
3. **Custom component từ Mantine primitives**: Khi Mantine chưa có widget đặc thù cho nghiệp vụ SQB HUST (ví dụ thẻ câu hỏi ngân hàng đề thi, bộ chọn đáp án luyện tập, thẻ bài đăng thảo luận môn học), **bắt buộc ghép từ các element sẵn có của Mantine** (`Box`, `Paper`, `UnstyledButton`, `Group`, `Stack`, `Input.Wrapper`, `InputBase`, polymorphic `component="..."`, `createPolymorphicComponent`) để giữ nguyên theme tokens, color scheme và style props.

### Ví dụ đối chiếu: Custom clickable card (`QuestionCard`)

```tsx
// Incorrect: Dùng raw HTML + non-semantic onClick
function BadQuestionCard({ title, subjectName, onSelect }: QuestionCardProps) {
  return (
    <div className={classes.card} onClick={onSelect}>
      <h3>{title}</h3>
      <p>{subjectName}</p>
    </div>
  )
}

// Correct: Dựng từ Mantine primitives, đúng semantic tương tác
import { Badge, Group, Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import classes from './question-bank.module.css'

interface QuestionCardProps {
  title: string
  subjectName: string
  difficultyLabel: string
  active?: boolean
  onSelect: () => void
}

export function QuestionCard({
  title,
  subjectName,
  difficultyLabel,
  active,
  onSelect,
}: QuestionCardProps) {
  return (
    <UnstyledButton
      onClick={onSelect}
      className={classes.questionCardRoot}
      mod={{ active }}
      w="100%"
    >
      <Paper withBorder p="md" radius="md" className={classes.questionCardBody}>
        <Stack gap="xs">
          <Group justify="space-between" align="flex-start" gap="xs">
            <Title order={3} size="h4">
              {title}
            </Title>
            <Badge color="brand" variant="light">
              {difficultyLabel}
            </Badge>
          </Group>
          <Text size="sm" c="dimmed">
            {subjectName}
          </Text>
        </Stack>
      </Paper>
    </UnstyledButton>
  )
}
```

---

## 2. Cấm Raw HTML Elements — Bảng thay thế bắt buộc

Không viết trực tiếp thẻ HTML thô trong JSX khi `@mantine/core` đã có component tương ứng:

| Raw HTML (Cấm)                                          | Thành phần Mantine bắt buộc thay thế                                                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `<div>`                                                 | `Box`, `Stack`, `Group`, `Flex`, `Center`, `Container`, `Paper`, `SimpleGrid`, `Grid`                                                  |
| `<span>`                                                | `Text component="span"` (hoặc `<Text span>`), `Box component="span"`                                                                   |
| `<p>`                                                   | `Text` (mặc định render `<p>`)                                                                                                         |
| `<h1>` – `<h6>`                                         | `Title order={1}` .. `Title order={6}`                                                                                                 |
| `<button>`                                              | `Button`, `ActionIcon`, `CloseButton`, `UnstyledButton`                                                                                |
| `<a>`                                                   | `Anchor` (hoặc `Anchor component={Link}` / `Button component={Link}` / `NavLink component={Link}` với `Link` từ `react-router-dom`)    |
| `<form>`                                                | `Box component="form" onSubmit={...} noValidate`                                                                                       |
| `<input>`, `<textarea>`, `<select>`                     | `TextInput`, `PasswordInput`, `NumberInput`, `Textarea`, `Select`, `MultiSelect`, `NativeSelect`, `Checkbox`, `Switch`, `Radio`        |
| `<label>`                                               | Dùng prop `label="..."` của input Mantine hoặc `Input.Label` / `Input.Wrapper`                                                         |
| `<ul>`, `<ol>`, `<li>`                                  | `List` và `List.Item`                                                                                                                  |
| `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` | `Table`, `Table.Thead`, `Table.Tbody`, `Table.Tr`, `Table.Th`, `Table.Td`                                                              |
| `<hr>`                                                  | `Divider`                                                                                                                              |
| `<img>`                                                 | `Image` / `Avatar`                                                                                                                     |
| Inline `<svg>` thủ công                                 | Icon từ `@tabler/icons-react` (`stroke={1.5}`)                                                                                         |

---

## 3. Cấm Non-Semantic Elements & Chuẩn Accessibility

1. **Không gắn `onClick` vào phần tử không mang ngữ nghĩa tương tác**:
   - Cấm `<Box onClick={...}>`, `<Paper onClick={...}>`, `<Card onClick={...}>`, `<Text onClick={...}>`.
   - Hành động thực thi -> dùng `Button`, `ActionIcon`, hoặc `UnstyledButton`.
   - Điều hướng route SPA -> dùng `Anchor component={Link} to="..."`, `NavLink component={Link} to="..."`, hoặc `Button component={Link} to="..."` (với `import { Link } from 'react-router-dom'`).
2. **Bảo toàn Landmark HTML qua prop `component`**:
   - Dùng `<AppShell.Header>`, `<AppShell.Navbar>`, `<AppShell.Main>`, `<AppShell.Footer>`, hoặc `<Box component="main">`, `<Box component="section">`, `<Box component="article">`, `<Box component="nav">`, `<Box component="header">`, `<Box component="footer">`.
3. **Thứ tự Heading & Nhãn truy cập**:
   - Dùng `Title order={1..6}` đúng phân cấp (không nhảy cóc chỉ vì kích thước chữ — nếu cần đổi cỡ chữ, dùng prop `fz="..."` hoặc `size="..."`).
   - Nút chỉ có icon (`ActionIcon`, `CloseButton`) **bắt buộc** có `aria-label` (lấy qua `useTranslation()`).
4. **Ngoại lệ kỹ thuật hiếm hoi (`SEM-GOV-001`)**:
   - Khi tích hợp thư viện bên thứ 3 bắt buộc mount trực tiếp vào DOM node (ví dụ canvas vẽ biểu đồ hoặc widget render công thức toán học), dùng `<Box ref={containerRef} />` kèm chú thích lý do có thời hạn theo cú pháp thống nhất của repo:
     `// rogym-convention-exempt: <RULE_ID> <Lý do ngắn gọn> until: YYYY-MM-DD`

---

## 4. Hệ thống Styling & Quy chuẩn đơn vị

### Cấm framework styling cạnh tranh trên tệp mới & tệp đã chuyển đổi (`SEM-TOKEN-006`)

Không sử dụng **Tailwind CSS**, **`class-variance-authority` (CVA)**, **`cn()`**, **`styled-components`**, hay **Emotion** trong các tệp Mantine v9 mới hoặc đã chuyển đổi. Mọi styling đi qua hệ thống Mantine v9 + CSS Modules (`*.module.css`). Áp dụng Boy Scout migration khi chạm vào tệp legacy Tailwind/Radix; các biến `--rogym-*` cũ chỉ tồn tại tạm thời cho tệp chưa chuyển đổi.

### Thứ tự ưu tiên Styling 3 bậc

1. **Mantine Style Props** (cho spacing, màu ngữ nghĩa, typography, kích thước nhanh gọn):
   - Ví dụ: `mt="md"`, `p="sm"`, `gap="xs"`, `c="dimmed"`, `fz="sm"`, `fw={600}`, `w={{ base: '100%', sm: '50%' }}`.
2. **CSS Modules + `postcss-preset-mantine`** (`*.module.css`, cấu hình tại `postcss.config.mjs`):
   - Dùng cho style phức tạp, responsive media query, trạng thái hover/active/data-attribute.
   - Các helper PostCSS bắt buộc tận dụng:
     - `rem(...)` cho font-size, padding, margin, width, radius tùy chỉnh.
     - `em(...)` hoặc biến `$mantine-breakpoint-xs|sm|md|lg|xl` cho `@media` queries.
     - Biến CSS ngữ nghĩa tự đổi theo Light/Dark của Mantine (`--mantine-color-*`), hoặc `light-dark(...)` đúng ngoại lệ cho bề mặt phụ lồng nhau.
     - `@mixin hover` cho hiệu ứng hover an toàn trên thiết bị cảm ứng.
     - `mod={{ active }}` kết hợp selector `&[data-active]` và `:focus-visible`.
   - **Kiến trúc CSS Modules 2 tầng (Rule of Three)**:
     - **Tầng 1 (`src/styles/*.module.css`)**: Tái sử dụng 4 shared CSS Modules (`layout.module.css`, `surfaces.module.css`, `interactions.module.css`, `typography.module.css`) cho các pattern dùng chéo `>= 2` domain; không lặp `light-dark(...)` (dùng `surfaces.subtleSurface`) hoặc `&:focus-visible` mặc định (dùng `theme.focusClassName` ở `src/theme.ts`).
     - **Tầng 2 (Domain `*.module.css`)**: Gom mọi class đặc thù nghiệp vụ (kể cả trạng thái `active`, `selected`, `focused`, `dropzoneInner`) vào `src/components/<domain>/<domain>.module.css` với prefix theo widget; không import CSS Module chéo giữa các domain không liên quan và không thêm class riêng vào [src/styles/globals.css](../../src/styles/globals.css).
3. **Styles API (`classNames`, `styles`, `vars`)**:
   - Dùng khi cần chỉnh phần tử con bên trong component Mantine (tra danh sách selector tại tab **Styles API** của từng component trên `mantine.dev`).

```css
/* question-bank.module.css — Chuẩn CSS Module Zero-Hex của SQB HUST */
.questionCardRoot {
  display: block;
  text-align: start;
  border-radius: var(--mantine-radius-md);

  &:focus-visible {
    outline: rem(2px) solid var(--mantine-primary-color-filled);
    outline-offset: rem(2px);
  }
}

.questionCardBody {
  background-color: light-dark(
    var(--mantine-color-gray-0),
    var(--mantine-color-dark-6)
  );
  transition:
    border-color 150ms ease,
    background-color 150ms ease;

  @mixin hover {
    background-color: var(--mantine-color-default-hover);
  }

  .questionCardRoot[data-active] & {
    background-color: var(--mantine-primary-color-light);
    border-color: var(--mantine-primary-color-filled);
  }
}
```

### Quy tắc cấm hardcode `px` cho Font, Spacing & Radius (`SEM-TOKEN-008`)

- **ĐÚNG**:
  - Theme scale: `p="md"`, `gap="sm"`, `fz="lg"`, `radius="md"`
  - CSS variables: `var(--mantine-spacing-md)`, `var(--mantine-font-size-sm)`, `var(--mantine-radius-default)`
  - PostCSS `rem()`: `font-size: rem(28px);`, `letter-spacing: rem(-0.5px);`
  - Numeric props trên component Mantine (`mt={24}`, `maw={580}`) vì Mantine tự chuyển số thành `rem`
- **SAI (Cấm)**:
  - String `'px'` trong style props hoặc inline style: `mt="24px"`, `style={{ fontSize: '14px', padding: '12px' }}`
  - CSS `px` trực tiếp trong `*.module.css`: `font-size: 18px;`, `margin-bottom: 16px;`, `gap: 12px;`
- **Ngoại lệ hợp lệ**: `1px` cho hairline border bên trong `*.module.css` (`border: 1px solid var(--mantine-color-default-border);`) hoặc kích thước cố định của ảnh/media.

---

## 5. Chính sách Màu Zero-Hex & Semantic-Only Roles (D2)

**Zero-Hex & Semantic-Only**: Tuyệt đối không viết mã màu HEX (`#...`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `colorsTuple(...)`, `virtualColor(...)`, mảng `MantineColorsTuple` tùy chỉnh, biến `--rogym-*`/`--app-*`, shade số đứng đơn lẻ (`brand.6`, `--mantine-color-gray-0`), hay bất kỳ tên màu vật lý nào (`blue`, `teal`, `yellow`, `red`, `gray`, `green`, `amber`, `orange`, `white`, `black`, `dark`...) trong JSX, TS và `*.module.css` thuộc phạm vi Mantine v9.

Toàn bộ màu sắc đi qua **5 vai trò ngữ nghĩa** đăng ký trực tiếp từ `DEFAULT_THEME.colors` tại nguồn chân lý duy nhất `src/theme.ts`:

### Bảng Vai trò Màu Ngữ Nghĩa (`color` / `c` prop)

| Vai trò (Tên bắt buộc)              | Ánh xạ mặc định tại `src/theme.ts`                    | Ngữ cảnh sử dụng trong SQB HUST                                                | Tên vật lý / Giá trị bị cấm                                   |
| ----------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `brand` _(hoặc bỏ trống = primary)_ | `primaryColor: 'brand'` -> `DEFAULT_THEME.colors.blue` | Hành động chính, môn học đang chọn, bắt đầu làm đề thi, nút gửi đề xuất câu hỏi | `blue`, `cyan`, `indigo`, `brand.6`, `--mantine-color-blue-*` |
| `success`                           | `DEFAULT_THEME.colors.green`                          | Câu hỏi đã được giảng viên duyệt, đáp án đúng, nộp bài luyện tập thành công    | `green`, `teal`, `emerald`, `--mantine-color-green-*`         |
| `warning`                           | `DEFAULT_THEME.colors.yellow`                         | Câu hỏi chờ duyệt (`PENDING`), sắp hết thời gian làm bài, mất kết nối tạm thời | `yellow`, `amber`, `orange`, `--mantine-color-yellow-*`       |
| `danger`                            | `DEFAULT_THEME.colors.red`                            | Lỗi validation/API, từ chối câu hỏi, đáp án sai, thao tác xóa phá hủy          | `red`, `rose`, `destructive`, `--mantine-color-red-*`         |
| `neutral`                           | `DEFAULT_THEME.colors.gray`                           | Metadata trung tính, thẻ học phần phụ, trạng thái nháp/đã lưu trữ              | `gray`, `slate`, `dark`, `--mantine-color-gray-*`             |
| `dimmed` _(chỉ dùng trên `c`)_      | `--mantine-color-dimmed`                              | Văn bản phụ, timestamp (UTC+7), mã học phần, mô tả hướng dẫn                   | `white`, `black`, `--rogym-text-muted`                        |

### Bảng CSS Variables Ngữ Nghĩa được phép dùng trong `*.module.css`

| Nhóm                                        | Biến / Biểu thức chuẩn được phép                                                                                                   | Biến / Giá trị bị cấm                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Nền chính & Tương tác                       | `--mantine-color-body`, `--mantine-color-default`, `--mantine-color-default-hover`                                                 | `--rogym-*`, `--app-bg-*`, `#FFFFFF`, `#0F172A`, `rgb(...)`                                   |
| Nested Subtle Surface _(ngoại lệ duy nhất)_ | `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))`                                                             | Dùng `--mantine-color-gray-0` hay `--mantine-color-dark-6` đứng đơn lẻ                        |
| Viền (Border)                               | `--mantine-color-default-border`, `--mantine-primary-color-filled`, `--mantine-color-<role>-outline`                               | `--rogym-border-*`, `bd="1px solid ..."`, `bd="2px solid ..."`                                |
| Chữ & Tương phản                            | `--mantine-color-text`, `--mantine-color-dimmed`, `--mantine-primary-color-contrast`, `--mantine-color-<role>-contrast`            | `--rogym-text-*`, `c="white"`, `c="black"`                                                    |
| Màu vai trò trong CSS                       | `--mantine-primary-color-filled`, `--mantine-primary-color-light`, `--mantine-color-<role>-filled`, `--mantine-color-<role>-light` | `--mantine-color-brand-6`, `--mantine-color-teal-0`, `--mantine-color-blue-light`, `hsl(...)` |

### Ví dụ đối chiếu: Border, Chat Bubble & Inline Style (`SEM-TOKEN-003`)

```tsx
// Incorrect: Dùng Box + chuỗi border shorthand + shade số + màu vật lý + hardcode white
<Box
  p="sm"
  bdrs="md"
  bg={isOwnMessage ? 'brand.6' : 'gray'}
  c={isOwnMessage ? 'white' : undefined}
  bd={isOwnMessage ? undefined : '1px solid var(--mantine-color-default-border)'}
>
  ...
</Box>

// Incorrect: Dùng style inline cho table scroll hoặc dropzone
<Box style={{ overflowX: 'auto' }}><Table /></Box>
<Group style={{ pointerEvents: 'none' }}>...</Group>

// Correct: Dùng Paper withBorder + CSS Module + mod + semantic tokens
<Paper
  withBorder={!isOwnMessage}
  p="sm"
  radius="md"
  className={classes.messageBubble}
  mod={{ own: isOwnMessage }}
>
  ...
</Paper>

// Correct: Dùng component chuẩn hoặc CSS Module
<Table.ScrollContainer minWidth={600}><Table /></Table.ScrollContainer>
<Group className={classes.dropzoneInner}>...</Group>
```

---

## 6. Checklist tự kiểm tra trước khi hoàn thành UI

- [ ] Đã kiểm tra component/hook có sẵn trên `mantine.dev` và block tương ứng trên `ui.mantine.dev`?
- [ ] Không còn raw HTML tag (`div`, `span`, `p`, `h1`–`h6`, `button`, `a`, `input`, `form`, `ul`, `table`, `img`, `svg`)?
- [ ] Không có `onClick` trên `Box`/`Paper`/`Card`/`Text`, đủ landmark semantic, `aria-current`/`aria-pressed` và `aria-label` (đã qua `useTranslation()`)?
- [ ] Không dùng prop `bd=`, `bdrs=`, `style={{...}}`, không dùng Tailwind/`cn()`/`cva()`, và không hardcode string/CSS `px` ở font/spacing/radius?
- [ ] Toàn bộ màu sắc dùng đúng vai trò semantic (`brand`, `success`, `warning`, `danger`, `neutral`, `dimmed`) và biến CSS semantic — không dùng tên màu vật lý, shade số `0..9`, `virtualColor`, `--rogym-*`, `--app-*`, hex hay `rgb()`?
- [ ] Custom component và style theo trạng thái đặt đúng tầng `*.module.css` (không nhét class mới vào `src/styles/globals.css`) và vượt qua đầy đủ bộ kiểm tra:
      `npm run type-check && npm run lint && npm run stylelint && npm run ui:lint -- <files> && npm run audit:strict && npm test && npm run build`?
