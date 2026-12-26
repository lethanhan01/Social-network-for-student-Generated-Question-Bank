# Chuyên Đề 15: Quốc Tế Hóa & Bản Địa Hóa (`I18N-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + React Router v6 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Coding Standards (`STD-TIME-*`)](../01-foundations/coding-standards.md) | [Design System & Styling (`SEM-*`)](../02-ui-and-design-system/design-system-and-styling.md) | [Performance & Web Vitals (`PERF-*`)](./performance-and-web-vitals.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **9 mã quy chuẩn `I18N-001` đến `I18N-009`**, chuẩn hóa kiến trúc đa ngôn ngữ **`react-i18next` (`vi` + `ja`, 7 namespaces `[Active]`)**, `Intl.*` hoisting và bố cục đa hướng với Mantine `<DirectionProvider>`.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [`react-i18next` & `i18next` Official Documentation](https://react.i18next.com/)
> - [MDN Web Docs — `Intl.DateTimeFormat`, `Intl.NumberFormat` & CSS Logical Properties](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl)
> - [Mantine v9 — Right-to-Left (RTL) & `DirectionProvider`](https://mantine.dev/guides/rtl/)

---

## MỤC LỤC

1. [Kiến Trúc Đa Ngôn Ngữ `react-i18next` & 7 Namespaces Trong SQB HUST](#1-kiến-trúc-đa-ngôn-ngữ-react-i18next-7-namespaces-trong-sqb-hust)
2. [Bộ 9 Quy Chuẩn SSOT `I18N-001` Đến `I18N-009`](#2-bộ-9-quy-chuẩn-ssot-i18n-001-đến-i18n-009)
3. [Case Study Chuẩn Mantine v9: `useTranslation()`, Hoisted `Intl.*` & CSS Logical Properties](#3-case-study-chuẩn-mantine-v9-usetranslation-hoisted-intl-css-logical-properties)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate)

---

## 1. Kiến Trúc Đa Ngôn Ngữ `react-i18next` & 7 Namespaces Trong SQB HUST

**SQB HUST** vận hành song ngữ **`vi` (mặc định)** và **`ja` (tiếng Nhật)** ngay trong production thông qua `i18next` + `react-i18next` + `i18next-browser-languagedetector` (`src/lib/i18n.ts`). Toàn bộ từ điển được tách theo **7 namespaces nghiệp vụ** và nạp lười theo nhu cầu để giữ gói tải ban đầu gọn nhẹ:

```mermaid
flowchart TD
    I18N["src/lib/i18n.ts (react-i18next · Active)<br/>supportedLngs: vi, ja · fallbackLng: vi"] --> EAGER["Nạp sẵn ban đầu (Eager)<br/>src/locales/vi/common.json"]
    I18N --> LAZY["dynamicLocaleBackend + preloadNamespaces()<br/>Nạp động theo route & ngôn ngữ đã chọn"]
    LAZY --> NS1["Nghiệp vụ học thuật & xã hội<br/>academic · auth · chat · portal"]
    LAZY --> NS2["Tương tác & biểu mẫu<br/>gamification · validation · ja/common"]
    I18N --> FMT["Chuẩn hóa dữ liệu địa phương<br/>Intl.NumberFormat + Intl.DateTimeFormat (Asia/Ho_Chi_Minh)<br/>Mantine DirectionProvider + CSS Logical Properties"]
```

---

## 2. Bộ 9 Quy Chuẩn SSOT `I18N-001` Đến `I18N-009`

<a id="i18n-001"></a>

### 2.1. `I18N-001` — Zero Hardcoded UI Strings Qua `react-i18next` (`ERROR` · `[Active]`)

100% văn bản hiển thị giao diện (nhãn nút, tiêu đề trang, trạng thái rỗng, thông báo lỗi validation, toast thông báo) bắt buộc đi qua hook `useTranslation()` (hoặc `i18n.t()` ở tầng utility ngoài React) với hệ từ điển song ngữ **`vi` + `ja`** gồm **7 namespaces** tại `src/locales/{vi,ja}/`:

- `academic`, `auth`, `chat`, `common`, `gamification`, `portal`, `validation`.
- Khi bổ sung khóa mới vào `src/locales/vi/<ns>.json`, bắt buộc đồng bộ khóa tương ứng vào `src/locales/ja/<ns>.json` trong cùng PR.

<a id="i18n-002"></a>

### 2.2. `I18N-002` — Cấu Trúc Khóa Dịch Phân Cấp Rõ Nghĩa (`WARN` · `[Active]`)

Tổ chức khóa dịch theo cấu trúc phân cấp `[namespace]:[domain].[screen].[element]` (ví dụ `academic:exam.summary.scoreLabel`, `chat:composer.placeholder`, `validation:required.email`). Cấm đặt khóa phẳng chung chung (`title1`, `btnOk`) gây xung đột ngữ nghĩa giữa các màn hình.

<a id="i18n-003"></a>

### 2.3. `I18N-003` — Bản Địa Hóa Số & Tiền Tệ Qua `Intl.NumberFormat` (`ERROR` · `[Active: formatters.ts / currency.ts]`)

Mọi số liệu thống kê (điểm thi, phần trăm chính xác, số dư xu gamification, giá trị tiền tệ) bắt buộc định dạng qua `Intl.NumberFormat` tập trung tại **`src/utils/formatters.ts`** và **`src/utils/currency.ts`** (`formatCurrency`, `formatVnd`, `formatVndCompact`, `formatNumber`) với mã tiền tệ ISO 4217 chuẩn (`VND`, `JPY`). Cấm nối tay `"đ"` hoặc định dạng dấu phân cách hàng nghìn bằng regex.

<a id="i18n-004"></a>

### 2.4. `I18N-004` — Bản Địa Hóa Ngày Giờ Tường Minh `Asia/Ho_Chi_Minh` (`ERROR` · `[Active: src/utils/date.ts]`)

Mọi mốc thời gian ISO-8601 UTC từ Spring Boot Backend bắt buộc hiển thị qua `Intl.DateTimeFormat` với múi giờ tường minh **`timeZone: 'Asia/Ho_Chi_Minh'`** (tập trung tại `src/utils/date.ts`: `formatDate`, `formatDateTime`, `formatTime`, `toDateInput`, `toDateTimeLocalInput`, `localDateTimeInputToIso`), đảm bảo giờ thi và hạn nộp bài nhất quán bất kể cấu hình múi giờ trên máy sinh viên.

<a id="i18n-005"></a>

### 2.5. `I18N-005` — Bố Cục Đa Hướng Với Mantine `<DirectionProvider>` & CSS Logical Properties (`WARN` · `[Active]`)

Bọc ứng dụng bằng Mantine **`<DirectionProvider>`** (`https://mantine.dev/guides/rtl/`) khi hỗ trợ đảo hướng tài liệu, đồng thời sử dụng CSS Logical Properties trong `*.module.css` (`padding-inline`, `margin-inline-start`, `border-inline-start`, `inset-inline-end`, `text-align: start`) cùng Mantine style props logic (`ps`, `pe`, `ms`, `me`) thay cho thuộc tính vật lý `left`/`right`.

<a id="i18n-006"></a>

### 2.6. `I18N-006` — Nạp Lười Namespace & Locale `ja` Trên `i18next` (`WARN` · `[Active: src/lib/i18n.ts]`)

Giữ nguyên cơ chế **`dynamicLocaleBackend`** và **`preloadNamespaces()`** trong `src/lib/i18n.ts`: chỉ đóng gói sẵn `src/locales/vi/common.json` vào bundle khởi động; toàn bộ các tệp `src/locales/ja/*.json` và 6 namespace nghiệp vụ còn lại của `vi` được nạp động qua dynamic `import()` khi người dùng chuyển ngôn ngữ hoặc mở route tương ứng (`PERF-002`).

<a id="i18n-007"></a>

### 2.7. `I18N-007` — Số Nhiều & Nội Suy Biến Qua `i18next` (`WARN` · `[Active]`)

Xử lý biến động và số nhiều bằng cơ chế nội suy có tên (`{{count}}`, `{{subjectName}}`) và hậu tố số nhiều chuẩn `i18next` (`_zero`, `_one`, `_other`) thay vì ghép chuỗi thủ công bằng toán tử `+` (tránh sai trật tự ngữ pháp giữa tiếng Việt và tiếng Nhật). Giữ `interpolation: { escapeValue: false }` vì React đã tự escape văn bản trong JSX.

<a id="i18n-008"></a>

### 2.8. `I18N-008` — Khóa Dịch Type-Safe & Fallback Về `vi` (`WARN` · `[Active: fallbackLng]` / `[Target: Type Augmentation]`)

- **`[Active]`:** Cấu hình `fallbackLng: 'vi'` và `supportedLngs: ['vi', 'ja']` trong `src/lib/i18n.ts` đảm bảo không bao giờ lộ khóa thô nếu thiếu một bản dịch tiếng Nhật.
- **`[Target]`:** Bổ sung `declare module 'i18next'` (`CustomTypeOptions`) ánh xạ trực tiếp kiểu JSON của 7 namespaces `vi` để TypeScript kiểm tra tồn tại khóa dịch ngay lúc biên dịch (`npm run type-check`).

<a id="i18n-009"></a>

### 2.9. `I18N-009` — Hoisting & Cache Instance `Intl.*` Khỏi Vòng Lặp Render (`ERROR` · `[Active: formatters.ts]`)

Khởi tạo `new Intl.DateTimeFormat(...)` và `new Intl.NumberFormat(...)` **một lần ở module scope** hoặc tái sử dụng qua bộ đệm `Map` (như `numberFormatCache` và `dateTimeFormatCache` trong `src/utils/formatters.ts`). Tuyệt đối không khởi tạo mới `new Intl.*` bên trong thân component render hay vòng lặp `.map()`.

---

## 3. Case Study Chuẩn Mantine v9: `useTranslation()`, Hoisted `Intl.*` & CSS Logical Properties

```tsx
// Incorrect: Chuỗi giao diện cứng và khởi tạo Intl.* ngay bên trong render
function BadExamScoreCard({ ratio, submittedAt }: { ratio: number; submittedAt: string }) {
  const pct = new Intl.NumberFormat('vi-VN', { style: 'percent' }).format(ratio)
  const dt = new Intl.DateTimeFormat('vi-VN').format(new Date(submittedAt))
  return (
    <Text>
      Điểm bài thi: {pct} - Nộp lúc {dt}
    </Text>
  )
}

// Correct: react-i18next + Hoisted Intl.* (Asia/Ho_Chi_Minh) + Mantine v9 Zero-Hex
import { Badge, Group, Paper, Stack, Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import classes from './ExamScoreCard.module.css'

const PERCENT_FORMATTERS: Record<string, Intl.NumberFormat> = {
  vi: new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 0 }),
  ja: new Intl.NumberFormat('ja-JP', { style: 'percent', maximumFractionDigits: 0 }),
}

const DATE_FORMATTERS: Record<string, Intl.DateTimeFormat> = {
  vi: new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }),
  ja: new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }),
}

function formatExamDate(isoUtc: string, lang: string): string {
  const parsed = new Date(isoUtc)
  if (Number.isNaN(parsed.getTime())) return ''
  const formatter = DATE_FORMATTERS[lang] ?? DATE_FORMATTERS.vi
  return formatter.format(parsed)
}

export function ExamScoreCard({
  courseTitle,
  scoreRatio,
  submittedAtIso,
}: {
  courseTitle: string
  scoreRatio: number
  submittedAtIso: string
}) {
  const { t, i18n } = useTranslation('academic')
  const langKey = i18n.language.startsWith('ja') ? 'ja' : 'vi'
  const percentFormatter = PERCENT_FORMATTERS[langKey] ?? PERCENT_FORMATTERS.vi

  return (
    <Paper withBorder p="md" radius="md" className={classes.card}>
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            {courseTitle}
          </Text>
          <Badge color="success" variant="light">
            {percentFormatter.format(scoreRatio)}
          </Badge>
        </Group>
        <Text component="time" dateTime={submittedAtIso} size="xs" c="dimmed">
          {t('exam.submittedAt', {
            time: formatExamDate(submittedAtIso, langKey),
          })}
        </Text>
      </Stack>
    </Paper>
  )
}
```

```css
/* ExamScoreCard.module.css — Chuẩn CSS Logical Properties sẵn sàng DirectionProvider */
.card {
  padding-inline: var(--mantine-spacing-md);
  border-inline-start: rem(3px) solid var(--mantine-primary-color-filled);
  text-align: start;
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--------- | :------------------- | :------------------------ |
| Viết nhãn nút và thông báo lỗi | Ghi chuỗi tiếng Việt cứng trong JSX (`"Lưu câu hỏi"`) | Dùng `useTranslation('<ns>')` đồng bộ khóa tại `vi` và `ja` (`I18N-001`, `I18N-002`) |
| Định dạng ngày giờ bài thi trong danh sách | Gọi `new Intl.DateTimeFormat('vi-VN')` trong `.map()` bỏ quên `timeZone` | Dùng `Intl.DateTimeFormat` hoisted/cached kèm `timeZone: 'Asia/Ho_Chi_Minh'` (`I18N-004`, `I18N-009`) |
| Định dạng điểm số hoặc số dư xu/VND | Ghép chuỗi `${amount} đ` hoặc regex thêm dấu phẩy | Dùng `formatVnd`, `formatNumber` từ `src/utils/formatters.ts` / `currency.ts` (`I18N-003`) |
| Nhập toàn bộ từ điển `ja` vào bundle chính | Import tĩnh 14 tệp JSON `vi`/`ja` ngay tại `src/lib/i18n.ts` | Giữ `dynamicLocaleBackend` nạp lười `ja` và namespace theo route (`I18N-006`) |
| Viết spacing và viền theo hướng trái/phải | `padding-left: var(--mantine-spacing-md); text-align: left;` | Dùng `padding-inline-start`, `border-inline-start`, `text-align: start` + `<DirectionProvider>` (`I18N-005`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate

### Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm toán | Công cụ | Lệnh thực thi |
| :----------------- | :------ | :------------ |
| Kiểm tra kiểu hàm format & `AppNamespace` | TypeScript (`tsc --noEmit`) | `npm run type-check` |
| Kiểm tra CSS Logical Properties & Zero-Hex | Stylelint + `scripts/check-ui-rules.mjs` | `npm run stylelint && npm run ui:lint -- <files>` |
| Kiểm thử đơn vị `formatters.ts`, `currency.ts`, `date.ts`, `notification-i18n.ts` | Vitest 2.1 | `npm test` |
| Kiểm toán quy ước toàn dự án | SQB Convention Auditor | `npm run audit:strict` |

### Checklist Định Lượng PR Review Gate (8 Tiêu Chí)

- [ ] **1. Zero Hardcoded Strings:** Mọi chuỗi hiển thị mới sử dụng `useTranslation()` thuộc đúng 1 trong 7 namespaces (`academic`, `auth`, `chat`, `common`, `gamification`, `portal`, `validation`) (`I18N-001`).
- [ ] **2. Locale Parity (`vi` + `ja`):** Mọi khóa dịch thêm vào `src/locales/vi/*.json` đều có khóa tương ứng trong `src/locales/ja/*.json` (`I18N-001`, `I18N-002`).
- [ ] **3. Standard Number/Currency:** Số và tiền tệ đi qua `Intl.NumberFormat` (`src/utils/formatters.ts` / `currency.ts`), không nối ký hiệu thủ công (`I18N-003`).
- [ ] **4. Timezone-Safe Dates:** Mọi định dạng ngày giờ khai báo tường minh `timeZone: 'Asia/Ho_Chi_Minh'` (`I18N-004`).
- [ ] **5. Hoisted `Intl.*`:** Không gọi `new Intl.DateTimeFormat` hay `new Intl.NumberFormat` bên trong render hoặc `.map()` (`I18N-009`).
- [ ] **6. Logical CSS & RTL Ready:** Ưu tiên `padding-inline`, `margin-inline`, `border-inline-start`, `ps`/`pe`/`ms`/`me` tương thích `<DirectionProvider>` (`I18N-005`).
- [ ] **7. Lazy Locale Bundles:** Không import tĩnh các tệp `src/locales/ja/*.json` vào entry chunk (`I18N-006`).
- [ ] **8. Static & Unit Gate:** Pass `npm run type-check`, `npm run stylelint`, `npm run ui:lint -- <files>`, và `npm test`.
