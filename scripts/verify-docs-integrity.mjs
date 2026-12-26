#!/usr/bin/env node
/**
 * Documentation integrity, clean-normative & code-block linter
 * for SQB HUST Frontend (@sqb/frontend).
 *
 * Usage:
 *   npm run verify:docs
 *   node scripts/verify-docs-integrity.mjs
 *   node scripts/verify-docs-integrity.mjs --files docs/01-foundations/ docs/mantine/
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeSource } from './check-ui-rules.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const REPO_ROOT = path.resolve(__dirname, '..')
const DOCS_DIR = path.resolve(REPO_ROOT, 'docs')
const MANTINE_DOCS_DIR = path.resolve(DOCS_DIR, 'mantine')
const QUICK_REF_PATH = path.resolve(DOCS_DIR, 'QUICK_REFERENCE.md')
const CODING_STANDARDS_PATH = path.resolve(
  DOCS_DIR,
  '01-foundations/coding-standards.md'
)

const EXPECTED_CORE_RULE_COUNT = 131
const REQUIRED_SUB_RULE_GROUPS = ['std-js-group', 'std-adv-group']
const ALLOWED_INTERNAL_ALIASES = new Set(['@/theme', '@test-utils'])

const TARGET_DOCS_FILES = [
  path.resolve(DOCS_DIR, 'README.md'),
  path.resolve(DOCS_DIR, 'QUICK_REFERENCE.md'),
  // 01-foundations
  path.resolve(DOCS_DIR, '01-foundations/architecture-and-structure.md'),
  path.resolve(DOCS_DIR, '01-foundations/coding-standards.md'),
  path.resolve(DOCS_DIR, '01-foundations/state-management.md'),
  // 02-ui-and-design-system
  path.resolve(DOCS_DIR, '02-ui-and-design-system/component-patterns.md'),
  path.resolve(DOCS_DIR, '02-ui-and-design-system/forms-and-validation.md'),
  path.resolve(DOCS_DIR, '02-ui-and-design-system/design-system-and-styling.md'),
  path.resolve(DOCS_DIR, '02-ui-and-design-system/accessibility.md'),
  path.resolve(DOCS_DIR, '02-ui-and-design-system/view-transitions-and-motion.md'),
  path.resolve(DOCS_DIR, '02-ui-and-design-system/responsive-and-touch-ux.md'),
  // 03-quality-and-security
  path.resolve(DOCS_DIR, '03-quality-and-security/testing-and-qa.md'),
  path.resolve(DOCS_DIR, '03-quality-and-security/api-contracts-and-resilience.md'),
  path.resolve(DOCS_DIR, '03-quality-and-security/security-and-auth.md'),
  // 04-performance-and-ops
  path.resolve(DOCS_DIR, '04-performance-and-ops/performance-and-web-vitals.md'),
  path.resolve(DOCS_DIR, '04-performance-and-ops/observability-and-telemetry.md'),
  path.resolve(DOCS_DIR, '04-performance-and-ops/internationalization.md'),
  path.resolve(DOCS_DIR, '04-performance-and-ops/release-and-devops.md'),
]

const TARGET_MANTINE_FILES = [
  path.resolve(MANTINE_DOCS_DIR, 'README.md'),
  path.resolve(MANTINE_DOCS_DIR, '01-strict-rules-and-styling.md'),
  path.resolve(MANTINE_DOCS_DIR, '02-setup-forms-hooks-guide.md'),
  path.resolve(MANTINE_DOCS_DIR, '03-testing-and-tooling.md'),
  path.resolve(MANTINE_DOCS_DIR, '04-tanstack-query-guide.md'),
  path.resolve(MANTINE_DOCS_DIR, '05-mantine-templates-catalog.md'),
]

const NORMATIVE_CODE_LINT_SET = new Set([
  ...TARGET_DOCS_FILES,
  ...TARGET_MANTINE_FILES,
])

const GOVERNANCE_FILES = [
  path.resolve(REPO_ROOT, 'AGENTS.md'),
  path.resolve(REPO_ROOT, 'FRONTEND_CONVENTIONS.md'),
  path.resolve(REPO_ROOT, 'README.md'),
  path.resolve(REPO_ROOT, '.agents/rules/markdown-standards.md'),
  path.resolve(REPO_ROOT, '.agents/skills/sqb-frontend-conventions/SKILL.md'),
  path.resolve(REPO_ROOT, '.github/PULL_REQUEST_TEMPLATE.md'),
]

const MODULE_AND_ZONE_DOCS = [
  path.resolve(DOCS_DIR, 'zone-2-implementation.md'),
  path.resolve(DOCS_DIR, 'zone-3-implementation.md'),
  path.resolve(REPO_ROOT, 'src/components/README.md'),
  path.resolve(REPO_ROOT, 'src/components/portal/README.md'),
  path.resolve(REPO_ROOT, 'src/hooks/README.md'),
  path.resolve(REPO_ROOT, 'src/lib/README.md'),
  path.resolve(REPO_ROOT, 'src/services/README.md'),
  path.resolve(REPO_ROOT, 'src/stores/README.md'),
  path.resolve(REPO_ROOT, 'src/styles/README.md'),
  path.resolve(REPO_ROOT, 'src/utils/README.md'),
]

const TARGET_FILES = [...TARGET_DOCS_FILES, ...TARGET_MANTINE_FILES]

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  '.aider-desk',
  '.next',
  'coverage',
  'storybook-static',
])

const REQUIRED_KEYWORDS_BY_FILE = {
  'docs/README.md': [
    'Master Hub',
    'SQB HUST',
    'Vite',
    'Mantine',
    '131',
    'rogym-convention-exempt',
    '01-foundations',
    '02-ui-and-design-system',
    '03-quality-and-security',
    '04-performance-and-ops',
  ],
  'docs/QUICK_REFERENCE.md': [
    'Cheat-Recipes',
    'Definition of Done',
    'STD-',
    'SEM-',
    'A11Y-',
    'MOTION-',
    'MOB-',
    'API-',
    'SEC-',
    'PERF-',
    'OBS-',
    'I18N-',
    'OPS-',
    '131',
  ],
  'docs/01-foundations/architecture-and-structure.md': [
    'Co-location',
    'Rule of Three',
    'react-router-dom',
    'components/ui',
  ],
  'docs/01-foundations/coding-standards.md': [
    'STD-TS-001',
    'rogym-convention-exempt',
    'AbortSignal',
    'React 19',
  ],
  'docs/01-foundations/state-management.md': [
    'TanStack Query',
    'queryKeys',
    'Zustand',
    'STOMP',
    'useSearchParams',
  ],
  'docs/02-ui-and-design-system/component-patterns.md': [
    'Compound',
    'Polymorphic',
    'Error Boundaries',
    'Styles API',
  ],
  'docs/02-ui-and-design-system/forms-and-validation.md': [
    '@mantine/form',
    'uncontrolled',
    'schemaResolver',
    'Zod',
  ],
  'docs/02-ui-and-design-system/design-system-and-styling.md': [
    'Zero-Hex',
    'SEM-HTML-001',
    'SEM-TOKEN-001',
    'brand',
    'module.css',
  ],
  'docs/02-ui-and-design-system/accessibility.md': [
    'A11Y-001',
    'WCAG 2.2 AA',
    'jest-axe',
    'VisuallyHidden',
  ],
  'docs/02-ui-and-design-system/view-transitions-and-motion.md': [
    'MOTION-001',
    'prefers-reduced-motion',
    'useReducedMotion',
    'Transition',
  ],
  'docs/02-ui-and-design-system/responsive-and-touch-ux.md': [
    'MOB-001',
    'rem(44px)',
    'Table.ScrollContainer',
    '100dvh',
  ],
  'docs/03-quality-and-security/testing-and-qa.md': [
    'Vitest',
    '@test-utils',
    'Playwright',
    'jest-axe',
  ],
  'docs/03-quality-and-security/api-contracts-and-resilience.md': [
    'API-001',
    'AbortSignal',
    'Axios',
    'useNetwork',
  ],
  'docs/03-quality-and-security/security-and-auth.md': [
    'SEC-001',
    'DOMPurify',
    'nginx.conf',
    'vercel.json',
    'queryClient.clear()',
  ],
  'docs/04-performance-and-ops/performance-and-web-vitals.md': [
    'PERF-001',
    'manualChunks',
    'lazyWithRetry',
    'react-virtual',
  ],
  'docs/04-performance-and-ops/observability-and-telemetry.md': [
    'OBS-001',
    'traceparent',
    'POJO',
    'PII',
  ],
  'docs/04-performance-and-ops/internationalization.md': [
    'I18N-001',
    'react-i18next',
    'Intl',
    'DirectionProvider',
  ],
  'docs/04-performance-and-ops/release-and-devops.md': [
    'OPS-001',
    'VITE_',
    'Dockerfile',
    'healthz',
    'vercel.json',
  ],
  'docs/mantine/README.md': [
    'mantine.dev',
    'ui.mantine.dev',
    'Zero-Hex',
    'Vite',
  ],
  'docs/mantine/01-strict-rules-and-styling.md': [
    'Zero-Hex',
    'rogym-convention-exempt',
    'module.css',
  ],
  'docs/mantine/02-setup-forms-hooks-guide.md': [
    'postcss.config.mjs',
    'src/theme.ts',
    '@mantine/form',
    '@mantine/hooks',
  ],
  'docs/mantine/03-testing-and-tooling.md': [
    '@test-utils',
    'ui:lint',
    'stylelint',
    'audit:strict',
  ],
  'docs/mantine/04-tanstack-query-guide.md': [
    'queryOptions',
    'STOMP',
    'AbortSignal',
  ],
  'docs/mantine/05-mantine-templates-catalog.md': [
    'AppShell',
    'Stepper',
    'Table.ScrollContainer',
  ],
}

const VALID_MERMAID_TYPES = [
  'flowchart',
  'graph',
  'sequenceDiagram',
  'stateDiagram',
  'stateDiagram-v2',
  'classDiagram',
  'erDiagram',
  'mindmap',
  'xychart-beta',
]

const RAW_EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu

const HARD_BANNED_PHRASES = [
  {
    phrase: 'RoGym',
    pattern: /\bRoGym\b/i,
    message: 'Tên dự án cũ — thay bằng SQB HUST (@sqb/frontend)',
  },
  {
    phrase: 'phòng tập',
    pattern: /phòng\s+tập/i,
    message: 'Bối cảnh nghiệp vụ cũ — thay bằng SQB HUST',
  },
  {
    phrase: 'LINE LIFF',
    pattern: /LINE\s+LIFF/i,
    message: 'Nền tảng không sử dụng trong SQB HUST',
  },
  {
    phrase: 'Intervia',
    pattern: /\bIntervia\b/i,
    message: 'Tên dự án mẫu tham chiếu — thay bằng SQB HUST',
  },
  {
    phrase: 'InterviewCoach',
    pattern: /\bInterviewCoach\b/i,
    message: 'Tên repo mẫu tham chiếu — thay bằng SQB HUST',
  },
  {
    phrase: 'interviewcoach-convention-exempt',
    pattern: /\binterviewcoach-convention-exempt\b/i,
    message: 'Dùng rogym-convention-exempt khớp scripts/audit/ của SQB',
  },
  {
    phrase: 'Next.js',
    pattern: /\bNext\.js\b/i,
    message: 'SQB HUST là SPA React 19 + Vite 5 + React Router v6, không dùng Next.js',
  },
  {
    phrase: 'App Router',
    pattern: /\bApp\s+Router\b/i,
    message: 'SQB HUST dùng React Router v6 SPA, không dùng Next.js App Router',
  },
  {
    phrase: 'next-intl',
    pattern: /\bnext-intl\b/i,
    message: 'SQB HUST dùng react-i18next (vi + ja), không dùng next-intl',
  },
  {
    phrase: 'next/link',
    pattern: /\bnext\/(?:link|image|dynamic|navigation|font)\b/i,
    message: 'Dùng react-router-dom / React.lazy / Mantine Image trên Vite SPA',
  },
  {
    phrase: 'proxy.ts',
    pattern: /\bproxy\.ts\b/i,
    message: 'Không dùng Next.js proxy.ts — SQB dùng Vite proxy / vercel.json / nginx.conf',
  },
  {
    phrase: 'SEM-A11Y-',
    pattern: /\bSEM-A11Y-/i,
    message: 'Nhóm mã trùng đã bỏ — dẫn chiếu trực tiếp tới A11Y-001..012',
  },
  {
    phrase: 'SFIA',
    pattern: /\bSFIA\b/,
    message: 'Thuật ngữ nghiệp vụ của dự án mẫu — thay bằng nghiệp vụ SQB HUST',
  },
  {
    phrase: 'O*NET',
    pattern: /O\\?\*NET/i,
    message: 'Thuật ngữ nghiệp vụ của dự án mẫu — thay bằng nghiệp vụ SQB HUST',
  },
]

const SOFT_WARN_PHRASES = [
  {
    phrase: 'useSWR',
    pattern: /\buseSWR\b/,
    message: 'SQB dùng TanStack Query v5 (useQuery / useMutation) thay cho useSWR',
  },
  {
    phrase: "from 'swr'",
    pattern: /\bfrom\s+['"]swr['"]/,
    message: 'SQB dùng @tanstack/react-query thay vì swr',
  },
  {
    phrase: 'FlashList',
    pattern: /\bFlashList\b/i,
    message: 'Không dùng React Native/FlashList trên Web SPA',
  },
  {
    phrase: 'Doanh Nghiệp Phổ Quát',
    pattern: /Doanh\s*Nghiệp\s*Phổ\s*Quát/i,
    message: 'Dùng "Khung Tiêu Chuẩn Doanh Nghiệp" thay thế',
  },
  {
    phrase: 'Kỷ luật thép',
    pattern: /kỷ\s*luật\s*thép/i,
    message: 'Dùng "quy tắc nghiêm ngặt" thay thế',
  },
]

const SOFT_WARN_EXCLUSION_RE =
  /không dùng|cấm|out-of-scope|bỏ qua|thay thế|chuyển đổi|migrated|legacy|cũ|từ bỏ|chờ gỡ|tránh|thay vì|sai|incorrect|avoid|anti-pattern|client-swr-dedup/i

const LEGACY_FLAT_DOC_RE = /^(?:0[1-9]|1[0-7])-[a-z0-9-]+\.md$/

const RULE_ID_ANCHOR_RE =
  /^(?:std|sem|a11y|sec|perf|obs|api|i18n|ops|motion|mob)-(?:[a-z]+-)?\d{3}$/i

const MULTILINE_NESTED_SUBTLE_SURFACE_RE =
  /light-dark\(\s*var\(\s*--mantine-color-gray-0\s*\)\s*,\s*var\(\s*--mantine-color-dark-6\s*\)\s*\)/g

function toDisplayKey(filePath) {
  return path.relative(REPO_ROOT, filePath).replace(/\\/g, '/')
}

function isInDocsCore(filePath) {
  return TARGET_DOCS_FILES.includes(path.resolve(filePath))
}

function isTopicDoc(filePath) {
  const rel = toDisplayKey(filePath)
  return /^docs\/0[1-4]-[a-z-]+\/[a-z0-9-]+\.md$/.test(rel)
}

function isNormativeDoc(filePath) {
  return NORMATIVE_CODE_LINT_SET.has(path.resolve(filePath))
}

function findMarkdownFiles(dir) {
  const results = []
  if (!fs.existsSync(dir)) return results
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...findMarkdownFiles(fullPath))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(fullPath)
    }
  }
  return results
}

function parseCliArgs(argv) {
  const filesIdx = argv.indexOf('--files')
  if (filesIdx === -1) {
    return { scoped: false, rawPaths: [] }
  }
  const rawPaths = []
  for (let i = filesIdx + 1; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) break
    rawPaths.push(argv[i])
  }
  return { scoped: true, rawPaths }
}

function expandTargetPaths(rawPaths) {
  const files = []
  const missing = []
  for (const raw of rawPaths) {
    const resolved = path.isAbsolute(raw)
      ? raw
      : path.resolve(REPO_ROOT, raw)
    if (!fs.existsSync(resolved)) {
      missing.push(raw)
      continue
    }
    const stat = fs.statSync(resolved)
    if (stat.isDirectory()) {
      files.push(...findMarkdownFiles(resolved))
    } else if (stat.isFile() && resolved.endsWith('.md')) {
      files.push(resolved)
    }
  }
  return { files: [...new Set(files)].sort((a, b) => a.localeCompare(b)), missing }
}

export function strictGfmSlug(text) {
  return text
    .toLowerCase()
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~[\]()]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

function collectFileMetrics(lines) {
  let codeBlocks = 0
  let mermaidBlocks = 0
  let inBlock = false
  for (const line of lines) {
    const trimmed = line.trimStart()
    if (trimmed.startsWith('```')) {
      if (!inBlock) {
        inBlock = true
        codeBlocks += 1
        if (/^```mermaid\b/.test(trimmed)) mermaidBlocks += 1
      } else {
        inBlock = false
      }
    }
  }
  return { lines: lines.length, codeBlocks, mermaidBlocks }
}

function stripFencedCodeBlocksPreservingLines(content) {
  const lines = content.split(/\r?\n/)
  let inCode = false
  return lines
    .map((line) => {
      if (line.trimStart().startsWith('```')) {
        inCode = !inCode
        return ''
      }
      return inCode ? '' : line
    })
    .join('\n')
}

function extractMermaidBlocks(content) {
  const blocks = []
  const regex = /```mermaid\s*\r?\n([\s\S]*?)```/g
  let match
  while ((match = regex.exec(content)) !== null) {
    blocks.push(match[1])
  }
  return blocks
}

export function checkNoRawEmojisContent(displayKey, content) {
  let errors = 0
  const lines = content.split(/\r?\n/)

  lines.forEach((line, idx) => {
    const matches = line.match(RAW_EMOJI_RE)
    if (matches && matches.length > 0) {
      const uniqueList = [...new Set(matches)].join(' ')
      console.error(
        `[FAIL] [${displayKey}:${idx + 1}] [DOCS-NO-RAW-EMOJI] Phát hiện raw Unicode icon/emoji bị CẤM (${uniqueList}) — thay bằng nhãn chữ chuẩn (\`ERROR\`, \`WARN\`, \`// Incorrect:\`, \`// Correct:\`).`
      )
      errors += 1
    }
  })

  return errors
}

export function checkNoRawEmojis(files) {
  console.log(
    '\n[INFO] Kiểm tra quy chuẩn Zero Raw-Icon (cấm Unicode emojis)...'
  )
  let errors = 0

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    errors += checkNoRawEmojisContent(displayKey, content)
  }

  if (errors === 0) {
    console.log(
      '[PASS] [Zero Raw-Icon] 100% tệp Markdown không chứa raw Unicode icon/emoji.'
    )
  } else {
    console.error(
      `[FAIL] [Zero Raw-Icon] Phát hiện ${errors} dòng chứa raw Unicode emoji.`
    )
  }

  return errors
}

export function checkSixPartAnatomyContent(displayKey, content) {
  let errors = 0
  const stripped = stripFencedCodeBlocksPreservingLines(content)

  if (!/^##\s+(?:MỤC LỤC|TABLE OF CONTENTS)/im.test(stripped)) {
    console.error(
      `[FAIL] [${displayKey}] [DOCS-ANATOMY] Thiếu mục "## MỤC LỤC" theo chuẩn Unified 6-Part Anatomy.`
    )
    errors += 1
  }

  if (!/^```mermaid\b/m.test(content)) {
    console.error(
      `[FAIL] [${displayKey}] [DOCS-ANATOMY] Thiếu sơ đồ kiến trúc Mermaid (\`\`\`mermaid).`
    )
    errors += 1
  }

  const hasComparison =
    /anti-pattern/i.test(stripped) &&
    /(?:best practice|chuẩn mực)/i.test(stripped)
  if (!hasComparison) {
    console.error(
      `[FAIL] [${displayKey}] [DOCS-ANATOMY] Thiếu phần đối chiếu Anti-Pattern vs Best Practice / Chuẩn mực.`
    )
    errors += 1
  }

  const ciHeadingMatch = stripped.match(
    /^#{2,3}\s+.*(?:ánh xạ tooling|tooling kiểm toán|tooling ci|bảng lệnh kiểm thử).*$/im
  )
  if (!ciHeadingMatch) {
    console.error(
      `[FAIL] [${displayKey}] [DOCS-ANATOMY] Thiếu mục Ánh xạ Tooling Kiểm toán CI.`
    )
    errors += 1
  } else {
    const afterCiHeading = stripped.slice(ciHeadingMatch.index)
    const nextH2Offset = afterCiHeading.slice(1).search(/^##\s+/m)
    const ciSection =
      nextH2Offset > 0
        ? afterCiHeading.slice(0, nextH2Offset + 1)
        : afterCiHeading
    if (!/^\|[\s:-]+\|/m.test(ciSection)) {
      console.error(
        `[FAIL] [${displayKey}] [DOCS-ANATOMY] Mục Ánh xạ Tooling CI bắt buộc có bảng Markdown (| ... |).`
      )
      errors += 1
    }
  }

  const checklistCount = (stripped.match(/^\s*-\s+\[\s\]/gm) || []).length
  if (checklistCount < 6) {
    console.error(
      `[FAIL] [${displayKey}] [DOCS-ANATOMY] Checklist PR Review Gate cần tối thiểu 6 tiêu chí checkbox "- [ ]" (hiện có ${checklistCount}).`
    )
    errors += 1
  }

  return errors
}

export function checkSixPartAnatomy(files) {
  console.log(
    '\n[INFO] Kiểm tra khung cấu trúc Unified 6-Part Anatomy trên các chuyên đề...'
  )
  let errors = 0
  let checked = 0

  for (const filePath of files) {
    if (!fs.existsSync(filePath) || !isTopicDoc(filePath)) continue
    checked += 1
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    errors += checkSixPartAnatomyContent(displayKey, content)
  }

  if (errors === 0) {
    console.log(
      `[PASS] [6-Part Anatomy] Đã kiểm tra ${checked} chuyên đề (0 lỗi).`
    )
  } else {
    console.error(
      `[FAIL] [6-Part Anatomy] Phát hiện ${errors} thiếu sót cấu trúc trên ${checked} chuyên đề.`
    )
  }

  return errors
}

export function checkMermaidSyntax(displayKey, content) {
  let errors = 0
  const blocks = extractMermaidBlocks(content)
  blocks.forEach((code, idx) => {
    const hasValidType = VALID_MERMAID_TYPES.some((t) => code.includes(t))
    if (!hasValidType) {
      console.error(
        `[FAIL] [${displayKey}] Khối Mermaid #${idx + 1} thiếu chỉ định loại biểu đồ hợp lệ!`
      )
      errors += 1
    }

    const lines = code.split('\n')
    lines.forEach((line, lineIdx) => {
      if (/\(\[[^"]*?\([^"]*?\]\)/.test(line)) {
        console.error(
          `[FAIL] [${displayKey}] Khối Mermaid #${idx + 1} dòng ${lineIdx + 1}: Dấu ngoặc đơn chưa bọc nháy kép trong stadium node ([...])!`
        )
        errors += 1
      }
      if (/-->\|[^"|\n]*?\([^"|\n]*?\|/.test(line)) {
        console.error(
          `[FAIL] [${displayKey}] Khối Mermaid #${idx + 1} dòng ${lineIdx + 1}: Dấu ngoặc đơn chưa bọc nháy kép trong nhãn cạnh (-->|...|)!`
        )
        errors += 1
      }
    })
  })
  return errors
}

function checkNoAbsolutePaths(displayKey, content) {
  let errors = 0
  const lines = content.split(/\r?\n/)
  lines.forEach((line, idx) => {
    const stripped = line.replace(/`[^`\n]*`/g, '')
    if (
      stripped.includes('file:///') ||
      /file:\/\/[a-zA-Z]:/.test(stripped) ||
      /\([a-zA-Z]:[/\\]/.test(stripped) ||
      /\(\/Users\//.test(stripped) ||
      /\(\/home\//.test(stripped)
    ) {
      console.error(
        `[FAIL] [${displayKey}:${idx + 1}] Phát hiện đường dẫn tuyệt đối bị CẤM: "${line.trim()}"`
      )
      errors += 1
    }
  })
  return errors
}

function checkDocKeywords(displayKey, content) {
  let warnings = 0
  const requiredKeywords = REQUIRED_KEYWORDS_BY_FILE[displayKey] || []
  const lowerContent = content.toLowerCase()
  for (const kw of requiredKeywords) {
    if (!lowerContent.includes(kw.toLowerCase())) {
      console.warn(`[WARN] [${displayKey}] Thiếu từ khóa cốt lõi: "${kw}"`)
      warnings += 1
    }
  }
  return warnings
}

function checkDocVersion(filePath, displayKey, content) {
  if (!isInDocsCore(filePath)) return 0
  if (!/Phiên bản:\*\*?\s*9\.0|Version:\*\*?\s*9\.0/i.test(content)) {
    console.error(
      `[FAIL] [${displayKey}] Thiếu khai báo phiên bản chuẩn "Phiên bản: 9.0" ở Header Metadata!`
    )
    return 1
  }
  return 0
}

function getFileAnchors(fPath, fileAnchorsCache) {
  if (fileAnchorsCache.has(fPath)) return fileAnchorsCache.get(fPath)
  const text = fs.readFileSync(fPath, 'utf-8')
  const stripped = stripFencedCodeBlocksPreservingLines(text)
  const anchors = new Set()

  const aTagRegex = /<a\s+(?:id|name)=["']([^"']+)["']/gi
  let m
  while ((m = aTagRegex.exec(stripped)) !== null) {
    anchors.add(m[1].toLowerCase())
  }

  for (const line of stripped.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed.startsWith('#')) {
      const match = trimmed.match(/^#{1,6}\s+(.+)$/)
      if (match) {
        const cleanHeading = match[1].replace(/<[^>]*>/g, '').trim()
        anchors.add(strictGfmSlug(cleanHeading))
      }
    }
  }

  fileAnchorsCache.set(fPath, anchors)
  return anchors
}

function validateSingleLink(
  linkHref,
  linkText,
  filePath,
  displayKey,
  fileAnchorsCache,
  scopedContext
) {
  const href = linkHref.trim()

  if (
    href.startsWith('file:') ||
    /^[a-zA-Z]:[/\\]/.test(href) ||
    href.startsWith('/Users/') ||
    href.startsWith('/home/')
  ) {
    console.error(
      `[FAIL] [${displayKey}] Phát hiện đường dẫn tuyệt đối bị CẤM trong liên kết: "${href}" (Text: "${linkText}")`
    )
    return { error: true, counted: true }
  }

  if (
    !href ||
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:')
  ) {
    return { error: false, counted: false }
  }

  const [targetPath, hash] = href.split('#')
  let resolvedFile = filePath

  if (targetPath) {
    resolvedFile = path.resolve(path.dirname(filePath), targetPath)
    if (!fs.existsSync(resolvedFile)) {
      if (scopedContext.scoped && isNormativeDoc(resolvedFile)) {
        console.log(
          `[INFO] [Scoped Skip] [${displayKey}] Bỏ qua liên kết tới file docs chưa tạo ở đợt sau: "${href}"`
        )
        return { error: false, counted: false }
      }
      console.error(
        `[FAIL] [${displayKey}] Liên kết hỏng tới tệp: "${href}" (đích không tồn tại: ${resolvedFile})`
      )
      return { error: true, counted: true }
    }
  }

  if (hash && fs.existsSync(resolvedFile)) {
    const isSameFile = resolvedFile === filePath
    const isTargetInScope =
      !scopedContext.scoped ||
      isSameFile ||
      scopedContext.scopeSet.has(resolvedFile) ||
      !isNormativeDoc(resolvedFile)

    if (!isTargetInScope) {
      return { error: false, counted: false }
    }

    const targetAnchors = getFileAnchors(resolvedFile, fileAnchorsCache)
    const normalizedHash = decodeURIComponent(hash).toLowerCase()
    const rawHash = hash.toLowerCase()

    if (!targetAnchors.has(normalizedHash) && !targetAnchors.has(rawHash)) {
      console.error(
        `[FAIL] [${displayKey}] Neo liên kết hỏng: "#${hash}" không tồn tại trong ${toDisplayKey(resolvedFile)} (Text: "${linkText}")`
      )
      return { error: true, counted: true }
    }
  }

  return { error: false, counted: true }
}

function checkDocLinksAndAnchors(files, fileAnchorsCache, scopedContext) {
  console.log(
    '\n[INFO] Kiểm tra tính toàn vẹn của liên kết nội bộ và neo tiêu đề (Anchor Links)...'
  )
  let errors = 0
  let validatedLinksCount = 0
  const linkRegex = /(?<!!)\[([^[\]]*)\]\(([^()\s]+)\)/g

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    const stripped = stripFencedCodeBlocksPreservingLines(content)
      .split(/\r?\n/)
      .map((line) => line.replace(/(`+)(?:(?!\1)[^\n])*\1/g, ''))
      .join('\n')
    let linkMatch

    while ((linkMatch = linkRegex.exec(stripped)) !== null) {
      const res = validateSingleLink(
        linkMatch[2],
        linkMatch[1],
        filePath,
        displayKey,
        fileAnchorsCache,
        scopedContext
      )
      if (res.error) errors += 1
      if (res.counted) validatedLinksCount += 1
    }
  }

  console.log(
    `[${errors === 0 ? 'PASS' : 'FAIL'}] [Link Integrity] Đã xác thực ${validatedLinksCount} liên kết nội bộ & neo tiêu đề (${errors} lỗi).`
  )
  return errors
}

function checkTableOfContentsIntegrity(files) {
  console.log(
    '\n[INFO] Kiểm tra tính toàn vẹn của Mục lục (Table of Contents Integrity)...'
  )
  let errors = 0
  let totalTocLinks = 0

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    const stripped = stripFencedCodeBlocksPreservingLines(content)
    const lines = stripped.split(/\r?\n/)

    let inToc = false
    const headings = []
    const explicitAnchors = new Set()
    const tocLinks = []

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i]

      for (const m of line.matchAll(/<a\s+(?:id|name)=["']([^"']+)["']/gi)) {
        explicitAnchors.add(m[1].toLowerCase())
      }

      if (/^##\s+(MỤC LỤC|TABLE OF CONTENTS)/i.test(line)) {
        inToc = true
        continue
      }
      if (inToc) {
        if (
          (/^##\s+/i.test(line) && !/MỤC LỤC|TABLE OF CONTENTS/i.test(line)) ||
          (/^---/.test(line) && i > 10)
        ) {
          inToc = false
        } else {
          for (const m of line.matchAll(/\[([^\]]+)\]\(#([^)]+)\)/g)) {
            tocLinks.push({
              line: i + 1,
              text: m[1].trim(),
              href: m[2].trim(),
            })
          }
        }
      }

      const h = line.match(/^(#{1,6})\s+(.+)$/)
      if (h) {
        headings.push({
          line: i + 1,
          clean: h[2].replace(/<[^>]*>/g, '').trim(),
        })
      }
    }

    if (tocLinks.length === 0) continue

    for (const link of tocLinks) {
      totalTocLinks += 1
      const target = decodeURIComponent(link.href).toLowerCase()
      if (explicitAnchors.has(target)) continue

      const isHeadingMatch = headings.some(
        (h) => strictGfmSlug(h.clean) === target
      )
      if (!isHeadingMatch) {
        console.error(
          `[FAIL] [${displayKey}:${link.line}] Lỗi điều hướng Mục lục: [${link.text}](#${link.href})`
        )
        errors += 1
      }
    }
  }

  console.log(
    `[${errors === 0 ? 'PASS' : 'FAIL'}] [TOC Integrity] Đã kiểm tra ${totalTocLinks} liên kết trong Mục lục (${errors} lỗi).`
  )
  return errors
}

export function checkBannedPhrasesContent(displayKey, content) {
  let errors = 0
  let warnings = 0
  const lines = content.split(/\r?\n/)

  lines.forEach((line, idx) => {
    if (line.includes('verify-allow-term')) return

    // Do not flag technical legacy identifiers (--rogym-* / rogym-convention-exempt / rogym-theme)
    const sanitizedForRoGym = line
      .replace(/\brogym-convention-exempt\b/gi, '')
      .replace(/--rogym-[a-z0-9-]*/gi, '')
      .replace(/\brogym-[a-z0-9-]+/gi, '')

    for (const rule of HARD_BANNED_PHRASES) {
      const targetLine =
        rule.phrase === 'RoGym' ? sanitizedForRoGym : line
      if (rule.pattern.test(targetLine)) {
        console.error(
          `[FAIL] [${displayKey}:${idx + 1}] Phát hiện thuật ngữ BỊ CẤM "${rule.phrase}": ${rule.message}`
        )
        errors += 1
      }
    }

    if (SOFT_WARN_EXCLUSION_RE.test(line)) return

    for (const rule of SOFT_WARN_PHRASES) {
      if (rule.pattern.test(line)) {
        console.warn(
          `[WARN] [${displayKey}:${idx + 1}] Cảnh báo thuật ngữ cần rà soát "${rule.phrase}": ${rule.message}`
        )
        warnings += 1
      }
    }
  })

  return { errors, warnings }
}

export function checkBannedPhrases(files) {
  console.log(
    '\n[INFO] Kiểm tra từ khóa kế thừa bị cấm (ERROR) & thuật ngữ cần rà soát (WARN)...'
  )
  let errors = 0
  let warnings = 0

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    if (
      displayKey === 'docs/zone-2-implementation.md' ||
      displayKey === 'docs/zone-3-implementation.md' ||
      displayKey === 'src/components/portal/README.md'
    ) {
      continue
    }
    const content = fs.readFileSync(filePath, 'utf-8')
    const res = checkBannedPhrasesContent(displayKey, content)
    errors += res.errors
    warnings += res.warnings
  }

  if (errors === 0 && warnings === 0) {
    console.log(
      '[PASS] [Phrasing Linter] 100% tệp không chứa thuật ngữ bị cấm hay từ ngữ dịch thô.'
    )
  } else {
    console.log(
      `[INFO] [Phrasing Linter] Hoàn tất (${errors} lỗi nghiêm trọng, ${warnings} cảnh báo).`
    )
  }

  return { errors, warnings }
}

function checkSemHeadingUniqueness(files) {
  console.log(
    '\n[INFO] Kiểm tra tính duy nhất của các định nghĩa quy chuẩn SEM-*...'
  )
  let errors = 0
  const semDefinitions = new Map()

  for (const filePath of files) {
    if (!fs.existsSync(filePath) || !isInDocsCore(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    if (path.basename(filePath) === 'QUICK_REFERENCE.md') continue
    const content = stripFencedCodeBlocksPreservingLines(
      fs.readFileSync(filePath, 'utf-8')
    )
    const lines = content.split(/\r?\n/)

    lines.forEach((line, lineIndex) => {
      const headingMatch = line.match(
        /^#{1,6}\s+(?:[\d.]+\s+)?`?(SEM-[A-Z0-9]+-\d+)`?/
      )
      const anchorMatch = line.match(
        /<a\s+(?:id|name)=["'](sem-[a-z0-9]+-\d+)["']/i
      )
      const semId = headingMatch
        ? headingMatch[1].toUpperCase()
        : anchorMatch
          ? anchorMatch[1].toUpperCase()
          : null

      if (!semId) return

      const existing = semDefinitions.get(semId)
      if (existing) {
        if (
          existing.displayKey === displayKey &&
          Math.abs(existing.line - (lineIndex + 1)) <= 2
        ) {
          return
        }
        console.error(`[FAIL] Trùng lặp định nghĩa mã quy chuẩn [${semId}]:`)
        console.error(
          `   - Định nghĩa trước tại: ${existing.displayKey}:${existing.line}`
        )
        console.error(
          `   - Định nghĩa trùng tại: ${displayKey}:${lineIndex + 1}`
        )
        errors += 1
      } else {
        semDefinitions.set(semId, { displayKey, line: lineIndex + 1 })
      }
    })
  }

  console.log(
    `[${errors === 0 ? 'PASS' : 'FAIL'}] [SEM Uniqueness] Đã kiểm tra ${semDefinitions.size} định nghĩa SEM-* (${errors} trùng lặp).`
  )
  return errors
}

function preserveLinesReplace(match) {
  return match.replace(/[^\n]/g, ' ')
}

function extractPositiveLines(blockLines) {
  const firstNonEmpty =
    blockLines.find((l) => l.trim().length > 0)?.trim() || ''

  if (
    /^(?:\/\/|\/\*)\s*(?:docs-snippet-skip|docs-non-module|legacy\b)/i.test(
      firstNonEmpty
    )
  ) {
    return null
  }

  let inNegativeSection = false
  return blockLines.map((line) => {
    const trimmed = line.trim()

    if (
      /^(?:\/\/|\/\*|\{\s*\/\*)\s*(?:Incorrect\b|Avoid\b|Bad\b|SAI\b|TRÁNH\b|Anti-Pattern\b)/i.test(
        trimmed
      )
    ) {
      inNegativeSection = true
      return ''
    }

    if (
      /^(?:\/\/|\/\*|\{\s*\/\*)\s*(?:Correct\b|Preferred\b|Good\b|ĐÚNG\b|CHUẨN\b)/i.test(
        trimmed
      )
    ) {
      inNegativeSection = false
      return ''
    }

    if (inNegativeSection) {
      return ''
    }

    if (
      /(?:anti-pattern|antipattern|bad-example|không nên|\/\/\s*(?:sai|incorrect|avoid)\b)/i.test(
        trimmed
      )
    ) {
      return ''
    }

    return line
  })
}

export function checkNoClientCodeExtractionLines(
  positiveLines,
  blockStartLine,
  displayKey
) {
  let errors = 0
  const importPathRe =
    /(?:from\s+['"](@\/[^'"]+)['"]|import\(\s*['"](@\/[^'"]+)['"]\s*\))/g

  positiveLines.forEach((pLine, pIdx) => {
    const trimmed = pLine.trim()
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*')) {
      return
    }
    let m
    while ((m = importPathRe.exec(pLine)) !== null) {
      const specifier = m[1] || m[2]
      if (!ALLOWED_INTERNAL_ALIASES.has(specifier)) {
        const actualLine = blockStartLine + pIdx + 1
        console.error(
          `[FAIL] [${displayKey}:${actualLine}] [DOCS-NO-CLIENT-EXTRACT] Cấm import/trích xuất trực tiếp từ mã nguồn nội bộ "${specifier}" trong code block tích cực (chỉ cho phép "@/theme" và "@test-utils").`
        )
        errors += 1
      }
    }
  })

  return errors
}

export function checkMarkdownCodeBlocksContent(displayKey, content) {
  let errors = 0
  let codeBlocksCount = 0
  const lines = content.split(/\r?\n/)

  let inCodeBlock = false
  let codeLang = ''
  let blockStartLine = 0
  let blockLines = []

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const trimmedStart = line.trimStart()
    const codeFenceMatch = trimmedStart.match(/^```([a-zA-Z0-9_-]*)/)

    if (codeFenceMatch && !inCodeBlock) {
      inCodeBlock = true
      codeLang = codeFenceMatch[1].toLowerCase()
      blockStartLine = i + 1
      blockLines = []
      codeBlocksCount += 1
      continue
    }

    if (trimmedStart.startsWith('```') && inCodeBlock) {
      inCodeBlock = false

      const isJsLike = ['tsx', 'ts', 'jsx', 'js'].includes(codeLang)
      const isCss = codeLang === 'css'

      if (isJsLike || isCss) {
        const positiveLines = extractPositiveLines(blockLines)
        if (positiveLines && positiveLines.some((l) => l.trim().length > 0)) {
          let positiveSource = positiveLines.join('\n')

          const isGlobalCss =
            isCss &&
            /@layer\s+|@import\s+['"]@mantine\/|::view-transition|:root\s*\{/.test(
              positiveSource
            )

          if (!isGlobalCss) {
            if (isCss) {
              positiveSource = positiveSource.replace(
                MULTILINE_NESTED_SUBTLE_SURFACE_RE,
                preserveLinesReplace
              )
            }

            const virtualFile = isCss
              ? 'snippet.module.css'
              : `snippet.${codeLang}`
            const analysis = analyzeSource(positiveSource, virtualFile)

            for (const issue of analysis.errors) {
              const actualLine = blockStartLine + issue.line
              console.error(
                `[FAIL] [${displayKey}:${actualLine}] [${issue.ruleId}] Code block vi phạm quy chuẩn Mantine v9: ${issue.message}`
              )
              errors += 1
            }

            if (isJsLike) {
              errors += checkNoClientCodeExtractionLines(
                positiveLines,
                blockStartLine,
                displayKey
              )

              positiveLines.forEach((pLine, pIdx) => {
                const trimmed = pLine.trim()
                if (
                  /console\.log\(/.test(trimmed) &&
                  !trimmed.startsWith('//') &&
                  !trimmed.includes('docs-allow-console')
                ) {
                  const actualLine = blockStartLine + pIdx + 1
                  console.error(
                    `[FAIL] [${displayKey}:${actualLine}] [STD-CLEAN-001] Cấm sử dụng trực tiếp "console.log(" trong ví dụ mã nguồn tích cực.`
                  )
                  errors += 1
                }
              })
            }
          }
        }
      }
      continue
    }

    if (inCodeBlock) {
      blockLines.push(line)
    }
  }

  return { errors, codeBlocksCount }
}

export function checkMarkdownCodeBlocks(files) {
  console.log(
    '\n[INFO] Kiểm tra tuân thủ Mantine v9 Zero-Hex & cấm trích xuất nội bộ trong các khối code Markdown...'
  )
  let errors = 0
  let totalBlocks = 0

  for (const filePath of files) {
    if (!fs.existsSync(filePath) || !isNormativeDoc(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    const res = checkMarkdownCodeBlocksContent(displayKey, content)
    errors += res.errors
    totalBlocks += res.codeBlocksCount
  }

  console.log(
    `[${errors === 0 ? 'PASS' : 'FAIL'}] [Code Block Linter] Đã kiểm tra ${totalBlocks} khối mã nguồn (${errors} lỗi).`
  )
  return errors
}

export function checkQuickRefRuleSync(
  docsFiles,
  fileAnchorsCache,
  enforceExactTotal = true
) {
  console.log(
    '\n[INFO] Đối chiếu 2 chiều 131 Core Rule IDs (+ 2 nhóm Sub-Rules) giữa QUICK_REFERENCE.md và 16 chuyên đề SSOT...'
  )
  if (!fs.existsSync(QUICK_REF_PATH)) {
    console.error(
      `[FAIL] Không tìm thấy QUICK_REFERENCE.md tại: ${QUICK_REF_PATH}`
    )
    return 1
  }

  let errors = 0
  const qrContent = stripFencedCodeBlocksPreservingLines(
    fs.readFileSync(QUICK_REF_PATH, 'utf-8')
  )

  const qrRuleLinkRe =
    /^\|\s*\[`((?:STD|SEM|A11Y|SEC|PERF|OBS|API|I18N|OPS|MOTION|MOB)-(?:[A-Z]+-)?\d{3})`\]\(([^)#\s]+)#([^)\s]+)\)/gm
  const qrRules = new Map()
  let match

  while ((match = qrRuleLinkRe.exec(qrContent)) !== null) {
    const [, ruleId, relTarget, anchor] = match
    const normalizedId = ruleId.toUpperCase()
    const resolvedTarget = path.resolve(path.dirname(QUICK_REF_PATH), relTarget)

    if (qrRules.has(normalizedId)) {
      console.error(
        `[FAIL] [QuickRef Sync] Trùng lặp Rule ID [${normalizedId}] trong QUICK_REFERENCE.md!`
      )
      errors += 1
      continue
    }

    qrRules.set(normalizedId, {
      target: resolvedTarget,
      anchor: anchor.toLowerCase(),
    })

    if (!fs.existsSync(resolvedTarget)) {
      console.error(
        `[FAIL] [QuickRef Sync] [${normalizedId}] trỏ tới file không tồn tại: ${relTarget}`
      )
      errors += 1
      continue
    }

    const anchors = getFileAnchors(resolvedTarget, fileAnchorsCache)
    if (!anchors.has(anchor.toLowerCase())) {
      console.error(
        `[FAIL] [QuickRef Sync] [${normalizedId}] neo "#${anchor}" không tồn tại trong ${toDisplayKey(resolvedTarget)}`
      )
      errors += 1
    }
  }

  const definedTopicRules = new Map()
  for (const filePath of docsFiles) {
    if (!fs.existsSync(filePath) || !isTopicDoc(filePath)) {
      continue
    }
    const content = stripFencedCodeBlocksPreservingLines(
      fs.readFileSync(filePath, 'utf-8')
    )
    for (const m of content.matchAll(/<a\s+(?:id|name)=["']([^"']+)["']/gi)) {
      const id = m[1].toLowerCase()
      if (RULE_ID_ANCHOR_RE.test(id)) {
        definedTopicRules.set(id.toUpperCase(), toDisplayKey(filePath))
      }
    }
  }

  for (const [ruleId, sourceFile] of definedTopicRules.entries()) {
    if (!qrRules.has(ruleId)) {
      console.error(
        `[FAIL] [QuickRef Sync] Core Rule ID [${ruleId}] định nghĩa tại ${sourceFile} chưa có trong bảng ma trận QUICK_REFERENCE.md!`
      )
      errors += 1
    }
  }

  if (enforceExactTotal) {
    if (
      qrRules.size !== EXPECTED_CORE_RULE_COUNT ||
      definedTopicRules.size !== EXPECTED_CORE_RULE_COUNT
    ) {
      console.error(
        `[FAIL] [QuickRef Sync] Tổng số Core Rule IDs phải đúng ${EXPECTED_CORE_RULE_COUNT} (QUICK_REFERENCE.md: ${qrRules.size}, 16 chuyên đề: ${definedTopicRules.size}). Tách nhóm Sub-Rules sang #std-js-group và #std-adv-group.`
      )
      errors += 1
    }

    if (fs.existsSync(CODING_STANDARDS_PATH)) {
      const stdAnchors = getFileAnchors(CODING_STANDARDS_PATH, fileAnchorsCache)
      for (const groupId of REQUIRED_SUB_RULE_GROUPS) {
        if (!stdAnchors.has(groupId)) {
          console.error(
            `[FAIL] [QuickRef Sync] Thiếu anchor nhóm Sub-Rules "#${groupId}" trong coding-standards.md.`
          )
          errors += 1
        }
        if (!qrContent.includes(`#${groupId}`)) {
          console.error(
            `[FAIL] [QuickRef Sync] QUICK_REFERENCE.md chưa liên kết tới nhóm Sub-Rules "#${groupId}".`
          )
          errors += 1
        }
      }
    }
  }

  console.log(
    `[${errors === 0 ? 'PASS' : 'FAIL'}] [QuickRef Sync] Đã đối chiếu ${qrRules.size} Core Rule IDs trong QUICK_REFERENCE.md vs ${definedTopicRules.size} Core Rule IDs tại 16 chuyên đề (${errors} lỗi).`
  )
  return errors
}

function checkNoLegacyFlatDocsLeft() {
  if (!fs.existsSync(DOCS_DIR)) return 0
  const entries = fs.readdirSync(DOCS_DIR, { withFileTypes: true })
  let errors = 0

  for (const entry of entries) {
    if (entry.isFile() && LEGACY_FLAT_DOC_RE.test(entry.name)) {
      console.error(
        `[FAIL] [Migration Cleanup] Còn sót file phẳng cũ chưa gỡ bỏ tại docs/${entry.name}!`
      )
      errors += 1
    }
  }

  return errors
}

export function verifyFiles(argv = process.argv.slice(2)) {
  const cli = parseCliArgs(argv)
  let totalErrors = 0
  let totalWarnings = 0
  const fileStats = {}

  let targetFilesToAudit = []
  let extendedFilesToAudit = []

  if (cli.scoped) {
    console.log(
      '[INFO] Chạy kiểm toán tài liệu SQB HUST (SCOPED MODE --files)...'
    )
    const expanded = expandTargetPaths(cli.rawPaths)
    for (const missingPath of expanded.missing) {
      console.error(`[FAIL] Đường dẫn không tồn tại: ${missingPath}`)
      totalErrors += 1
    }
    targetFilesToAudit = expanded.files
    extendedFilesToAudit = expanded.files
  } else {
    console.log(
      '[INFO] Bắt đầu kiểm tra tính toàn vẹn toàn diện hệ thống tài liệu SQB HUST Frontend (FULL MODE)...'
    )
    targetFilesToAudit = TARGET_FILES
    extendedFilesToAudit = [
      ...new Set([
        ...TARGET_FILES,
        ...GOVERNANCE_FILES.filter((f) => fs.existsSync(f)),
        ...MODULE_AND_ZONE_DOCS.filter((f) => fs.existsSync(f)),
      ]),
    ]
  }

  console.log(
    `[INFO] Tổng số tệp Markdown được quét: ${extendedFilesToAudit.length} tệp.`
  )

  for (const filePath of targetFilesToAudit) {
    if (!fs.existsSync(filePath)) {
      console.error(
        `[FAIL] File bắt buộc không tồn tại: ${toDisplayKey(filePath)}`
      )
      totalErrors += 1
      continue
    }
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.split(/\r?\n/)
    const displayKey = toDisplayKey(filePath)
    fileStats[displayKey] = collectFileMetrics(lines)
    totalWarnings += checkDocKeywords(displayKey, content)
    totalErrors += checkDocVersion(filePath, displayKey, content)
  }

  console.log(
    '\n[INFO] Kiểm tra quy chuẩn đường dẫn và cú pháp Mermaid trên các tệp Markdown...'
  )
  for (const filePath of extendedFilesToAudit) {
    if (!fs.existsSync(filePath)) continue
    const displayKey = toDisplayKey(filePath)
    const content = fs.readFileSync(filePath, 'utf-8')
    totalErrors += checkNoAbsolutePaths(displayKey, content)
    totalErrors += checkMermaidSyntax(displayKey, content)
  }

  totalErrors += checkNoRawEmojis(extendedFilesToAudit)
  totalErrors += checkSixPartAnatomy(extendedFilesToAudit)

  const fileAnchorsCache = new Map()
  const scopedContext = {
    scoped: cli.scoped,
    scopeSet: new Set(extendedFilesToAudit),
  }

  totalErrors += checkDocLinksAndAnchors(
    extendedFilesToAudit,
    fileAnchorsCache,
    scopedContext
  )
  totalErrors += checkTableOfContentsIntegrity(extendedFilesToAudit)

  const phrasingRes = checkBannedPhrases(extendedFilesToAudit)
  totalErrors += phrasingRes.errors
  totalWarnings += phrasingRes.warnings

  totalErrors += checkSemHeadingUniqueness(extendedFilesToAudit)
  totalErrors += checkMarkdownCodeBlocks(extendedFilesToAudit)

  if (!cli.scoped || scopedContext.scopeSet.has(QUICK_REF_PATH)) {
    const docsFilesForSync = cli.scoped
      ? TARGET_DOCS_FILES.filter((f) => fs.existsSync(f))
      : TARGET_DOCS_FILES
    totalErrors += checkQuickRefRuleSync(
      docsFilesForSync,
      fileAnchorsCache,
      !cli.scoped
    )
  }

  if (!cli.scoped) {
    totalErrors += checkNoLegacyFlatDocsLeft()
  }

  console.log('\n[INFO] Thống kê cấu trúc tài liệu đã kiểm toán:')
  console.table(fileStats)

  if (totalErrors === 0) {
    console.log(
      `\n[PASS] Kiểm tra hoàn tất! 100% tệp Markdown tuân thủ quy chuẩn SQB HUST v9.0 (Errors: 0, Warnings: ${totalWarnings}).`
    )
  } else {
    console.error(
      `\n[FAIL] Phát hiện ${totalErrors} lỗi toàn vẹn nghiêm trọng! (Warnings: ${totalWarnings})`
    )
  }

  return { totalErrors, totalWarnings, fileStats }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isMain) {
  const result = verifyFiles()
  if (result.totalErrors > 0) {
    process.exit(1)
  }
}
