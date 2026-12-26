# Chuyên Đề 08: Kỹ Thuật Chuyển Cảnh Giao Diện & Native View Transitions (`MOTION-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Design System & Styling (`SEM-*`)](./design-system-and-styling.md) | [Accessibility (`A11Y-*`)](./accessibility.md) | [Responsive & Touch UX (`MOB-*`)](./responsive-and-touch-ux.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **8 mã quy chuẩn `MOTION-001` đến `MOTION-008`** trên nền **React 19 + Vite 5 + React Router v6 + Mantine v9**, tương thích với skill [`vercel-react-view-transitions`](../../.agents/skills/vercel-react-view-transitions/SKILL.md).  
> **Trạng thái thực thi Dual-Track:**
>
> - **Track 1 — Micro-Interactions & Local UI (`[Active]`):** Mantine `<Transition>` / `<Collapse>` và CSS Modules (`transform`/`opacity`) kết hợp `useReducedMotion()`.
> - **Track 2 — Route & Shared Element View Transitions (`[Active]` + `[Target]`):**
>   - **`[Active]` trên Vite 5 + React Router v6:** Sử dụng `document.startViewTransition()` (qua helper an toàn có kiểm tra feature detection & `unstable_viewTransition` trên React Router v6 `Link` / `navigate`) kết hợp stylesheet chuẩn [`src/styles/view-transitions.css`](../../src/styles/view-transitions.css).
>   - **`[Target]` (React `<ViewTransition>` + `addTransitionType`):** Áp dụng khi React 19 stable phát hành chính thức `<ViewTransition>` cho Vite SPA mà không cần cài `react@canary`.
>
> **Cơ sở tham chiếu quốc tế:**
>
> - [Vercel React View Transitions (`vercel-react-view-transitions`)](../../.agents/skills/vercel-react-view-transitions/SKILL.md)
> - [Mantine v9 — `Transition`, `Collapse` & `useReducedMotion`](https://mantine.dev/core/transition/)
> - [React Router v6 — View Transitions (`unstable_viewTransition`)](https://reactrouter.com/en/main/components/link#unstable_viewtransition)
> - [W3C CSS View Transitions Module Level 1 & 2](https://www.w3.org/TR/css-view-transitions-1/)

---

## MỤC LỤC

1. [Triết Lý Chuyển Động Không Gian & Cây Quyết Định Dual-Track](#1-triết-lý-chuyển-động-không-gian-cây-quyết-định-dual-track)
2. [Bộ 8 Quy Chuẩn SSOT `MOTION-001` Đến `MOTION-008`](#2-bộ-8-quy-chuẩn-ssot-motion-001-đến-motion-008)
3. [Case Study Chuẩn React 19 + Vite 5 + Mantine v9: View Transition Helper & `Transition`](#3-case-study-chuẩn-react-19-vite-5-mantine-v9-view-transition-helper-transition)
4. [Bộ CSS Recipes Chuẩn Cho View Transitions & CSS Modules](#4-bộ-css-recipes-chuẩn-cho-view-transitions-css-modules)
5. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#5-bảng-đối-chiếu-anti-pattern-vs-best-practice)
6. [Ánh Xạ Tooling Kiểm Toán CI](#6-ánh-xạ-tooling-kiểm-toán-ci)
7. [Checklist Định Lượng PR Review Gate (8 Tiêu Chí)](#7-checklist-định-lượng-pr-review-gate-8-tiêu-chí)

---

## 1. Triết Lý Chuyển Động Không Gian & Cây Quyết Định Dual-Track

Chuyển động (Motion) chỉ tồn tại để **truyền đạt mối quan hệ không gian hoặc tính liên tục** — nếu không thể diễn đạt rõ chuyển động truyền tải thông tin gì cho sinh viên khi chuyển câu hỏi hay mở chi tiết bài đăng, hãy bỏ nó. Mọi chuyển động trong **SQB HUST** chạy hoàn toàn trên GPU (`transform`, `opacity`) và tự động tắt khi người dùng bật `prefers-reduced-motion: reduce`.

```mermaid
flowchart TD
    NEED["Cần thêm chuyển động / chuyển cảnh UI"] --> REDUCE{"useReducedMotion() === true<br/>hoặc prefers-reduced-motion: reduce?"}
    REDUCE -- "Có" --> INSTANT["Hiển thị tức thì (duration = 0ms)<br/>tắt animation qua @media"]
    REDUCE -- "Không" --> TYPE{"Loại chuyển động?"}
    TYPE -- "Hiện / ẩn panel, drawer, giải thích đáp án" --> MANTINE["Track 1: Mantine Transition / Collapse<br/>(150ms–250ms, ease-out)"]
    TYPE -- "Hover / trạng thái active card" --> CSSMOD["Track 1: CSS Module transition<br/>(chỉ transform & opacity)"]
    TYPE -- "Chuyển route, shared element morph (avatar / post card)" --> VT["Track 2: document.startViewTransition<br/>+ src/styles/view-transitions.css [Active]<br/>(React ViewTransition [Target])"]
```

---

## 2. Bộ 8 Quy Chuẩn SSOT `MOTION-001` Đến `MOTION-008`

<a id="motion-001"></a>

### 2.1. `MOTION-001` — Tính Có Ý Nghĩa Không Gian & GPU-Only (`ERROR` · `[Active]`)

Mọi chuyển động phải phản ánh mối quan hệ không gian/thứ bậc giữa trạng thái cũ và mới, **chỉ animate các thuộc tính chạy trên GPU (`transform`, `opacity`)** trong ngân sách thời lượng **`150ms–300ms`** với `ease-out` (vào) / `ease-in-out` (di chuyển). Cấm animate `width`, `height`, `top`, `left`, `margin` gây layout thrashing.

<a id="motion-002"></a>

### 2.2. `MOTION-002` — Điều Hướng Có Hướng (Directional Navigation) (`WARN` · `[Active]`)

Chỉ dùng trượt có hướng (`nav-forward` / `nav-back`) cho điều hướng phân cấp (danh sách lớp học → chi tiết học phần, danh sách bài đăng → chi tiết bài viết) và luồng tuần tự có thứ tự rõ (bước Wizard, câu hỏi trước/sau trong bài thi). Điều hướng ngang giữa các tab dùng fade nhẹ hoặc hiển thị tức thì để tránh tạo cảm giác sai về độ sâu phân cấp.

<a id="motion-003"></a>

### 2.3. `MOTION-003` — Vị Trí Đặt Ranh Giới View Transition Chuẩn Xác (`ERROR` · `[Active/Target]`)

- Với `view-transition-name` trong CSS (`[Active]`): chỉ gắn trên chính phần tử đích có kích thước ổn định, không gắn trùng lên cả wrapper ngoài lẫn thẻ con bên trong.
- Với React `<ViewTransition>` (`[Target]`): đặt `<ViewTransition>` **trước mọi nút DOM** bọc nội dung thay đổi và không bọc lồng 2 tầng layout-level khiến `enter`/`exit` của trang con bị triệt tiêu.

<a id="motion-004"></a>

### 2.4. `MOTION-004` — Định Danh `view-transition-name` Độc Nhất Trên Trang (`ERROR` · `[Active]`)

Khi tạo hiệu ứng biến hình phần tử chung (ví dụ avatar người dùng hoặc thẻ bài đăng mở sang trang chi tiết), mỗi `view-transition-name` đang mount trên DOM tại cùng một thời điểm **bắt buộc duy nhất** (dùng định danh theo ID hoặc chỉ gắn trên đúng phần tử đang chuyển cảnh). Nếu hai phần tử đang hiển thị có cùng `view-transition-name`, trình duyệt sẽ hủy toàn bộ View Transition.

<a id="motion-005"></a>

### 2.5. `MOTION-005` — Khai Báo Opt-Out Có Chủ Đích Tránh Cross-Fade Thừa (`WARN` · `[Active/Target]`)

Chỉ kích hoạt View Transition cho thao tác chuyển cảnh do người dùng chủ động khởi phát (nhấp mở bài viết, chuyển bước Wizard, chuyển route chính). Không kích hoạt View Transition cho refetch nền của TanStack Query hoặc cập nhật tin nhắn STOMP liên tục để tránh nhòe hình ngoài ý muốn (khi dùng React `<ViewTransition>` `[Target]`, luôn đặt `default="none"`).

<a id="motion-006"></a>

### 2.6. `MOTION-006` — Bố Cục Trượt Thích Ứng & List Identity (`WARN` · `[Active]`)

Với khối mở/đóng cục bộ (như phần giải thích đáp án câu hỏi hoặc bình luận mở rộng), ưu tiên Mantine `<Collapse>` để phần tử bên dưới dịch chuyển mượt mà; danh sách động phải giữ `key={item.id}` ổn định và không animate hàng loạt trên danh sách ảo `@tanstack/react-virtual`.

<a id="motion-007"></a>

### 2.7. `MOTION-007` — Kiến Trúc Dual-Track Trên React 19 + Vite 5 + React Router v6 (`WARN` · `[Active/Target]`)

Không cài thêm thư viện animation bên thứ ba nặng (như Framer Motion hay GSAP) cho chuyển động UI tiêu chuẩn:

- **Track 1 (`[Active]`):** Mantine `<Transition>` / `<Collapse>` và CSS Modules cho dropdown, modal, panel ẩn/hiện cục bộ.
- **Track 2 (`[Active]` + `[Target]`):**
  - **`[Active]`:** `document.startViewTransition()` bọc an toàn qua helper kiểm tra khả năng hỗ trợ của trình duyệt + `unstable_viewTransition` trên React Router v6, kết hợp `src/styles/view-transitions.css`.
  - **`[Target]`:** React `<ViewTransition>` + `addTransitionType` khi React 19 stable hỗ trợ đầy đủ trên Vite SPA (khi chuyển sang `<ViewTransition>`, ngừng gọi trực tiếp `document.startViewTransition()` song song để tránh xung đột).

<a id="motion-008"></a>

### 2.8. `MOTION-008` — Quy Chuẩn An Toàn Chuyển Động Tiền Đình (`ERROR` · `[Active]`)

100% hoạt họa bắt buộc tôn trọng lựa chọn giảm chuyển động của hệ điều hành:

- Trong React component: đọc `const reduceMotion = useReducedMotion()` từ `@mantine/hooks`, truyền `duration={reduceMotion ? 0 : 200}` cho Mantine `<Transition>` và bỏ qua `document.startViewTransition` khi `reduceMotion === true`.
- Trong `src/styles/view-transitions.css` và `*.module.css`: luôn kèm `@media (prefers-reduced-motion: reduce)` vô hiệu hóa animation/transition.

---

## 3. Case Study Chuẩn React 19 + Vite 5 + Mantine v9: View Transition Helper & `Transition`

### Mẫu 1: Helper Chuyển Cảnh An Toàn Với Feature Detection & Reduced Motion (`[Active]`)

```tsx
// Incorrect: Gọi trực tiếp document.startViewTransition không kiểm tra hỗ trợ & bỏ qua reduced motion
function navigateBad(callback: () => void) {
  document.startViewTransition(callback)
}

// Correct: Helper an toàn cho Vite 5 + React Router v6 tôn trọng prefers-reduced-motion
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Group } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import { useTranslation } from 'react-i18next'

export function runSafeViewTransition(
  updateDom: () => void,
  reduceMotion: boolean
): void {
  if (
    reduceMotion ||
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function'
  ) {
    updateDom()
    return
  }

  document.startViewTransition(() => {
    flushSync(() => {
      updateDom()
    })
  })
}

export function QuestionNavigationActions({
  detailPath,
  onNextQuestion,
}: {
  detailPath: string
  onNextQuestion: () => void
}) {
  const { t } = useTranslation('exams')
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()

  const handleOpenDetail = () => {
    runSafeViewTransition(() => {
      navigate(detailPath)
    }, reduceMotion)
  }

  return (
    <Group justify="flex-end">
      <Button
        color="brand"
        onClick={() => runSafeViewTransition(onNextQuestion, reduceMotion)}
      >
        {t('actions.nextQuestion')}
      </Button>
      <Button
        component={Link}
        to={detailPath}
        unstable_viewTransition={!reduceMotion}
        variant="light"
        color="brand"
        onClick={(event) => {
          event.preventDefault()
          handleOpenDetail()
        }}
      >
        {t('actions.viewExplanation')}
      </Button>
    </Group>
  )
}
```

### Mẫu 2: Local Micro-Interaction Với Mantine `<Transition>` & `useReducedMotion` (`[Active]`)

```tsx
// Correct: Panel câu hỏi cục bộ dùng Mantine Transition + useReducedMotion (mantine.dev/core/transition/)
import { Paper, Stack, Text, Title, Transition } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import { useTranslation } from 'react-i18next'

export function ExamQuestionTransitionPanel({
  mounted,
  questionNumber,
  prompt,
}: {
  mounted: boolean
  questionNumber: number
  prompt: string
}) {
  const { t } = useTranslation('exams')
  const reduceMotion = useReducedMotion()

  return (
    <Transition
      mounted={mounted}
      transition="fade-up"
      duration={reduceMotion ? 0 : 200}
      timingFunction="ease-out"
    >
      {(transitionStyles) => (
        <Paper
          withBorder
          p="lg"
          radius="md"
          // rogym-convention-exempt: SEM-TOKEN-003 Mantine Transition render prop injects GPU transform/opacity styles until: 2027-06-30
          style={transitionStyles}
        >
          <Stack gap="xs">
            <Text size="xs" c="dimmed" fw={600}>
              {t('question.indexLabel', { index: questionNumber })}
            </Text>
            <Title order={2} size="h3">
              {prompt}
            </Title>
          </Stack>
        </Paper>
      )}
    </Transition>
  )
}
```

---

## 4. Bộ CSS Recipes Chuẩn Cho View Transitions & CSS Modules

### Recipe 1: Micro-Interaction Card Hover trong `*.module.css` (GPU-Only + Reduced Motion)

```css
/* QuestionCardMotion.module.css */
.card {
  transition:
    transform 180ms ease-out,
    border-color 180ms ease-out;

  @mixin hover {
    transform: translateY(rem(-2px));
    border-color: var(--mantine-primary-color-filled);
  }
}

@media (prefers-reduced-motion: reduce) {
  .card {
    transition: none;

    @mixin hover {
      transform: none;
    }
  }
}
```

### Recipe 2: Global View Transition Pseudo-Elements (`src/styles/view-transitions.css`)

```css
:root {
  --vt-duration-exit: 180ms;
  --vt-duration-enter: 220ms;
}

@keyframes vt-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@keyframes vt-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

::view-transition-old(root) {
  animation: var(--vt-duration-exit) ease-out both vt-fade-out;
}

::view-transition-new(root) {
  animation: var(--vt-duration-enter) ease-in both vt-fade-in;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
```

---

## 5. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống                                 | Anti-Pattern (Tránh)                                                                  | Best Practice (Chuẩn mực)                                                                                                      |
| :----------------------------------------- | :------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------- |
| Gọi View Transition trên Vite SPA          | Gọi thẳng `document.startViewTransition(...)` không kiểm tra feature & reduced motion | Dùng `runSafeViewTransition` kiểm tra feature detection + `useReducedMotion()` + `src/styles/view-transitions.css` (`MOTION-007`) |
| Thuộc tính CSS animation                   | Animate `height`, `width`, `margin`, `top` gây layout reflow                          | Chỉ animate `transform` và `opacity` trong `150ms–300ms` (`MOTION-001`)                                                        |
| Chuyển tab ngang (lateral)                 | Dùng hiệu ứng trượt trái/phải tạo cảm giác sai về độ sâu phân cấp                     | Dùng fade nhẹ hoặc hiển thị tức thì; chỉ trượt có hướng cho luồng phân cấp/tuần tự (`MOTION-002`)                              |
| Shared element trên danh sách nhiều card   | Gắn cùng 1 `view-transition-name` cố định cho tất cả các card đang hiển thị           | Chỉ gắn `view-transition-name` duy nhất theo ID cho phần tử đang tham gia chuyển cảnh (`MOTION-004`)                           |
| Chuyển động cho người nhạy cảm tiền đình   | Quên `@media (prefers-reduced-motion: reduce)` và bỏ qua `useReducedMotion()`         | Luôn tắt animation trong CSS và đặt `duration={reduceMotion ? 0 : 200}` (`MOTION-008`)                                         |

---

## 6. Ánh Xạ Tooling Kiểm Toán CI

| Hạng mục                                      | Công cụ (`@sqb/frontend`)                             | Lệnh thực thi                                     |
| :-------------------------------------------- | :---------------------------------------------------- | :------------------------------------------------ |
| Kiểm tra CSS Module hợp lệ, `rem()`, Zero-Hex | Stylelint + `scripts/check-ui-rules.mjs`              | `npm run stylelint && npm run ui:lint -- <files>` |
| Kiểm toán quy chuẩn A11y & Reduced Motion     | `scripts/audit-conventions.mjs` (`audit:a11y`)        | `npm run audit:strict`                            |
| Đảm bảo unit test không flaky vì animation    | Vitest 2.1 + `@test-utils` (`MantineProvider env="test"`) | `npm test`                                    |

---

## 7. Checklist Định Lượng PR Review Gate (8 Tiêu Chí)

- [ ] **1. GPU-Only & Duration Budget:** Chỉ animate `transform`/`opacity` trong khoảng `150ms–300ms` (`MOTION-001`).
- [ ] **2. Directional Consistency:** Trượt có hướng chỉ áp dụng cho luồng phân cấp/tuần tự, không dùng cho chuyển tab ngang (`MOTION-002`).
- [ ] **3. Placement Rule:** Không đặt trùng ranh giới chuyển cảnh nhiều tầng gây triệt tiêu hiệu ứng (`MOTION-003`).
- [ ] **4. Unique Names:** Mọi `view-transition-name` đang mount cùng lúc là duy nhất theo ID (`MOTION-004`).
- [ ] **5. Intentional Opt-Out:** Không kích hoạt View Transition cho background refetch TanStack Query hay sự kiện STOMP liên tục (`MOTION-005`).
- [ ] **6. Smooth Displacement:** Khối mở/đóng cục bộ dùng Mantine `<Collapse>` và giữ `key={item.id}` ổn định (`MOTION-006`).
- [ ] **7. Dual-Track Discipline:** Tuân thủ Dual-Track (`Transition`/`Collapse` + `document.startViewTransition` / `src/styles/view-transitions.css` `[Active]` và React `<ViewTransition>` `[Target]`), không cài thư viện animation ngoài (`MOTION-007`).
- [ ] **8. Mandatory Reduced Motion:** Tôn trọng 100% `useReducedMotion()` và `@media (prefers-reduced-motion: reduce)` (`MOTION-008`).
