# Chuyên Đề 12: Bảo Mật Giao Diện & Quản Trị Phiên (`SEC-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [API Contracts & Resilience (`API-*`)](./api-contracts-and-resilience.md) | [State Management](../01-foundations/state-management.md) | [Observability & Telemetry (`OBS-*`)](../04-performance-and-ops/observability-and-telemetry.md) | [Release & DevOps (`OPS-*`)](../04-performance-and-ops/release-and-devops.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **11 mã quy chuẩn `SEC-001` đến `SEC-011`**, phân tách trung thực giữa cơ chế bảo mật đang vận hành (`[Active]`) trên SPA Vite 5 + React Router v6 và chuẩn mục tiêu (`[Target Standard]`) cần hoàn thiện cùng Backend.  
> **Cơ sở tham chiếu quốc tế:**
>
> - [OWASP Top 10 & OWASP Cheat Sheet Series (XSS, CSRF, Session Management)](https://cheatsheetseries.owasp.org/)
> - [RFC 6749 / RFC 7519 — OAuth 2.0 & JSON Web Token (JWT)](https://datatracker.ietf.org/doc/html/rfc7519)
> - [MDN Web Docs — Content Security Policy (CSP) & Security Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
> - [DOMPurify — XSS Sanitizer for HTML](https://github.com/cure53/DOMPurify)

---

## MỤC LỤC

1. [Triết Lý Bảo Mật Defense-in-Depth & Luồng Xác Thực SPA SQB HUST](#1-triết-lý-bảo-mật-defense-in-depth-luồng-xác-thực-spa-sqb-hust)
2. [Bộ 11 Quy Chuẩn SSOT `SEC-001` Đến `SEC-011` (OWASP)](#2-bộ-11-quy-chuẩn-ssot-sec-001-đến-sec-011-owasp)
3. [Case Study Tự Chứa: `DOMPurify`, `getSafeNext`, Safe Link, RBAC Guard & Clean Session Purge](#3-case-study-tự-chứa-dompurify-getsafenext-safe-link-rbac-guard-clean-session-purge)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (10 Tiêu Chí)](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate-10-tiêu-chí)

---

## 1. Triết Lý Bảo Mật Defense-in-Depth & Luồng Xác Thực SPA SQB HUST

Trình duyệt luôn là môi trường không tin cậy (**Untrusted Client**). **SQB HUST (`@sqb/frontend`)** áp dụng nguyên tắc **Defense-in-Depth**: làm sạch mọi chuỗi HTML động qua `DOMPurify`, thiết lập HTTP Security Headers ở biên triển khai (`nginx.conf` và `vercel.json`), điều phối xoay vòng token 401 bằng hàng đợi Mutex duy nhất trong `src/services/api.ts`, dọn sạch toàn bộ phiên (Zustand `authStore` + `queryClient.clear()` + ngắt kết nối STOMP WebSocket) khi đăng xuất, và luôn xem phân quyền trên React Router là lớp UX trong khi Spring Boot Backend chịu trách nhiệm kiểm soát RBAC cuối cùng.

```mermaid
sequenceDiagram
    actor User as Sinh viên / Giảng viên / Admin
    participant Guard as React Router ProtectedRoute (UX Guard)
    participant Store as Zustand authStore + onLogout
    participant Axios as Axios Interceptor (src/services/api.ts)
    participant BE as Spring Boot Backend + STOMP WS

    User->>Guard: Truy cập route (/student/*, /teacher/*)
    alt Chưa xác thực hoặc sai vai trò (STUDENT/LECTURER/ADMIN)
        Guard-->>User: Chuyển hướng /login?next=<safePath> hoặc trang quyền hạn
    else Hợp lệ UX Guard
        Guard-->>Axios: Cho phép tải trang & gọi domain service
        Axios->>BE: Request (Authorization: Bearer + X-Device-Id)
        alt 401 Unauthorized (token hết hạn)
            Axios->>BE: POST /auth/refresh (Mutex refreshPromise — 1 lần duy nhất)
            alt Refresh thành công
                Axios->>BE: Replay request gốc với access_token mới
            else Refresh thất bại
                Axios->>Store: clearAuth() -> notifyLogout()
                Store-->>User: Xóa Auth + queryClient.clear() + STOMP disconnect
            end
        end
    end
```

---

## 2. Bộ 11 Quy Chuẩn SSOT `SEC-001` Đến `SEC-011` (OWASP)

<a id="sec-001"></a>

### 2.1. `SEC-001` — Cấm Render HTML Thô Không Sanitize (`ERROR` · `[Active]`)

Thư viện `dompurify` (`^3.4.17`) đã cài đặt sẵn trong `package.json` (`[Active]`). Tuyệt đối cấm sử dụng `dangerouslySetInnerHTML` trực tiếp với dữ liệu do người dùng nhập (nội dung câu hỏi trắc nghiệm, lời giải thích, bài đăng diễn đàn, ghi chú giảng viên) hoặc phản hồi từ AI refine. Mọi chuỗi HTML phong phú bắt buộc đi qua `DOMPurify.sanitize()` với whitelist thẻ/thuộc tính chặt chẽ (kiểm soát bởi rule `NO_DANGEROUS_HTML`).

<a id="sec-002"></a>

### 2.2. `SEC-002` — Cấu Hình Content Security Policy (CSP) Chặt Chẽ (`ERROR` · `[Target Standard]`)

Bổ sung header `Content-Security-Policy` tại cả [`nginx.conf`](../../nginx.conf) (Docker/Nginx production) và [`vercel.json`](../../vercel.json) (Vercel edge): khóa `default-src 'self'`, giới hạn `connect-src` chỉ tới API `/api/v1`, STOMP WebSocket (`wss:`), và media Cloudflare R2 hợp lệ; đặt `frame-ancestors 'none'`, `object-src 'none'`, và loại bỏ hoàn toàn `'unsafe-eval'`.

<a id="sec-003"></a>

### 2.3. `SEC-003` — Quản Trị Token An Toàn: Hiện Trạng `authStore` & Lộ Trình HttpOnly Cookie (`ERROR` · `[Active Transition / Target Standard]`)

- **Hiện trạng đang vận hành (`[Active]`):** [`src/stores/authStore.ts`](../../src/stores/authStore.ts) hiện sử dụng Zustand `persist` lưu vào `sessionStorage` (`sqb-auth-storage`, gồm `user`, `token`, `refreshToken`, `isAuthenticated`), gắn header `Authorization: Bearer <token>` và `withCredentials: true` trong [`src/services/api.ts`](../../src/services/api.ts) kết hợp Mutex 401 refresh. Tuyệt đối **không** lưu token vào `localStorage` hay biến toàn cục `window`.
- **Chuẩn mục tiêu cần chuyển đổi (`[Target Standard]`):** Khi Backend hỗ trợ cấp/xoay vòng `Refresh Token` qua cookie `HttpOnly; Secure; SameSite=Strict`, gỡ bỏ `token` và `refreshToken` khỏi `partialize` của Zustand `persist`, chỉ giữ `accessToken` ngắn hạn trong bộ nhớ (in-memory state) để triệt tiêu nguy cơ đánh cắp token dài hạn qua XSS.

<a id="sec-004"></a>

### 2.4. `SEC-004` — Che Giấu Dữ Liệu Định Danh Cá Nhân PII (`ERROR` · `[Active]`)

Tiện ích [`src/utils/pii-masker.ts`](../../src/utils/pii-masker.ts) (`maskPhone`, `maskEmail`, `maskCitizenId`, `maskBankAccount`, `maskPII`, `maskObjectPII`) đã sẵn sàng và có unit test (`[Active]`). Dữ liệu nhạy cảm của sinh viên/giảng viên (email HUST, số điện thoại, CCCD, tài khoản ngân hàng, nội dung tin nhắn riêng) không bao giờ được ghi ra `console.*`, đưa lên URL query string, hay đẩy nguyên bản vào telemetry/logs.

<a id="sec-005"></a>

### 2.5. `SEC-005` — Phòng Chống Tấn Công Clickjacking (`ERROR` · `[Active / Target]`)

- **Đang áp dụng (`[Active]`):** [`nginx.conf`](../../nginx.conf) đã cấu hình `add_header X-Frame-Options "DENY" always;` và [`vercel.json`](../../vercel.json) đã cấu hình `X-Frame-Options: SAMEORIGIN`.
- **Chuẩn đồng bộ (`[Target Standard]`):** Nâng cấp `vercel.json` đồng nhất về `DENY` và kết hợp chỉ thị CSP `frame-ancestors 'none'` để chặn triệt để nhúng ứng dụng vào `<iframe>` trái phép.

<a id="sec-006"></a>

### 2.6. `SEC-006` — Phòng Chống DOM Clobbering & Prototype Pollution (`WARN` · `[Active]`)

Không gộp trực tiếp object chưa kiểm định từ JSON, URL params, hoặc WebSocket payload vào state/cấu hình. Luôn loại trừ các khóa nguy hiểm (`__proto__`, `constructor`, `prototype`), ưu tiên `Map` hoặc `Object.hasOwn()` thay cho tra cứu động trên prototype, và xác thực dữ liệu đầu vào bằng **Zod v4**.

<a id="sec-007"></a>

### 2.7. `SEC-007` — Bảo Mật Liên Kết Ngoài & Chống Open Redirect (`ERROR` · `[Active]`)

- **Liên kết mở tab mới:** 100% đường dẫn ngoài dùng Mantine `<Anchor href="..." target="_blank" rel="noopener noreferrer">` chống Reverse Tabnabbing (kiểm soát cứng bởi rule `NO_UNSAFE_TARGET_BLANK`).
- **Chống Open Redirect:** Mọi tham số điều hướng sau đăng nhập `?next=` bắt buộc lọc qua hàm `getSafeNext()` — chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng một dấu `/` đơn, từ chối `https://`, `//evil.com`, dấu `\`, và `javascript:`.

<a id="sec-008"></a>

### 2.8. `SEC-008` — Mutex 401 Refresh Queue Chống Race Condition (`ERROR` · `[Active]`)

Triển khai tập trung tại [`src/services/api.ts`](../../src/services/api.ts): khi nhiều API song song đồng loạt gặp HTTP `401`, interceptor dùng cờ `isRefreshing`, khóa dùng chung `refreshPromise`, và cờ `_retry` để chỉ gọi `POST /auth/refresh` **duy nhất 1 lần**, sau đó replay toàn bộ request đang chờ. Các endpoint phiên (`/auth/login`, `/auth/refresh`) được loại trừ qua `isSessionEndpoint()` để tránh vòng lặp vô hạn.

<a id="sec-009"></a>

### 2.9. `SEC-009` — Kiểm Soát CORS & Security Headers (`ERROR` · `[Active / Target]`)

- **Đang áp dụng (`[Active]`):** Axios bật `withCredentials: true` (yêu cầu Backend khai báo CORS origin whitelist tường minh, cấm `Access-Control-Allow-Origin: *` đi kèm credentials). [`nginx.conf`](../../nginx.conf) đã cấu hình `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`; [`vercel.json`](../../vercel.json) đã cấu hình `X-Content-Type-Options: nosniff` và `Referrer-Policy`.
- **Chuẩn mục tiêu (`[Target Standard]`):** Bổ sung `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (HSTS) trên hạ tầng HTTPS production (`nginx.conf` và `vercel.json`).

<a id="sec-010"></a>

### 2.10. `SEC-010` — Quy Trình Hủy Phiên Sạch Sẽ (Session Purge) (`ERROR` · `[Active]`)

Cơ chế pub-sub `onLogout()` / `notifyLogout()` tại [`src/stores/authStore.ts`](../../src/stores/authStore.ts) điều phối đồng bộ quy trình hủy phiên khi đăng xuất hoặc khi refresh token thất bại:

1. Gọi `/auth/logout` (kèm `{ suppressAuthRedirect: true }`) để thu hồi phiên phía Backend.
2. Gọi `useAuthStore.getState().clearAuth()` để xóa sạch trạng thái xác thực và `sqb-auth-storage`.
3. Listener trong [`src/main.tsx`](../../src/main.tsx) thực thi **`queryClient.clear()`** nhằm xóa toàn bộ cache TanStack Query nhạy cảm của người dùng cũ.
4. Listener trong [`src/services/websocket.service.ts`](../../src/services/websocket.service.ts) tự động ngắt kết nối STOMP WebSocket và hủy toàn bộ subscription chat/typing.

<a id="sec-011"></a>

### 2.11. `SEC-011` — Phân Quyền Client UX Guard (`STUDENT`/`LECTURER`/`ADMIN`) & Bắt Buộc RBAC Phía Backend (`ERROR` · `[Active]`)

Các route guard bằng React Router (`<ProtectedRoute allowedRoles={['STUDENT']} />`, `LECTURER`, `ADMIN` tại [`src/routes/student.routes.tsx`](../../src/routes/student.routes.tsx) và `src/routes/teacher.routes.tsx`) hay ẩn/hiện nút trên UI chỉ là **UX Guard**. **100% API mutation và truy vấn nhạy cảm** (phê duyệt/từ chối câu hỏi, sửa lớp học phần, quản trị tài khoản) bắt buộc phải được xác thực và kiểm tra phân quyền RBAC độc lập phía Spring Boot Backend dựa trên JWT/session đã ký, tuyệt đối không tin cậy `userId` hoặc `role` do client gửi trong request body.

---

## 3. Case Study Tự Chứa: `DOMPurify`, `getSafeNext`, Safe Link, RBAC Guard & Clean Session Purge

### Mẫu 1: `DOMPurify`, Chống Prototype Pollution, Kiểm Tra Role & Clean Logout Purge

```ts
// Incorrect: Render HTML thô và chỉ xóa user mà bỏ quên QueryClient + STOMP
function unsafeLogoutBad(resetUser: () => void) {
  resetUser()
}

// Correct: Sanitize DOMPurify + Safe Merge + RBAC Helper + Clean Session Purge
import DOMPurify from 'dompurify'
import type { QueryClient } from '@tanstack/react-query'

export type SqbRole = 'STUDENT' | 'LECTURER' | 'ADMIN'

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export function sanitizeQuestionHtml(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
  })
}

export function pickSafeOverrides(
  input: Record<string, unknown>
): Map<string, unknown> {
  const safeMap = new Map<string, unknown>()
  for (const key of Object.keys(input)) {
    if (BLOCKED_KEYS.has(key)) continue
    if (Object.hasOwn(input, key)) {
      safeMap.set(key, input[key])
    }
  }
  return safeMap
}

export function hasAllowedRole(
  userRoles: readonly SqbRole[],
  allowedRoles: readonly SqbRole[]
): boolean {
  return userRoles.some((role) => allowedRoles.includes(role))
}

export async function performCleanLogout(deps: {
  queryClient: QueryClient
  revokeServerSession: () => Promise<void>
  clearAuth: () => void
  disconnectStomp: () => void
}): Promise<void> {
  try {
    await deps.revokeServerSession()
  } finally {
    deps.clearAuth()
    deps.queryClient.clear()
    deps.disconnectStomp()
  }
}
```

### Mẫu 2: `getSafeNext()` Chống Open Redirect & Liên Kết Ngoài An Toàn Mantine v9

```tsx
// Correct: Chống Open Redirect + Liên kết ngoài an toàn Mantine v9 (Zero-Hex)
import { Anchor, Group, Text } from '@mantine/core'
import { IconExternalLink } from '@tabler/icons-react'

export function getSafeNext(
  rawNext: string | null | undefined,
  fallback = '/student/dashboard'
): string {
  if (!rawNext) return fallback
  const trimmed = rawNext.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\')
  ) {
    return fallback
  }
  return trimmed
}

export function AcademicReferenceLink({
  href,
  label,
}: {
  href: string
  label: string
}) {
  return (
    <Anchor
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      size="sm"
      c="brand"
    >
      <Group gap={4} component="span" display="inline-flex" align="center">
        <Text span>{label}</Text>
        <IconExternalLink size={14} stroke={1.5} aria-hidden="true" />
      </Group>
    </Anchor>
  )
}
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--- | :--- | :--- |
| Render lời giải thích / bài đăng HTML | Dùng `dangerouslySetInnerHTML` với chuỗi chưa lọc | Làm sạch bằng `DOMPurify.sanitize()` với whitelist thẻ hẹp (`SEC-001`) |
| Lưu trữ phiên đăng nhập | Lưu JWT vào `localStorage.setItem('token', jwt)` | Giữ hiện trạng `authStore` có kiểm soát & chuyển dần sang HttpOnly Cookie + In-Memory (`SEC-003`) |
| Chuyển hướng sau đăng nhập `?next=` | `navigate(searchParams.get('next') ?? '/')` không lọc | Lọc qua `getSafeNext()` chặn `https://`, `//evil.com`, `javascript:` (`SEC-007`) |
| Đăng xuất người dùng | Chỉ set `user = null`, bỏ quên cache và kết nối realtime | Kích hoạt `clearAuth()` -> `onLogout` -> `queryClient.clear()` + ngắt STOMP (`SEC-010`) |
| Bảo vệ thao tác giảng viên / admin | Chỉ ẩn nút trên UI hoặc tin cậy `role` gửi từ client payload | Dùng `<ProtectedRoute>` cho UX và bắt buộc RBAC độc lập phía Backend (`SEC-011`) |
| Mở tài liệu học phần ở tab mới | `<Anchor href={url} target="_blank">` thiếu thuộc tính `rel` | Luôn gắn `rel="noopener noreferrer"` (`SEC-007`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

### Bảng Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm toán | Công cụ & Rule ID | Lệnh thực thi |
| :--- | :--- | :--- |
| Kiểm tra lỗ hổng bảo mật dependency | npm Audit | `npm audit --audit-level=high` |
| Cấm raw HTML injection, `target="_blank"` không an toàn, hardcode API URL | `scripts/audit-conventions.mjs` (`NO_DANGEROUS_HTML`, `NO_UNSAFE_TARGET_BLANK`, `NO_HARDCODED_API_URL`) | `npm run audit:security && npm run audit:strict` |
| Kiểm thử đơn vị `pii-masker`, `auth-refresh`, `websocket` logout cleanup | Vitest 2.1 | `npm test` |
| Kiểm tra JSX & quy chuẩn Mantine v9 Zero-Hex | ESLint 8 + `scripts/check-ui-rules.mjs` | `npm run lint && npm run ui:lint -- <files>` |

### Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Zero Raw HTML Injection (`SEC-001`):** Không dùng `dangerouslySetInnerHTML` chưa qua `DOMPurify.sanitize()`.
- [ ] **2. Token Governance (`SEC-003`):** Không lưu access/refresh token hay mật khẩu vào `localStorage`; tuân thủ lộ trình dịch chuyển sang HttpOnly Cookie.
- [ ] **3. PII Protection (`SEC-004`):** Mọi dữ liệu email, SĐT, CCCD, tài khoản ngân hàng được che qua `src/utils/pii-masker.ts`, không log ra `console.*` hay đưa vào URL query.
- [ ] **4. Security Headers (`SEC-002`, `SEC-005`, `SEC-009`):** Không nới lỏng `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` trong `nginx.conf` và `vercel.json`.
- [ ] **5. Prototype & Input Safety (`SEC-006`):** Validate payload/query ngoài bằng Zod v4; không merge object đệ quy mở khóa `__proto__`.
- [ ] **6. Safe External Links & Redirects (`SEC-007`):** 100% `<Anchor target="_blank">` có `rel="noopener noreferrer"`; mọi `?next=` lọc qua `getSafeNext()`.
- [ ] **7. Mutex Refresh Intact (`SEC-008`):** Không gọi `/auth/refresh` rời rạc ngoài interceptor Mutex của `src/services/api.ts`.
- [ ] **8. Clean Session Purge (`SEC-010`):** Đăng xuất chạy đủ `clearAuth()`, `queryClient.clear()`, và ngắt kết nối STOMP WebSocket qua `onLogout`.
- [ ] **9. Backend RBAC Enforced (`SEC-011`):** Không dựa vào ẩn nút phía client hay gửi `role`/`userId` giả mạo để phân quyền `STUDENT`/`LECTURER`/`ADMIN`.
- [ ] **10. Audit Clean:** `npm run lint`, `npm run type-check`, `npm run audit:security`, và `npm test` pass 100%.
