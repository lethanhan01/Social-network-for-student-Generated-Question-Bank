# AI Agent Guidelines — SQB HUST Frontend (`@sqb/frontend`)

These rules are mandatory for every frontend task in `Social-network-for-student-Generated-Question-Bank`.

## 1. Verified Project Stack (`package.json`)

- **Active SPA Core**: `vite` `5.2.10`, `react` `19.0.0`, `react-router-dom` `6.23.1`, `typescript` `5.4.5`, `@tanstack/react-query` `^5.35.1` (`src/lib/query-keys.ts`, 17 domains), `@tanstack/react-virtual` `^3.14.20`, `zod` `^4.6.7`, `zustand` `^4.5.2` (`authStore`), `axios` `^1.6.8`, `@stomp/stompjs` `^7.5.0`, `i18next` + `react-i18next` (`vi`, `ja`, 7 namespaces), `dompurify` `^3.4.17`
- **Active UI Stack (Mantine v9 Zero-Hex)**: `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications`, `@mantine/modals`, `@mantine/dates`, `@mantine/dropzone` (`^9.9.2`), `@tabler/icons-react` (`^3.62.0`), `dayjs` (`^1.11.23`)
- **Styling Toolchain**: `postcss` (`^8.5.35`), `postcss-preset-mantine` (`^1.18.0`), `postcss-simple-vars` (`^7.0.1`, `$mantine-breakpoint-xs`..`xl` in `postcss.config.mjs`), `stylelint` (`^17.16.0`, `stylelint-config-standard` `^40.0.0` in `.stylelintrc.json`)
- **Build, Lint, Format & Test**: `npm`, ESLint `8.57.0`, Prettier `3.2.5`, Vitest `2.1.9`, `@testing-library/react` `16.1.0`, `jest-axe` (`^11.0.0`), Playwright `1.64.1`
- **Deferred `[Target]` (Not installed)**: `@mantine/charts`, `recharts`, Storybook (`@storybook/react-vite`), `@mantine/spotlight`, `@mantine/tiptap`. Always inspect `package.json` before importing an extension package.

## 2. Official Documentation Lookup Protocol

Never guess Mantine v9 APIs or copy deprecated v6/v7/v8 patterns. Always check:

1. **API, Props, Hooks, Form, Theme & Styles (`v9`)**: Look up `https://mantine.dev/`
   - Vite setup guide: `https://mantine.dev/guides/vite/`
   - Core components: `https://mantine.dev/core/package/` (and `/core/<component>/`)
   - Hooks: `https://mantine.dev/hooks/package/` (and `/hooks/<hook>/`)
   - Forms & validation: `https://mantine.dev/form/use-form/` (and `/form/schema-validation/`)
   - Styling, PostCSS & Styles API: `https://mantine.dev/styles/mantine-styles/`, `/styles/postcss-preset/`, `/styles/styles-api/`
   - Theming & color schemes: `https://mantine.dev/theming/theme-object/`, `/theming/color-schemes/`
2. **Prebuilt UI Blocks & Layouts**: Look up `https://ui.mantine.dev/`
   - Browse `Application UI` (Navbars, Headers, Footers, Inputs, Cards, Stats, Tables, Dropzones) and `Page Sections` before designing sections from scratch.
   - **Mandatory 4-step snippet adaptation**:
     - Verify dependencies against `package.json` (use `@tabler/icons-react` and `react-router-dom` `Link`).
     - Replace raw HTML and non-semantic `onClick` with Mantine equivalents per Section 3, and wrap visible strings in `useTranslation()`.
     - Convert raw `px` spacing/font values in CSS Modules to `rem()` / `--mantine-*` semantic tokens (Zero-Hex) and keep CSS in `*.module.css`.
     - Keep theme tokens centralized in `src/theme.ts` (`brand: blue`, font `Be Vietnam Pro`).

## 3. Strict UI Rules (Zero-Tolerance for New & Migrated Mantine v9 Code)

1. **Maximize Mantine UI (Direct Import)**: Import `@mantine/core`, `@mantine/hooks`, and `@mantine/form` directly. Freeze legacy wrappers in `src/components/ui/`; do not add new thin wrappers when Mantine covers the requirement.
2. **Build custom components on Mantine primitives**: Compose domain widgets from Mantine elements (`Box`, `Paper`, `UnstyledButton`, `Group`, `Stack`, `Input.Wrapper`, `InputBase`, polymorphic `component="..."`, `createPolymorphicComponent`) so they inherit theme tokens, style props, and Styles API.
3. **No raw HTML elements**: Never write raw `<div>`, `<span>`, `<p>`, `<h1>`-`<h6>`, `<button>`, `<a>`, `<form>`, `<input>`, `<select>`, `<textarea>`, `<ul>`, `<ol>`, `<li>`, `<table>`, `<hr>`, `<img>`, or inline `<svg>` in Mantine JSX when Mantine provides an equivalent (`Box`/`Stack`/`Group`/`Paper`, `Text`, `Title`, `Button`/`ActionIcon`/`UnstyledButton`/`CloseButton`, `Anchor` / `component={Link}` from `react-router-dom`, `<Box component="form" noValidate>`, `TextInput`/`Select`/`Textarea`, `List`, `Table`, `Divider`, `Image`/`Avatar`, `@tabler/icons-react`).
4. **No non-semantic elements**:
   - Never attach `onClick` to `<Box>`, `<Paper>`, `<Card>`, or `<Text>`; use `<Button>`, `<ActionIcon>`, `<UnstyledButton>`, or `<Anchor>` / `component={Link}`.
   - Preserve semantic landmarks via `AppShell.*` or `<Box component="main"|"section"|"article"|"nav"|"header"|"footer">`, sequential `<Title order={1..6}>`, and `aria-label` on icon-only buttons.
   - Rare DOM mount refs (canvas/chart/third-party mount) require `<Box ref={...} />` with a time-bound exemption comment: `// rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD`.
5. **No competing styling frameworks on new/migrated files**: Never write Tailwind CSS, `class-variance-authority` (CVA), `cn()`, `styled-components`, or Emotion in new/migrated Mantine files. Follow the 3-tier Mantine hierarchy (Style Props -> `*.module.css` -> Styles API). Apply Boy Scout migration when touching legacy Tailwind/Radix files; legacy `--rogym-*` tokens exist strictly for unmigrated files.
6. **No hardcoded `px` for font sizes, spacing, or radius**: Use Mantine theme scale (`xs`-`xl`), CSS variables (`--mantine-spacing-*`, `--mantine-font-size-*`, `--mantine-radius-*`), PostCSS `rem()` / `em()`, or Mantine numeric props. Only `1px` hairline borders in `*.module.css` or fixed media dimensions are allowed.
7. **Zero-Hex & Semantic-Only Colors**:
   - Color props (`color`, `c`) MUST use only the 5 semantic roles registered via `DEFAULT_THEME.colors` in `src/theme.ts`: `brand` (`blue`), `success` (`green`), `warning` (`yellow`), `danger` (`red`), `neutral` (`gray`), plus `c="dimmed"` for secondary text.
   - Never use hex codes (`#...`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `colorsTuple(...)`, `virtualColor(...)`, custom `MantineColorsTuple` arrays, `--rogym-*`/`--app-*` variables, standalone numeric shades (`brand.6`, `--mantine-color-gray-0`), or physical color names (`blue`, `teal`, `yellow`, `red`, `gray`, `green`, `white`, `black`, `dark`) in Mantine JSX, TS, or `*.module.css`.
   - Single allowed exception for nested subtle surfaces in `src/styles/surfaces.module.css`: `light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))`.
8. **No inline border, radius-shorthand, or `style` props in JSX**: Never pass `bd="..."`, `bdrs="..."`, or `style={{...}}`. Use `<Paper withBorder>`, `<Card>`, `<Table.ScrollContainer>`, and CSS Modules with `mod={{ active, selected }}` + `&[data-*]`.
9. **2-Tier CSS Modules Architecture (`src/styles/*.module.css` -> Domain `*.module.css` vs `src/styles/globals.css`)**:
   - **Tier 1 (Shared CSS Modules)**: Reuse `layout.module.css`, `surfaces.module.css`, `interactions.module.css`, and `typography.module.css` before creating new CSS.
   - **Tier 2 (Domain CSS Modules)**: Place domain styles inside `src/components/<domain>/<domain>.module.css` with widget-prefixed classes; never import CSS Modules across unrelated domains.
   - Keep `@layer mantine, components;` and `@mantine/*/styles.layer.css` at the top of `src/styles/globals.css` and keep `:not(.mantine-UnstyledButton-root)` on legacy unlayered button rules.
10. **Standardized Forms, State, Realtime & i18n**:
    - Forms: `@mantine/form` (`mode: 'uncontrolled'`, `form.key('path')`, `schemaResolver(zodSchema, { sync: true })` with Zod v4) + `<Box component="form" onSubmit={form.onSubmit(...)} noValidate>`.
    - State & Realtime: TanStack Query v5 (`queryOptions()`, `src/lib/query-keys.ts` 17 domains, `AbortSignal`, never fetch in `useEffect`), Zustand `useAuthStore` (`onLogout` clears `queryClient` and disconnects STOMP), `@stomp/stompjs` syncing into `QueryClient`, `useSearchParams` for URL state, `@mantine/hooks` for local/DOM helpers, `useMantineColorScheme` replacing legacy `themeStore`.
    - i18n & Errors: `useTranslation()` (`vi`/`ja`, zero hardcoded UI strings), hoisted `Intl.*` / `src/utils/date.ts` (UTC+7 `Asia/Ho_Chi_Minh`), structured errors via `src/lib/api-error.ts` + `rfc7807-parser.ts`, zero `console.log`.
11. **Inherit Mantine & Theme Defaults (`SEM-DEFAULT-001`)**: Omit props that merely repeat or override Mantine v9 / `src/theme.ts` defaults (`defaultRadius: 'md'`, circular `Avatar`, `Button`/`ActionIcon` `variant="filled"`, input `variant="default"`). Keep explicit `color="brand"` where helpful, and reserve non-default `radius` for deliberate shape exceptions (`Paper radius={0}`, `Skeleton`/`Image` `radius="sm"|"lg"`, `Paper radius="sm"` preview) or a time-bound `rogym-convention-exempt: SEM-DEFAULT-001` comment. Full table and exceptions: [`.agents/rules/mantine-defaults.md`](./.agents/rules/mantine-defaults.md).

## 4. Testing & Verification

- Import `{ render, screen, userEvent }` from `@test-utils` (`src/test/test-utils/index.ts`), never `render` directly from `@testing-library/react` for Mantine components.
- Format code per `.prettierrc` (`semi: false`, `singleQuote: true`, `trailingComma: 'es5'`, `printWidth: 100`).
- **Two-Linter Boundary**: `npm run ui:lint` + `npm run stylelint` enforce Mantine v9 Zero-Hex on Mantine-managed files (`src/theme.ts`, `src/styles/*.module.css`, new/migrated files); `npm run audit:strict` (64 rules + baseline) guards architecture rules and unmigrated legacy files.
- Run verification commands before finishing:
  - `npm run type-check` (`tsc --noEmit`)
  - `npm run lint` (ESLint)
  - `npm run stylelint` (`src/**/*.module.css`)
  - `npm run ui:lint` (or `npm run ui:lint -- <touched-files>`)
  - `npm run audit:strict` (64 legacy/architecture rules + baseline)
  - `npm test` (Vitest 2.1, includes `docs-integrity.test.ts` and `mantine-setup.test.tsx`)
  - `npm run verify:docs` (14 documentation integrity & code-block checks)
  - `npm run build` (Vite 5 production build)

## 5. Project Skills (`.agents/skills/`)

Read the matching `.agents/skills/<skill-name>/SKILL.md` before starting a related task:

| Task / Trigger | Skill to Read (`.agents/skills/...`) | Scope & Adaptation Notes |
| :--- | :--- | :--- |
| Enforcing SQB HUST conventions, Mantine v9 Zero-Hex, or migration boundaries | `sqb-frontend-conventions/SKILL.md` | Progressive-disclosure summary aligned with `docs/` v9.0 |
| Writing, refactoring, or optimizing React components, data fetching, or bundle size | `vercel-react-best-practices/SKILL.md` | Apply React 19 + SPA client/bundle/rerender rules (skip server-only RSC rules) |
| Designing reusable/compound components, fixing boolean-prop bloat, React 19 APIs | `vercel-composition-patterns/SKILL.md` | Compose on Mantine primitives (`Box`, `Paper`, `UnstyledButton`, `createPolymorphicComponent`) |
| Adding route or UI enter/exit transitions without third-party animation libs | `vercel-react-view-transitions/SKILL.md` | Combine `document.startViewTransition` / `<ViewTransition>` with `*.module.css` |
| UI/UX, accessibility, or design compliance review | `web-design-guidelines/SKILL.md` | Audit alongside Section 3 Mantine v9 Zero-Hex rules |
| Reviewing documentation or long-form UI prose | `writing-guidelines/SKILL.md` | Use when editing `docs/` or module READMEs |

- **Deploy-only skills**: Use `deploy-to-vercel`, `vercel-cli-with-tokens`, and `vercel-optimize` only when explicitly deploying or auditing a Vercel deployment.
- **Not applicable**: Ignore `vercel-react-native-skills` (this repo is a Vite web SPA).
- **Precedence rule**: Section 3 (Strict Mantine-First Zero-Hex UI Rules) always overrides generic code examples inside skills.

## 6. Project Documentation

- Read [docs/mantine/README.md](./docs/mantine/README.md) for the Vietnamese Mantine v9 lookup map, Zero-Hex strict rules, Vite setup/form/hook/testing patterns, TanStack Query + STOMP guide, and templates catalog.
- Read [docs/README.md](./docs/README.md) for the Master Hub of SQB HUST Frontend Architecture & Engineering Conventions (16 topics across 4 domain folders + Quick Reference).
- Read [docs/QUICK_REFERENCE.md](./docs/QUICK_REFERENCE.md) for the 15-minute Cheat-Recipes, 12-item PR DoD, and bidirectional matrix of 131 Core Rule IDs (+ 18 Vercel Sub-Rules).
- Read [FRONTEND_CONVENTIONS.md](./FRONTEND_CONVENTIONS.md) for the executive overview and Legacy -> Mantine v9 migration summary.
