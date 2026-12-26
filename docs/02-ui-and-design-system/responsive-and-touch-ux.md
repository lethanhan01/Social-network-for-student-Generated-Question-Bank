# Chuyên Đề 09: Kiến Trúc Responsive Web, Mobile-First & Touch UX Với Mantine v9 (`MOB-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Design System & Styling (`SEM-*`)](./design-system-and-styling.md) | [Accessibility (`A11Y-*`)](./accessibility.md) | [View Transitions & Motion (`MOTION-*`)](./view-transitions-and-motion.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **10 mã quy chuẩn `MOB-001` đến `MOB-010`** dành cho **Responsive Web & Mobile-First** trên Vite 5 SPA + React 19 + Mantine v9.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Mantine v9 — Responsive Styles, `hiddenFrom`/`visibleFrom` & `useMatches`](https://mantine.dev/styles/responsive/)
> - [Mantine v9 — `AppShell`, `Drawer` & `Table.ScrollContainer`](https://mantine.dev/core/app-shell/)
> - [Mantine v9 Hooks — `useMediaQuery`](https://mantine.dev/hooks/use-media-query/)
> - [MDN Web Docs — Dynamic Viewport Units (`dvh`) & `env(safe-area-inset-*)`](https://developer.mozilla.org/en-US/docs/Web/CSS/env)

---

## MỤC LỤC

1. [Triết Lý Responsive Mobile-First & CSS-First Trên Vite 5 SPA](#1-triết-lý-responsive-mobile-first-css-first-trên-vite-5-spa)
2. [Bộ 10 Quy Chuẩn SSOT `MOB-001` Đến `MOB-010`](#2-bộ-10-quy-chuẩn-ssot-mob-001-đến-mob-010)
3. [Case Study Chuẩn Mantine v9: Mobile Drawer, Upload Ảnh & Safe Area CSS](#3-case-study-chuẩn-mantine-v9-mobile-drawer-upload-ảnh-safe-area-css)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI](#5-ánh-xạ-tooling-kiểm-toán-ci)
6. [Checklist Định Lượng PR Review Gate (10 Tiêu Chí)](#6-checklist-định-lượng-pr-review-gate-10-tiêu-chí)

---

## 1. Triết Lý Responsive Mobile-First & CSS-First Trên Vite 5 SPA

Sinh viên **SQB HUST** thường xuyên ôn luyện đề trắc nghiệm, đọc thảo luận học phần, nhắn tin nhóm lớp (STOMP Chat) và chụp ảnh đề thi tải lên từ điện thoại. Để loại bỏ dịch chuyển bố cục (**CLS = 0**) và tránh re-render dư thừa khi thay đổi kích thước cửa sổ, mọi bố cục responsive bắt buộc tuân theo nguyên tắc **CSS-First, Mobile-First**:

```mermaid
flowchart TD
    REQ["Cần giao diện thích ứng theo kích thước màn hình"] --> Q1{"Có thể giải quyết bằng CSS / Mantine Props<br/>(ẩn/hiện, đổi số cột, padding, font-size)?"}
    Q1 -- "Có (90% trường hợp)" --> CSS["Ưu tiên CSS-First (0 JS listener):<br/>hiddenFrom / visibleFrom<br/>Responsive Style Props (base / sm / md / lg)<br/>$mantine-breakpoint-* trong *.module.css"]
    Q1 -- "Không (bắt buộc đổi prop JS,<br/>vd Modal fullScreen=isMobile)" --> JS["Dùng useMediaQuery / useMatches<br/>từ @mantine/hooks<br/>(tránh đọc window.innerWidth thủ công)"]
```

---

## 2. Bộ 10 Quy Chuẩn SSOT `MOB-001` Đến `MOB-010`

<a id="mob-001"></a>

### 2.1. `MOB-001` — 5 Breakpoints Chuẩn Mantine Trong `postcss.config.mjs` (`ERROR` · `[Active]`)

Toàn bộ media query trong `*.module.css` bắt buộc dùng đúng 5 biến breakpoint đã khai báo tập trung tại `postcss.config.mjs` (cấm hardcode ngưỡng pixel rời rạc như `@media (max-width: 767px)`):

| Biến PostCSS             | Giá trị (`em`) | Tương đương (~px gốc 16px) | Thiết bị mục tiêu         |
| :----------------------- | :------------: | :------------------------: | :------------------------ |
| `$mantine-breakpoint-xs` |     `36em`     |          `576px`           | Điện thoại cỡ lớn         |
| `$mantine-breakpoint-sm` |     `48em`     |          `768px`           | Tablet dọc                |
| `$mantine-breakpoint-md` |     `62em`     |          `992px`           | Tablet ngang / Laptop nhỏ |
| `$mantine-breakpoint-lg` |     `75em`     |          `1200px`          | Desktop tiêu chuẩn        |
| `$mantine-breakpoint-xl` |     `88em`     |          `1408px`          | Màn hình rộng             |

<a id="mob-002"></a>

### 2.2. `MOB-002` — Ưu Tiên CSS-First & Giới Hạn `useMatches` / `useMediaQuery` (`WARN` · `[Active]`)

- **Bố cục & ẩn/hiện:** Dùng `hiddenFrom="sm"`, `visibleFrom="lg"`, Responsive Style Props (`cols={{ base: 1, sm: 2, lg: 3 }}`, `p={{ base: 'sm', md: 'lg' }}`), và `@media (min-width: $mantine-breakpoint-md)` trong `*.module.css`.
- **Logic JS thuần:** Chỉ gọi `useMediaQuery('(max-width: 48em)')` hoặc `useMatches({ base: 1, sm: 2 })` khi bắt buộc truyền prop JS (ví dụ `Modal fullScreen={isMobile}`); cấm đọc `window.innerWidth` trực tiếp trong thân render.

<a id="mob-003"></a>

### 2.3. `MOB-003` — Vùng Chạm Cảm Ứng Tối Thiểu `rem(44px)` (`ERROR` · `[Active]`)

Mọi phần tử tương tác trên mobile (`Button`, `ActionIcon`, `NavLink`, nút chọn câu hỏi trong bảng điều hướng đề thi) phải đạt kích thước vùng chạm tối thiểu **`rem(44px)`** với khoảng hở tối thiểu `var(--mantine-spacing-xs)` giữa 2 nút liền kề (khớp [`A11Y-002`](./accessibility.md#a11y-002)).

<a id="mob-004"></a>

### 2.4. `MOB-004` — Điều Hướng Mobile Bằng `AppShell` + `Drawer` (`ERROR` · `[Active]`)

Thanh điều hướng chính (Sidebar lớp học/ngân hàng câu hỏi) và danh sách hội thoại chat/bảng câu hỏi thi phải tự thu gọn trên màn hình nhỏ qua `AppShell` `collapsed: { mobile: !opened }` hoặc Mantine `<Drawer>` điều khiển bởi `useDisclosure()` + `<Burger aria-label="..." hiddenFrom="sm" />`.

<a id="mob-005"></a>

### 2.5. `MOB-005` — Chống Tràn Ngang Bảng Dữ Liệu Bằng `<Table.ScrollContainer>` (`ERROR` · `[Active]`)

Mọi bảng có từ 4 cột trở lên (danh sách câu hỏi, lịch sử thi, bảng xếp hạng sinh viên, thành viên lớp học) bắt buộc bọc trong `<Table.ScrollContainer minWidth={640}>` để cuộn ngang mượt mà trên di động mà không phá vỡ khung trang.

<a id="mob-006"></a>

### 2.6. `MOB-006` — Thích Ứng Vùng An Toàn Safe Area Insets (`WARN` · `[Active]`)

Các thanh cố định ở đỉnh hoặc đáy màn hình di động (thanh nộp bài thi, thanh chuyển câu hỏi, khung nhập tin nhắn STOMP Chat) bắt buộc cộng thêm `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` trong `*.module.css` để không bị thanh Home Indicator hay vùng khuyết màn hình che khuất.

<a id="mob-007"></a>

### 2.7. `MOB-007` — Sử Dụng `100dvh` Chống Nhảy Bàn Phím Ảo (`WARN` · `[Active]`)

Màn hình chiếm toàn khung nhìn (như phòng thi trực tuyến hoặc không gian Chat STOMP) dùng `min-height: 100dvh;` (hoặc `height: 100dvh;`) thay cho `100vh` để tránh bị thanh địa chỉ trình duyệt di động và bàn phím ảo che mất nút gửi tin nhắn hoặc nộp bài.

<a id="mob-008"></a>

### 2.8. `MOB-008` — Responsive Modal & Bottom Drawer Trên Mobile (`WARN` · `[Active]`)

Các hộp thoại có nhiều trường nhập liệu (soạn câu hỏi nhanh, tạo bài đăng học tập, bộ lọc nâng cao) tự chuyển sang `fullScreen={isMobile}` trên `Modal` hoặc dùng `<Drawer position="bottom">` ở breakpoint nhỏ (`max-width: $mantine-breakpoint-sm`).

<a id="mob-009"></a>

### 2.9. `MOB-009` — Mobile Media/Image Upload, Emoji/Chat Input & Exam Keyboard UX (`WARN` · `[Active]`)

Đảm bảo trải nghiệm nhập liệu và tương tác trên trình duyệt di động mượt mà cho 3 luồng cốt lõi của **SQB HUST**:

- **Upload ảnh đề thi/lời giải trên mobile:** Dùng `@mantine/dropzone` chấp nhận `IMAGE_MIME_TYPE` với giới hạn kích thước rõ ràng; khi tệp vượt dung lượng, sai định dạng hoặc trình duyệt chặn quyền truy cập thư viện/camera, hiển thị `<Alert color="warning" variant="light">` kèm nút chọn lại hoặc tiếp tục nhập nội dung văn bản mà không làm mất dữ liệu form đã nhập.
- **Emoji & Chat Input (STOMP Chat):** Trên màn hình nhỏ, đặt `emoji-picker-react` trong `Drawer` / `Popover` có chiều cao giới hạn để không bị bàn phím ảo đẩy tràn viewport; giữ thanh nhập tin nhắn cố định đáy bằng `100dvh` + `env(safe-area-inset-bottom)`.
- **Exam Keyboard UX:** Trên màn hình thi có câu hỏi điền từ hoặc tự luận ngắn, bảo đảm ô nhập tự cuộn vào vùng nhìn thấy khi bàn phím ảo bật lên (`scroll-margin-bottom`), nút chọn đáp án và nút điều hướng câu hỏi đạt tối thiểu `rem(44px)` và không bị che khuất.

<a id="mob-010"></a>

### 2.10. `MOB-010` — Viewport Accessibility & PWA Readiness (`WARN` · `[Active: Viewport A11y]` / `[Target: PWA]`)

- **`[Active]` (Viewport Accessibility):** Thẻ `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` trong `index.html` không bao giờ khóa `user-scalable=no` hoặc `maximum-scale=1`; người dùng bắt buộc zoom được tối thiểu `200%` mà không mất nội dung.
- **`[Target Standard]` (PWA Readiness):** Khi bổ sung khả năng cài đặt ứng dụng ra màn hình chính, cấu hình `manifest.webmanifest` (icons `192x192`/`512x512`) và Service Worker cache chọn lọc tài nguyên tĩnh.

---

## 3. Case Study Chuẩn Mantine v9: Mobile Drawer, Upload Ảnh & Safe Area CSS

### Case Study 1: Mobile Question Palette Drawer (`mantine.dev/styles/responsive/` & `/core/drawer/`)

```tsx
// Correct: Mobile Drawer chọn danh sách câu hỏi thi với hiddenFrom + touch target rem(44px)
import { Box, Button, Drawer, Group, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconListNumbers } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import classes from './MobileExamWorkspace.module.css'

export function MobileQuestionPaletteTrigger({
  progressLabel,
  children,
}: {
  progressLabel: string
  children: React.ReactNode
}) {
  const { t } = useTranslation('exams')
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <Box hiddenFrom="lg">
      <Group justify="space-between" p="xs">
        <Button
          variant="default"
          onClick={open}
          leftSection={
            <IconListNumbers size={18} stroke={1.5} aria-hidden="true" />
          }
          className={classes.touchButton}
        >
          {t('palette.openButton')}
        </Button>
        <Text size="sm" fw={500} truncate="end">
          {progressLabel}
        </Text>
      </Group>

      <Drawer
        opened={opened}
        onClose={close}
        title={t('palette.drawerTitle')}
        size="85%"
      >
        <Stack gap="sm">{children}</Stack>
      </Drawer>
    </Box>
  )
}
```

### Case Study 2: Mobile Image Upload Fallback (`MOB-009`) + CSS Safe Area & `100dvh`

```tsx
// Correct: Cảnh báo lỗi tải ảnh đề thi trên mobile + fallback nhập văn bản (Zero-Hex)
import { Alert, Button, Group, Stack, Text } from '@mantine/core'
import { IconPhotoOff, IconUpload } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'

export function MobileImageUploadFallbackAlert({
  reason,
  onRetryUpload,
  onContinueTextOnly,
}: {
  reason: 'size-limit' | 'permission-denied' | 'unsupported'
  onRetryUpload: () => void
  onContinueTextOnly: () => void
}) {
  const { t } = useTranslation('questions')

  const descriptionKey =
    reason === 'size-limit'
      ? 'uploadFallback.sizeLimit'
      : reason === 'permission-denied'
        ? 'uploadFallback.permissionDenied'
        : 'uploadFallback.unsupported'

  return (
    <Alert
      color="warning"
      variant="light"
      title={t('uploadFallback.title')}
      icon={<IconPhotoOff size={18} stroke={1.5} aria-hidden="true" />}
    >
      <Stack gap="sm">
        <Text size="sm">{t(descriptionKey)}</Text>
        <Group gap="xs">
          <Button
            color="brand"
            variant="light"
            leftSection={
              <IconUpload size={16} stroke={1.5} aria-hidden="true" />
            }
            onClick={onRetryUpload}
          >
            {t('uploadFallback.retry')}
          </Button>
          <Button variant="default" onClick={onContinueTextOnly}>
            {t('uploadFallback.continueText')}
          </Button>
        </Group>
      </Stack>
    </Alert>
  )
}
```

```css
/* MobileExamWorkspace.module.css */
.workspaceViewport {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.stickyComposerBar {
  position: sticky;
  bottom: 0;
  background-color: var(--mantine-color-body);
  border-top: 1px solid var(--mantine-color-default-border);
  padding: var(--mantine-spacing-sm) var(--mantine-spacing-md);
  padding-bottom: calc(var(--mantine-spacing-sm) + env(safe-area-inset-bottom));
}

.examAnswerInput {
  scroll-margin-bottom: rem(96px);
}

.touchButton {
  min-height: rem(44px);
  min-width: rem(44px);

  @media (min-width: $mantine-breakpoint-md) {
    min-height: rem(36px);
  }
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống                          | Anti-Pattern (Tránh)                                                    | Best Practice (Chuẩn mực)                                                                          |
| :---------------------------------- | :---------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| Ẩn sidebar trên mobile              | Dùng `if (window.innerWidth < 768) return null` gây giật layout & CLS   | Dùng `hiddenFrom="sm"` / `visibleFrom="sm"` hoặc `AppShell` `collapsed` (`MOB-002`)                |
| Viết media query trong CSS Module   | `@media (max-width: 767px) { padding: 12px; }`                          | `@media (max-width: $mantine-breakpoint-sm) { padding: var(--mantine-spacing-sm); }` (`MOB-001`)   |
| Hiển thị bảng 6 cột trên điện thoại | Để `<Table>` tràn ngang làm vỡ toàn bộ viewport                         | Bọc `<Table.ScrollContainer minWidth={640}><Table>...</Table></Table.ScrollContainer>` (`MOB-005`) |
| Thanh chat / nộp bài cố định đáy    | `height: 100vh;` không có safe-area padding                             | `min-height: 100dvh;` + `env(safe-area-inset-bottom)` (`MOB-006`, `MOB-007`)                       |
| Nút bấm di động quá nhỏ             | Nút cao `28px` khó chạm chính xác bằng ngón tay                         | Đặt `min-height: rem(44px)` trên thiết bị chạm (`MOB-003`)                                         |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI

| Hạng mục                                                                 | Công cụ (`@sqb/frontend`)                     | Lệnh thực thi                                     |
| :----------------------------------------------------------------------- | :-------------------------------------------- | :------------------------------------------------ |
| Kiểm tra `$mantine-breakpoint-*`, `rem()`, Zero-Hex trong `*.module.css` | Stylelint + `scripts/check-ui-rules.mjs`      | `npm run stylelint && npm run ui:lint -- <files>` |
| Kiểm toán quy chuẩn responsive & A11y                                    | `scripts/audit-conventions.mjs`               | `npm run audit:strict`                            |
| Kiểm tra luồng di động & đa viewport E2E                                 | Playwright (`@playwright/test`)               | `npm run test:ui`                                 |

---

## 6. Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Breakpoints chuẩn:** 100% media query dùng `$mantine-breakpoint-xs..xl`, không hardcode px (`MOB-001`).
- [ ] **2. CSS-First:** Bố cục dùng `hiddenFrom`/`visibleFrom` và responsive props; không truy cập `window.innerWidth` trong render (`MOB-002`).
- [ ] **3. Touch Targets:** Mọi nút/icon tương tác trên mobile đạt tối thiểu `rem(44px)` (`MOB-003`).
- [ ] **4. Mobile Navigation:** Sidebar/bảng câu hỏi thu gọn vào `AppShell`/`Drawer` + `Burger` có `aria-label` (`MOB-004`).
- [ ] **5. Responsive Tables:** 100% bảng rộng bọc trong `<Table.ScrollContainer>` (`MOB-005`).
- [ ] **6. Safe Area Insets:** Thanh hành động cố định đỉnh/đáy (Chat, Exam) hỗ trợ `env(safe-area-inset-*)` (`MOB-006`).
- [ ] **7. Dynamic Viewport:** Màn hình full-height dùng `100dvh`, không bị bàn phím ảo che nút gửi/nộp bài (`MOB-007`).
- [ ] **8. Responsive Overlays:** Modal lớn hỗ trợ `fullScreen={isMobile}` hoặc chuyển sang `Drawer` trên mobile (`MOB-008`).
- [ ] **9. Mobile Media, Chat & Exam Keyboard UX:** Dropzone ảnh có fallback rõ ràng, Emoji/Chat input không tràn viewport, ô nhập đáp án thi hỗ trợ bàn phím ảo tốt (`MOB-009`).
- [ ] **10. Zoomable Viewport:** Không khóa `user-scalable=no` trong `index.html`, nội dung đọc rõ khi phóng to 200% (`MOB-010`).
