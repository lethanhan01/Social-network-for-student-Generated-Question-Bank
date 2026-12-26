# Chuyên Đề 14: Giám Sát, Đo Lường Từ Xa (Telemetry) & Ghi Log (`OBS-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + React Router v6 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Security & Auth (`SEC-*`)](../03-quality-and-security/security-and-auth.md) | [API Contracts & Resilience (`API-*`)](../03-quality-and-security/api-contracts-and-resilience.md) | [Performance & Web Vitals (`PERF-*`)](./performance-and-web-vitals.md) | [Release & DevOps (`OPS-*`)](./release-and-devops.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **9 mã quy chuẩn `OBS-001` đến `OBS-009`**, chuẩn hóa Error Boundary React SPA theo Mantine v9, truy vết phân tán W3C `traceparent`, lọc sạch PII, Structured Logger và lộ trình RUM/Sentry trên Vercel.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [React 19 — Error Boundaries (`componentDidCatch`, `getDerivedStateFromError`)](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
> - [W3C Trace Context Specification (`traceparent`)](https://www.w3.org/TR/trace-context/)
> - [RFC 5424 — The Syslog Protocol (Log Severity Levels)](https://datatracker.ietf.org/doc/html/rfc5424)
> - [Sentry for React (Vite SPA)](https://docs.sentry.io/platforms/javascript/guides/react/)
> - [Vercel Analytics & Speed Insights](https://vercel.com/docs/speed-insights)

---

## MỤC LỤC

1. [Triết Lý Observability & Chuỗi Truy Vết Xuyên Dịch Vụ](#1-triết-lý-observability-chuỗi-truy-vết-xuyên-dịch-vụ)
2. [Bộ 9 Quy Chuẩn SSOT `OBS-001` Đến `OBS-009`](#2-bộ-9-quy-chuẩn-ssot-obs-001-đến-obs-009)
3. [Case Study Chuẩn Mantine v9: Error Boundary Fallback, POJO Context & W3C `traceparent`](#3-case-study-chuẩn-mantine-v9-error-boundary-fallback-pojo-context-w3c-traceparent)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate)

---

## 1. Triết Lý Observability & Chuỗi Truy Vết Xuyên Dịch Vụ

Mục tiêu của Observability trên **SQB HUST** là rút ngắn thời gian chẩn đoán sự cố (**MTTR**) bằng cách nối liền **lỗi giao diện trên trình duyệt** với **HTTP request / STOMP WebSocket trên Spring Boot Backend** thông qua chuỗi định danh W3C `traceparent` và `X-Correlation-ID`, đồng thời che chắn tuyệt đối PII của sinh viên và giảng viên.

```mermaid
flowchart LR
    ACT["Nền tảng Active trong Codebase<br/>ErrorBoundary + src/lib/trace-context.ts (traceparent)<br/>src/lib/logger.ts (RFC 5424) + src/utils/pii-masker.ts"] --> ST1["Chặng 1 Target — RUM & Edge Telemetry<br/>@vercel/analytics + @vercel/speed-insights<br/>navigator.sendBeacon cho Core Web Vitals"]
    ST1 --> ST2["Chặng 2 Target — Error Tracking<br/>@sentry/react (sampling phân cấp theo env)<br/>Hook beforeSend lọc sạch PII qua pii-masker"]
```

---

## 2. Bộ 9 Quy Chuẩn SSOT `OBS-001` Đến `OBS-009`

<a id="obs-001"></a>

### 2.1. `OBS-001` — Bắt Lỗi Tập Trung Bằng Root & Route `ErrorBoundary` (`ERROR` · `[Active]` / `[Target Phase 2: Mantine v9 Fallback]`)

Mọi lỗi runtime React chưa được xử lý phải đi qua `ErrorBoundary` tại gốc ứng dụng và từng phân vùng route lớn (`src/components/shared/error-boundary/ErrorBoundary.tsx`, `[Active]`, hỗ trợ `resetKeys`, `onReset`, `onError`):

- **`[Target Phase 2]`:** Khi migrate `ErrorBoundary.tsx` sang Mantine v9 Zero-Hex, giao diện dự phòng sử dụng `<Alert color="danger">`, `<Button color="brand">` thử lại và `<Button component={Link} to="/">` từ `react-router-dom` (tránh tải lại toàn trang bằng `window.location.href` khi router vẫn khỏe mạnh).
- Chỉ hiển thị stack trace chi tiết khi `import.meta.env.DEV === true`; ở production chỉ hiển thị thông báo thân thiện kèm mã tra cứu sự cố.

<a id="obs-002"></a>

### 2.2. `OBS-002` — Liên Kết Truy Vết Phân Tán W3C `traceparent` (`ERROR` · `[Active: src/lib/trace-context.ts]`)

Module **`src/lib/trace-context.ts`** (`[Active]`) cung cấp `createTraceHeaders()`, `generateTraceId()` (32 hex) và `generateSpanId()` (16 hex) chuẩn W3C Trace Context:

- Định dạng bắt buộc: **`traceparent: 00-<32-hex-traceId>-<16-hex-spanId>-01`** đi kèm `X-Correlation-ID: <traceId>`.
- Mọi lớp gọi HTTP (Axios interceptor) phải đính kèm header truy vết và bảo toàn `requestId` / `correlationId` trả về từ lỗi RFC 7807 (`src/lib/rfc7807-parser.ts`) để đối chiếu trực tiếp với log Backend.

<a id="obs-003"></a>

### 2.3. `OBS-003` — Cấu Hình `@sentry/react` Phân Cấp Theo Môi Trường (`WARN` · `[Target Standard]`)

Khi kích hoạt giám sát lỗi tập trung trên Vite SPA (`npm install @sentry/react`), bắt buộc phân tầng tỷ lệ lấy mẫu theo biến môi trường:

- `development`: tắt gửi event lên cloud (`enabled: false`).
- `preview` / `staging`: `tracesSampleRate: 0.5`.
- `production`: `tracesSampleRate: 0.1` để kiểm soát quota, thu thập 100% unhandled exceptions kèm `release` gắn với commit SHA / phiên bản SemVer.

<a id="obs-004"></a>

### 2.4. `OBS-004` — Lọc Bỏ Triệt Để PII Khỏi Log & Telemetry Payload (`ERROR` · `[Active: pii-masker.ts]` / `[Target: Sentry beforeSend]`)

- **`[Active]`:** Sử dụng **`src/utils/pii-masker.ts`** (`maskPII`, `maskObjectPII` cho `email`, `phone`, `citizenId`, `bankAccount`) và cơ chế redact tự động trong `src/lib/logger.ts` (`password`, `token`, `secret`, `accessToken`, `refreshToken`, `authorization`, `credential` → `[REDACTED]`) (đồng bộ [`SEC-004`](../03-quality-and-security/security-and-auth.md#sec-004)).
- **`[Target]`:** Khi gắn `@sentry/react`, mọi sự kiện gửi ra ngoài phải đi qua hook `beforeSend` gọi `maskObjectPII` và xóa sạch nội dung tin nhắn chat riêng tư, mã số sinh viên/CCCD hoặc token phiên.

<a id="obs-005"></a>

### 2.5. `OBS-005` — Tiêu Chuẩn Structured Logger (`WARN` · `[Active: src/lib/logger.ts]`)

Sử dụng thể hiện **`logger`** (`StructuredLogger` tại `src/lib/logger.ts`, `[Active]`) hỗ trợ phân cấp RFC 5424 (`debug`, `info`, `warn`, `error`), gắn ngữ cảnh qua `logger.withContext({ route, action, userId })`, tự động lọc khóa nhạy cảm và tắt hoàn toàn mức `debug` khi `import.meta.env.MODE === 'production'`.

<a id="obs-006"></a>

### 2.6. `OBS-006` — Giám Sát Người Dùng Thực (RUM) Qua `sendBeacon` (`WARN` · `[Target Standard]`)

Thu thập các chỉ số Core Web Vitals thực tế (LCP, INP, CLS, TTFB) và gửi bất đồng bộ bằng `navigator.sendBeacon()` trong sự kiện `visibilitychange` (hoặc qua `@vercel/speed-insights`) để không chặn luồng điều hướng hay đóng tab của trình duyệt.

<a id="obs-007"></a>

### 2.7. `OBS-007` — Chỉ Log Plain Objects (POJO), Cấm Circular DOM (`WARN` · `[Active]`)

Mọi dữ liệu truyền vào `logger` hoặc telemetry payload bắt buộc là **POJO** (Plain Old JavaScript Object chỉ gồm chuỗi, số, boolean và object/mảng phẳng đã lọc). Cấm truyền trực tiếp React `SyntheticEvent`, `HTMLElement`, `Window`, hay toàn bộ đối tượng `AxiosResponse` có tham chiếu vòng gây lỗi tuần tự hóa JSON.

<a id="obs-008"></a>

### 2.8. `OBS-008` — Khử Bỏ `console.log` Trong Production (`ERROR` · `[Active]` / `[Target: Vite esbuild.drop]`)

- **`[Active]`:** Cấm `console.log()` và `debugger` trong mã nguồn qua ESLint, `audit:strict` và [`STD-CLEAN-001`](../01-foundations/coding-standards.md#std-clean-001).
- **`[Target]`:** Cấu hình `esbuild: { drop: ['debugger'], pure: ['console.log', 'console.debug'] }` cho production build trong `vite.config.ts` như chốt chặn thứ hai (giữ `console.error` / `console.warn` phục vụ `StructuredLogger`).

<a id="obs-009"></a>

### 2.9. `OBS-009` — Đo Lường RUM Native Trên Vercel (`WARN` · `[Target Standard]`)

Vì `@sqb/frontend` có mục tiêu triển khai trên **Vercel** (`vercel.json`), ưu tiên tích hợp **`@vercel/analytics`** và **`@vercel/speed-insights`** (chế độ React SPA) nạp trì hoãn sau lần vẽ đầu tiên (`PERF-013`) để theo dõi Core Web Vitals thực tế theo từng tuyến đường với chi phí bundle tối thiểu.

---

## 3. Case Study Chuẩn Mantine v9: Error Boundary Fallback, POJO Context & W3C `traceparent`

### Mẫu 1: Giao Diện Fallback Của `ErrorBoundary` Chuẩn Mantine v9 Zero-Hex

```tsx
// Correct: Fallback UI chuẩn Mantine v9 cho ErrorBoundary (không raw HTML, không hex)
import { Link } from 'react-router-dom'
import { Alert, Button, Container, Group, Stack, Text } from '@mantine/core'
import { IconAlertTriangle, IconHome, IconRefresh } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'

export function ErrorBoundaryFallback({
  correlationId,
  onReset,
}: {
  correlationId?: string
  onReset: () => void
}) {
  const { t } = useTranslation('common')

  return (
    <Container size="sm" py="xl">
      <Alert
        color="danger"
        variant="light"
        title={t('errorBoundary.title', 'Đã xảy ra sự cố không mong muốn')}
        icon={<IconAlertTriangle size={20} stroke={1.5} aria-hidden="true" />}
      >
        <Stack gap="md">
          <Text size="sm">
            {t(
              'errorBoundary.description',
              'Không thể hiển thị phân vùng này. Vui lòng thử tải lại hoặc quay về trang chủ.'
            )}
          </Text>
          {correlationId ? (
            <Text size="xs" c="dimmed" ff="monospace">
              {t('errorBoundary.traceLabel', 'Mã tra cứu')}: {correlationId}
            </Text>
          ) : null}
          <Group gap="sm">
            <Button
              color="brand"
              size="sm"
              leftSection={<IconRefresh size={16} stroke={1.5} aria-hidden="true" />}
              onClick={onReset}
            >
              {t('actions.retry', 'Thử lại')}
            </Button>
            <Button
              component={Link}
              to="/"
              variant="default"
              size="sm"
              leftSection={<IconHome size={16} stroke={1.5} aria-hidden="true" />}
            >
              {t('actions.backHome', 'Về trang chủ')}
            </Button>
          </Group>
        </Stack>
      </Alert>
    </Container>
  )
}
```

### Mẫu 2: Chuẩn Hóa POJO Context Sạch PII & Sinh Header W3C `traceparent`

```ts
// Incorrect: Log nguyên object chứa PII hoặc DOM event bằng console.log
function badTelemetry(event: unknown, studentEmail: string) {
  console.log({ event, studentEmail })
}

// Correct: Tạo POJO error context sạch PII + sinh header W3C traceparent
export interface SafeErrorContext {
  name: string
  status?: number
  code?: string
  correlationId?: string
  route: string
}

interface StructuredApiError {
  name: string
  status: number
  code?: string
  correlationId?: string
}

function isStructuredApiError(err: unknown): err is StructuredApiError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
  )
}

export function buildSafeErrorContext(error: unknown, route: string): SafeErrorContext {
  if (isStructuredApiError(error)) {
    return {
      name: error.name,
      status: error.status,
      code: error.code,
      correlationId: error.correlationId,
      route,
    }
  }

  return {
    name: error instanceof Error ? error.name : 'UnknownError',
    route,
  }
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function createW3cTraceparent(): string {
  const traceId = randomHex(16)
  const spanId = randomHex(8)
  return `00-${traceId}-${spanId}-01`
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--------- | :------------------- | :------------------------ |
| Điều hướng về trang chủ trong `ErrorBoundary` | Ép tải lại toàn trang bằng `window.location.href = '/'` | Dùng `<Button component={Link} to="/">` từ `react-router-dom` kèm nút `onReset` (`OBS-001`) |
| Ghi log ngữ cảnh lỗi người dùng | Truyền nguyên đối tượng `user` (chứa email, SĐT, CCCD) hoặc `SyntheticEvent` | Chỉ log POJO đã chọn lọc, che PII qua `maskObjectPII` và `logger` (`OBS-004`, `OBS-007`) |
| Gỡ lỗi nhanh trên nhánh tính năng | Để sót `console.log(response)` hoặc `debugger` khi mở PR | Dùng `logger.debug(...)` trong phát triển và xóa log thừa trước commit (`OBS-005`, `OBS-008`) |
| Gọi API không có mã truy vết | Gửi request Axios trần không có `traceparent` / `X-Correlation-ID` | Tự động gắn `createTraceHeaders()` và giữ `correlationId` trong lỗi RFC 7807 (`OBS-002`) |
| Gửi sự kiện RUM khi người dùng rời trang | Gọi `fetch()` đồng bộ hoặc không dùng `sendBeacon` gây rớt dữ liệu | Gửi qua `navigator.sendBeacon()` hoặc `@vercel/speed-insights` sau hydration (`OBS-006`, `OBS-009`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate

### Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm toán | Công cụ | Lệnh thực thi |
| :----------------- | :------ | :------------ |
| Chặn `console.log()` & kiểm tra kiểu dữ liệu telemetry | ESLint + TypeScript (`tsc --noEmit`) | `npm run type-check && npm run lint` |
| Kiểm tra quy tắc kiến trúc & bảo mật PII | SQB Convention Auditor | `npm run audit:strict` |
| Kiểm tra UI `ErrorBoundary` chuẩn Mantine v9 Zero-Hex | `scripts/check-ui-rules.mjs` | `npm run ui:lint -- <files>` |
| Kiểm thử đơn vị `trace-context`, `logger`, `pii-masker`, `ErrorBoundary` | Vitest 2.1 | `npm test` |

### Checklist Định Lượng PR Review Gate (8 Tiêu Chí)

- [ ] **1. Resilient Error Boundaries:** Màn hình gốc và phân vùng route có `ErrorBoundary` hỗ trợ reset an toàn và hiển thị mã tra cứu, không lộ stack trace ở production (`OBS-001`).
- [ ] **2. Trace Continuity:** Mọi request mới đi qua lớp HTTP gắn W3C `traceparent` + `X-Correlation-ID` và bảo toàn `correlationId` khi xử lý lỗi (`OBS-002`).
- [ ] **3. Zero PII Leaks:** Không truyền email, SĐT, CCCD, nội dung tin nhắn riêng tư hay token vào log hoặc telemetry payload (`OBS-004`).
- [ ] **4. Structured Logger:** Sử dụng `src/lib/logger.ts` với ngữ cảnh cấu trúc thay cho `console.*` rải rác (`OBS-005`).
- [ ] **5. POJO-Only Payloads:** Không log `HTMLElement`, `SyntheticEvent` hay object có tham chiếu vòng (`OBS-007`).
- [ ] **6. Zero Debug Console:** Không còn `console.log()` hoặc `debugger` trong diff PR (`OBS-008`).
- [ ] **7. Non-Blocking RUM & Target Discipline:** Telemetry/Sentry chạy bất đồng bộ sau lần vẽ đầu và chỉ import sau khi cài gói chính thức trong `package.json` (`OBS-003`, `OBS-006`, `OBS-009`).
- [ ] **8. Static & Unit Gate:** Đạt 0 lỗi với `npm run type-check`, `npm run lint`, `npm run audit:strict`, và `npm test`.
