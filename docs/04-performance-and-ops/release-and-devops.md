# Chuyên Đề 16: Kỹ Thuật Phát Hành, Đa Môi Trường & CI/CD DevOps Frontend (`OPS-*`)

> **Dự án:** SQB HUST Frontend (`@sqb/frontend`)  
> **Phiên bản:** 9.0 (SQB HUST Vite 5 + React 19 + React Router v6 + Mantine v9 Standard)  
> **Cổng điều hướng:** [Master Hub](../README.md) | [Quick Reference](../QUICK_REFERENCE.md) | [Cẩm nang Mantine v9](../mantine/README.md)  
> **Tài liệu liên quan:** [Security & Auth (`SEC-*`)](../03-quality-and-security/security-and-auth.md) | [Performance & Web Vitals (`PERF-*`)](./performance-and-web-vitals.md) | [Observability & Telemetry (`OBS-*`)](./observability-and-telemetry.md) | [Testing & QA](../03-quality-and-security/testing-and-qa.md)  
> **Vai trò SSOT:** Nguồn chân lý duy nhất cho **12 mã quy chuẩn `OPS-001` đến `OPS-012`**, phản ánh trung thực kiến trúc triển khai song song trên **Vercel (`vercel.json`)** và **Docker + Nginx unprivileged (`Dockerfile`, `nginx.conf`)** cùng quy trình CI (`.github/workflows/ci.yml`).  
> **Cơ sở tham chiếu quốc tế:**
>
> - [Vite 5 — Deploying a Static Site & Env Variables (`VITE_*`)](https://vite.dev/guide/env-and-mode.html)
> - [Vercel Optimize Skill (`.agents/skills/vercel-optimize/`)](../../.agents/skills/vercel-optimize/SKILL.md)
> - [Semantic Versioning 2.0.0](https://semver.org/) & [Conventional Commits 1.0.0](https://www.conventionalcommits.org/)

---

## MỤC LỤC

1. [Triết Lý Release Engineering & Kiến Trúc Triển Khai Kép (Vercel & Docker Nginx)](#1-triết-lý-release-engineering-kiến-trúc-triển-khai-kép-vercel-docker-nginx)
2. [Bộ 12 Quy Chuẩn SSOT `OPS-001` Đến `OPS-012`](#2-bộ-12-quy-chuẩn-ssot-ops-001-đến-ops-012)
3. [Ma Trận Phân Tầng Cache-Busting & Case Study Zod Env / CI Gate](#3-ma-trận-phân-tầng-cache-busting-case-study-zod-env-ci-gate)
4. [Bảng Đối Chiếu Anti-Pattern vs Best Practice](#4-bảng-đối-chiếu-anti-pattern-vs-best-practice)
5. [Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate](#5-ánh-xạ-tooling-kiểm-toán-ci-checklist-định-lượng-pr-review-gate)

---

## 1. Triết Lý Release Engineering & Kiến Trúc Triển Khai Kép (Vercel & Docker Nginx)

Quy trình phát hành của **SQB HUST Frontend** (`@sqb/frontend`) hướng tới 3 mục tiêu cốt lõi: **Fail-Fast** ngay tại CI và lúc build Vite, **Hạ tầng không đặc quyền (Unprivileged & Zero-Downtime)** trên cả Vercel Edge lẫn container Nginx, và **Kiểm toán dựa trên bằng chứng thực tế** trước khi chạm chính sách cache hay hạ tầng.

```mermaid
flowchart LR
    PR["Push / Pull Request<br/>(Conventional Commits)"] --> CI["GitHub Actions CI (.github/workflows/ci.yml)<br/>Active: verify:docs -> audit:strict -> lint -> test -> build<br/>Target: + type-check, stylelint, ui:lint"]
    CI --> VERCEL["Vercel Production & Preview<br/>vercel.json (framework: vite, dist/)<br/>Rewrite /api/* -> /api/proxy & /* -> /index.html"]
    CI --> DOCKER["Multi-Stage Dockerfile (Active)<br/>node:20-alpine -> nginxinc/nginx-unprivileged:1.27-alpine-slim<br/>Port 8080 · USER 101 · /healthz HTTP 200"]
```

---

## 2. Bộ 12 Quy Chuẩn SSOT `OPS-001` Đến `OPS-012`

<a id="ops-001"></a>

### 2.1. `OPS-001` — Xác Thực Biến Môi Trường `VITE_API_URL` & `VITE_WS_URL` Bằng Zod (`ERROR` · `[Active: .env.example]` / `[Target: Zod Env Schema]`)

- **`[Active]`:** Các biến cấu hình công khai được khai báo mẫu tại `.env.example` (`VITE_API_URL=/api/v1`, `API_PROXY_TARGET=...`) và build-arg trong `Dockerfile` (`VITE_API_URL`, `VITE_WS_URL`).
- **`[Target Standard]`:** Bổ sung bộ kiểm tra fail-fast bằng **Zod v4** cho `import.meta.env.VITE_API_URL` và `import.meta.env.VITE_WS_URL` ngay khi khởi động ứng dụng hoặc chạy build để phát hiện cấu hình sai định dạng trước khi phát hành.

<a id="ops-002"></a>

### 2.2. `OPS-002` — Chiến Lược Triển Khai Kép: `vercel.json` & Multi-Stage `Dockerfile` (`ERROR` · `[Active]`)

Dự án duy trì đồng thời hai đích triển khai chuẩn hóa:

- **Vercel SPA (`vercel.json` `[Active]`):** `framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`.
- **Docker Container (`Dockerfile` `[Active]`):** Kiến trúc 2 giai đoạn (`node:20-alpine` chạy `npm ci --ignore-scripts && npm run build` → `nginxinc/nginx-unprivileged:1.27-alpine-slim` phục vụ tệp tĩnh trên cổng không đặc quyền **`8080`** dưới **`USER 101`**).

<a id="ops-003"></a>

### 2.3. `OPS-003` — SPA Rewrite, `LegacyRedirect.tsx` & Nén Truyền Tải Gzip (`ERROR` · `[Active]`)

- **Client-side Routing Fallback:** `vercel.json` ánh xạ `/api/:path*` → `/api/proxy?__path=:path*` và `/(.*)` → `/index.html`; `nginx.conf` cấu hình `try_files $uri $uri/ /index.html;` để tránh lỗi 404 khi tải lại trang con của React Router v6.
- **Điều hướng kế thừa:** Mọi đường dẫn cũ chuyển hướng sạch và bảo toàn query string qua `src/routes/LegacyRedirect.tsx` (`<Navigate ... replace />`).
- **Nén truyền tải:** `nginx.conf` bật `gzip on;` (`gzip_comp_level 6`, `gzip_vary on`) cho JS, CSS, JSON, SVG; Vercel tự động nén Brotli/Gzip tại Edge.

<a id="ops-004"></a>

### 2.4. `OPS-004` — Chiến Lược Cache-Busting Phân Tầng (`/assets/*` vs `/index.html`) (`ERROR` · `[Active]`)

- **`/assets/*` (JS/CSS có content-hash do Vite sinh):** Cấu hình **`Cache-Control: public, max-age=31536000, immutable`** (và `expires 1y;` trong `nginx.conf`, tương ứng `headers` trong `vercel.json`) để tận dụng tối đa bộ đệm trình duyệt và CDN.
- **`/index.html`:** Cấu hình **`Cache-Control: no-cache, no-store, must-revalidate`** (kèm `Pragma: no-cache`, `Expires: 0` trong `nginx.conf`) để người dùng lập tức nhận manifest và hash chunk mới ngay sau khi phát hành.

<a id="ops-005"></a>

### 2.5. `OPS-005` — Thiết Lập Security Headers Tập Trung Trong `nginx.conf` & `vercel.json` (`ERROR` · `[Active]` / `[Target: Đồng bộ CSP & HSTS]`)

- **`[Active in nginx.conf]`:** Thiết lập đầy đủ `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, và chặn truy cập tệp ẩn (`location ~ /\. { deny all; }`).
- **`[Active in vercel.json]`:** Đã cấu hình `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **`[Target]`:** Đồng nhất `X-Frame-Options: DENY` giữa `vercel.json` và `nginx.conf`, bổ sung `Strict-Transport-Security` và `Content-Security-Policy` (khớp [`SEC-002`](../03-quality-and-security/security-and-auth.md#sec-002), [`SEC-005`](../03-quality-and-security/security-and-auth.md#sec-005)).

<a id="ops-006"></a>

### 2.6. `OPS-006` — Quản Trị Maintenance Mode & Feature Flags (`WARN` · `[Target Standard]`)

Khi triển khai tính năng thử nghiệm lớn (ví dụ giao diện thi thử mới hoặc mô-đun Mantine v9 đang bật dần), quản lý cờ qua registry tập trung (ví dụ `VITE_MAINTENANCE_MODE`, `VITE_FF_*`) có ngày hết hạn thu hồi rõ ràng sau khi rollout 100%, tránh để lại nhánh mã chết dài hạn.

<a id="ops-007"></a>

### 2.7. `OPS-007` — Semantic Versioning 2.0 & Conventional Commits (`WARN` · `[Active]`)

Mọi commit và release tag tuân thủ **SemVer (`MAJOR.MINOR.PATCH`)** và **Conventional Commits** theo miền chức năng SQB HUST (`feat(academic): ...`, `fix(chat): ...`, `refactor(ui): ...`, `docs(mantine): ...`, `test(portal): ...`, `chore(deps): ...`).

<a id="ops-008"></a>

### 2.8. `OPS-008` — Điểm Kiểm Tra Sức Khỏe `/healthz` & Docker `HEALTHCHECK` (`ERROR` · `[Active]`)

`nginx.conf` cung cấp endpoint `location = /healthz` tắt access log và trả về HTTP `200` (`Content-Type: text/plain`, body `"healthy\n"`). `Dockerfile` khai báo sẵn `HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3` gọi `http://127.0.0.1:8080/healthz` để Docker/Kubernetes tự động phát hiện và khởi động lại container lỗi.

<a id="ops-009"></a>

### 2.9. `OPS-009` — Kỷ Luật Biến Môi Trường Công Khai `VITE_*` (`ERROR` · `[Active]`)

Vì Vite nhúng tĩnh mọi biến có tiền tố **`VITE_`** trực tiếp vào mã JavaScript gửi xuống trình duyệt:

- Chỉ gắn tiền tố `VITE_` cho cấu hình công khai an toàn (`VITE_API_URL`, `VITE_WS_URL`).
- **Tuyệt đối không** đặt secret, private key, mật khẩu DB hay token nội bộ dưới tiền tố `VITE_`. Biến chỉ dùng cho dev proxy phía Node (như `API_PROXY_TARGET` trong `vite.config.ts`) phải giữ **không có** tiền tố `VITE_`.

<a id="ops-010"></a>

### 2.10. `OPS-010` — Chốt Chặn Kiểm Toán & Pipeline CI (`ERROR` · `[Active: ci.yml]` / `[Target Phase 2: Full Gate]`)

- **`[Active in .github/workflows/ci.yml]`:** Chạy tự động trên `push` và `pull_request` vào `main` với `node-version-file: .nvmrc`: `npm ci` → `npm run verify:docs` → `npm run audit:strict` → `npm run lint` → `npm test` → `npm run build`.
- **`[Target Phase 2]`:** Bổ sung đầy đủ `npm run type-check`, `npm run stylelint`, `npm run ui:lint -- --strict-expiry` và `npm audit --audit-level=high` vào pipeline chốt chặn trước khi merge.

<a id="ops-011"></a>

### 2.11. `OPS-011` — Chính Sách Bộ Đệm Biên Mạng An Toàn (`WARN` · `[Active]`)

Chỉ cho phép bộ đệm công khai (`public`) trên tài sản tĩnh đã hash (`/assets/*`) và hình ảnh tĩnh công khai (`ico`, `svg`, `png`, `jpg`, `webp`). Theo nguyên tắc `vercel-optimize`, mọi phản hồi đi qua `/api/*` (`/api/proxy`) và dữ liệu gắn phiên đăng nhập của sinh viên bắt buộc giữ `private, no-store` để tránh rò rỉ dữ liệu chéo tài khoản trên Edge CDN.

<a id="ops-012"></a>

### 2.12. `OPS-012` — Bảo Mật Triển Khai Vercel Production & Token Hygiene (`ERROR` · `[Active]`)

Tách biệt hoàn toàn Environment Variables trên Vercel giữa 3 môi trường (`Development`, `Preview`, `Production`). Tuyệt đối không commit `.env` / `.env.local` lên Git, và **không bao giờ in hoặc truyền trực tiếp `VERCEL_TOKEN`, `--token <secret>`, hay `Authorization: Bearer ...` trong câu lệnh shell có thể lưu lịch sử hoặc lộ trong log CI**.

---

## 3. Ma Trận Phân Tầng Cache-Busting & Case Study Zod Env / CI Gate

### Ma Trận Phân Tầng `Cache-Control` Cho SQB HUST SPA (`nginx.conf` & `vercel.json`)

| Đường dẫn / Loại tài nguyên | Chính sách `Cache-Control` chuẩn | Mục đích kỹ thuật |
| :-------------------------- | :------------------------------- | :---------------- |
| `/assets/*` (JS, CSS có content-hash) | `public, max-age=31536000, immutable` | Hash đổi theo nội dung build, tối đa hóa cache hit (`OPS-004`) |
| `/index.html` | `no-cache, no-store, must-revalidate` | Cập nhật tức thì bundle mới sau mỗi lần phát hành (`OPS-004`) |
| Ảnh/icon tĩnh (`*.ico`, `*.svg`, `*.png`, `*.webp`) | `public, max-age=86400, stale-while-revalidate=604800` (hoặc `30d` trên Nginx) | Giảm tải băng thông tài nguyên tĩnh ít đổi |
| `/api/*` (API proxy & dữ liệu người dùng) | `private, no-store` | Chống lộ dữ liệu sinh viên/đề thi chéo phiên trên CDN (`OPS-011`) |
| `/healthz` | `access_log off` + HTTP `200` không cache | Probe sức khỏe nhẹ cho container orchestrator (`OPS-008`) |

### Mẫu 1: Xác Thực Fail-Fast Biến `VITE_*` Với Zod v4 (`[Target Standard]`)

```ts
// Incorrect: Ép kiểu mù và rơi vào undefined ở runtime khi thiếu biến môi trường
const badApiUrl = import.meta.env.VITE_API_URL as string

// Correct: Xác thực fail-fast cấu hình công khai VITE_* bằng Zod v4
import { z } from 'zod'

const publicEnvSchema = z.object({
  VITE_API_URL: z
    .string()
    .min(1, 'VITE_API_URL không được để trống')
    .refine(
      (val) => val.startsWith('/') || /^https?:\/\//.test(val),
      'VITE_API_URL phải là đường dẫn tương đối (/api/v1) hoặc URL HTTP(S) hợp lệ'
    ),
  VITE_WS_URL: z
    .string()
    .refine(
      (val) => /^wss?:\/\//.test(val),
      'VITE_WS_URL phải bắt đầu bằng ws:// hoặc wss://'
    )
    .optional(),
})

export function parsePublicEnv(
  source: Record<string, string | undefined>
): z.infer<typeof publicEnvSchema> {
  return publicEnvSchema.parse({
    VITE_API_URL: source.VITE_API_URL,
    VITE_WS_URL: source.VITE_WS_URL,
  })
}
```

### Mẫu 2: Target Full CI Gate Cho `@sqb/frontend` (`.github/workflows/ci.yml`)

```yaml
jobs:
  ci:
    name: Verify • Audit • Lint • Stylelint • UI Lint • Test • Build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run type-check
      - run: npm run verify:docs
      - run: npm run audit:strict
      - run: npm run lint
      - run: npm run stylelint
      - run: npm run ui:lint -- --strict-expiry
      - run: npm test
      - run: npm run build
```

---

## 4. Bảng Đối Chiếu Anti-Pattern vs Best Practice

| Tình huống | Anti-Pattern (Tránh) | Best Practice (Chuẩn mực) |
| :--------- | :------------------- | :------------------------ |
| Khai báo bí mật hệ thống trong SPA | Đặt `VITE_INTERNAL_SECRET=...` khiến Vite nhúng thẳng vào bundle JS | Chỉ gắn `VITE_` cho cấu hình công khai; giữ secret ở Backend / server proxy (`OPS-009`) |
| Chạy Nginx trong Docker với quyền `root` | Dùng image `nginx:latest` lắng nghe cổng `80` không có `HEALTHCHECK` | Dùng `nginxinc/nginx-unprivileged:1.27-alpine-slim`, cổng `8080`, `USER 101`, probe `/healthz` (`OPS-002`, `OPS-008`) |
| Bật cache lâu cho `/index.html` | Đặt `max-age=86400` cho mọi đường dẫn làm trình duyệt gọi chunk cũ bị 404 | Khóa `/index.html` ở `no-cache, no-store, must-revalidate` và chỉ `immutable` cho `/assets/*` (`OPS-004`) |
| Thao tác Vercel CLI trong terminal | Truyền `vercel deploy --token=<secret>` lộ token trong shell history | Dùng `vercel login` cục bộ và encrypted secrets trên GitHub Actions (`OPS-012`) |
| Merge PR bỏ qua kiểm toán tĩnh | Chỉ chạy `npm run dev` cục bộ mà bỏ qua `audit:strict`, `verify:docs`, `build` | Chạy đủ chuỗi CI Gate và xác nhận Exit Code `0` trước khi merge (`OPS-010`) |

---

## 5. Ánh Xạ Tooling Kiểm Toán CI & Checklist Định Lượng PR Review Gate

### Ánh Xạ Tooling Kiểm Toán CI (`@sqb/frontend`)

| Hạng mục kiểm soát phát hành | Công cụ | Lệnh thực thi |
| :--------------------------- | :------ | :------------ |
| Type Safety & ESLint | TypeScript 5 + ESLint 8 | `npm run type-check && npm run lint` |
| Quy ước kiến trúc & tài liệu SSOT | `audit-conventions.mjs` + `verify-docs-integrity.mjs` | `npm run audit:strict && npm run verify:docs` |
| Chuẩn Mantine v9 Zero-Hex & CSS Modules | Stylelint + `check-ui-rules.mjs` | `npm run stylelint && npm run ui:lint -- --strict-expiry` |
| Kiểm thử đơn vị & Production Build | Vitest 2.1 + Vite 5 (`tsc && vite build`) | `npm test && npm run build` |
| Kiểm toán lỗ hổng thư viện | npm Audit | `npm audit --audit-level=high` |

### Checklist Định Lượng PR Review Gate (10 Tiêu Chí)

- [ ] **1. Env Hygiene:** Biến mới đã khai báo mẫu trong `.env.example` (và `Dockerfile` nếu cần lúc build), tuyệt đối không commit `.env.local` (`OPS-001`, `OPS-012`).
- [ ] **2. Zero Secret Exposure:** Không đặt bất kỳ secret/token nội bộ nào dưới tiền tố `VITE_` và không truyền token trần vào lệnh CLI (`OPS-009`, `OPS-012`).
- [ ] **3. SPA & Legacy Routing:** Thay đổi đường dẫn route cũ đã có `LegacyRedirect.tsx` và giữ nguyên fallback `/index.html` trên `vercel.json` / `nginx.conf` (`OPS-003`).
- [ ] **4. Tiered Cache Integrity:** Giữ `/assets/*` `immutable` 1 năm và `/index.html` `no-cache, no-store, must-revalidate` (`OPS-004`).
- [ ] **5. Security Headers Aligned:** Không gỡ bỏ các header bảo mật (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) trong `nginx.conf` và `vercel.json` (`OPS-005`).
- [ ] **6. Unprivileged Container & Healthcheck:** Mọi chỉnh sửa `Dockerfile` giữ nguyên `USER 101`, cổng `8080`, `npm ci --ignore-scripts`, và `HEALTHCHECK` tới `/healthz` (`OPS-002`, `OPS-008`).
- [ ] **7. Safe Edge Caching:** Không gắn header `public, s-maxage` cho `/api/*` hay dữ liệu riêng tư theo phiên (`OPS-011`).
- [ ] **8. Conventional Commits:** Commit và tiêu đề PR tuân thủ Conventional Commits đúng scope (`OPS-007`).
- [ ] **9. Static & Docs Gate:** Pass 100% `npm run type-check`, `npm run lint`, `npm run audit:strict`, `npm run verify:docs`, và `npm run ui:lint` (khi đụng tệp Mantine) (`OPS-010`).
- [ ] **10. Test & Production Build Pass:** `npm test` và `npm run build` hoàn tất với Exit Code `0` (`OPS-010`).
