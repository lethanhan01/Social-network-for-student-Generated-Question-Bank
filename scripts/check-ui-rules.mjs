#!/usr/bin/env node
/**
 * Static UI linter enforcing SQB HUST Mantine v9 Zero-Hex Semantic-Only rules.
 *
 * Usage:
 *   npm run ui:lint                          # Default scope: Mantine-managed files (src/theme.ts, src/styles/*.module.css, src/test/test-utils, src/test/mantine-setup.test.tsx)
 *   npm run ui:lint -- src/pages/NewPage.tsx # Specific files or directories
 *   npm run ui:lint -- --all                 # Full src/ audit
 *   npm run ui:lint -- --strict-expiry       # Fail on expired SEM-GOV-001 exemptions
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const REPO_ROOT = path.resolve(__dirname, '..')

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  'test-results',
  'playwright-report',
  'storybook-static',
])

const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx'])
const JSX_EXTENSIONS = new Set(['.tsx', '.jsx'])

const SEMANTIC_COLORS = new Set([
  'brand',
  'success',
  'warning',
  'danger',
  'neutral',
])

const ALLOWED_C_PROP_VALUES = new Set([...SEMANTIC_COLORS, 'dimmed', 'inherit'])

const ALLOWED_COLOR_PROP_VALUES = new Set([
  ...SEMANTIC_COLORS,
  'currentColor',
  'inherit',
])

const PHYSICAL_MANTINE_COLORS = new Set([
  'dark',
  'gray',
  'red',
  'pink',
  'grape',
  'violet',
  'indigo',
  'blue',
  'cyan',
  'green',
  'lime',
  'yellow',
  'orange',
  'teal',
  'white',
  'black',
])

const ALLOWED_MANTINE_CSS_VAR_RE =
  /^var\(\s*(?:--mantine-primary-color-(?:filled|filled-hover|light|light-hover|light-color|contrast)|--mantine-color-(?:body|text|dimmed|default|default-hover|default-border|placeholder|anchor|error)|--mantine-color-(?:brand|success|warning|danger|neutral)-(?:filled|filled-hover|light|light-hover|light-color|outline|outline-hover|contrast))\s*\)$/

const NESTED_SUBTLE_SURFACE_RE =
  /light-dark\(\s*var\(\s*--mantine-color-gray-0\s*\)\s*,\s*var\(\s*--mantine-color-dark-6\s*\)\s*\)/g

const EXEMPT_MARKER_RE = /\brogym-convention-exempt\b\s*:?\s*(.*)$/
const EXEMPT_STRICT_RE =
  /^([A-Z]+(?:-[A-Z]+)*-\d{3})\s+(.+?)\s+until:\s*(\d{4}-\d{2}-\d{2})(?:\s*\*\/|\s*\}\s*|\s*$)/

const HEX_COLOR_RE =
  /(?:[:\s,('"`;=])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?=[\s,'"`;)\]}]|$)/g
const COLOR_FN_RE = /\b(?:rgba?|hsla?)\s*\(/gi
const LEGACY_CUSTOM_VAR_RE = /--(?:app|rogym)-[a-z0-9-]+/gi
const COMPETING_STYLE_IMPORT_RE =
  /from\s+['"](?:class-variance-authority|styled-components|@emotion\/[^'"]+|@\/utils\/cn)['"]/g
const COMPETING_CN_CALL_RE = /\b(?:cn|cva)\s*\(/g
const SHADE_VAR_RE = /--mantine-color-([a-z]+)-[0-9]\b/gi
const PHYSICAL_CSS_VAR_RE = /--mantine-color-([a-z]+)(?:-[a-z0-9-]+)?\b/gi
const JSX_COLOR_PROP_RE =
  /(?<![.\w$-])(color|c)\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*['"]([^'"]+)['"]\s*\})/g
const JSX_BG_PROP_RE =
  /(?<![.\w$-])bg\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*['"]([^'"]+)['"]\s*\})/g
const JSX_BD_OR_BDRS_RE = /(?<![.\w$-])(?:bd|bdrs)\s*=/g
const JSX_INLINE_STYLE_RE = /(?<![.\w$-])style\s*=\s*\{\s*\{/g
const JSX_HARDCODED_PX_RE =
  /(?<![.\w$-])(?:m|my|mx|mt|mb|ms|me|ml|mr|p|py|px|pt|pb|ps|pe|pl|pr|fz|lh|gap|rowGap|columnGap|spacing|radius|w|miw|maw|h|mih|mah|top|bottom|left|right|inset|size)\s*=\s*(?:"[^"]*\b\d+(?:\.\d+)?px\b[^"]*"|'[^']*\b\d+(?:\.\d+)?px\b[^']*'|\{\s*['"][^'"]*\b\d+(?:\.\d+)?px\b[^'"]*['"]\s*\})/g

const RAW_HTML_CONTAINER_TAGS = new Set(['div', 'span'])

const NATIVE_WRAPPER_MANTINE_TAGS = new Map([
  ['NativeSelect', 'Select'],
  ['TimeInput', 'TimePicker'],
])

const NATIVE_DATE_TIME_INPUT_TYPES = new Set([
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
])

const REDUNDANT_DEFAULT_VARIANTS = new Map([
  ['Button', 'filled'],
  ['ActionIcon', 'filled'],
  ['TextInput', 'default'],
  ['Textarea', 'default'],
  ['Select', 'default'],
  ['PasswordInput', 'default'],
  ['NumberInput', 'default'],
])

const SURFACE_NO_LG_RADIUS_TAGS = new Set(['Paper', 'Card'])

const CSS_STRICT_NO_PX_PROPS = new Set([
  'font-size',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'padding-inline',
  'padding-inline-start',
  'padding-inline-end',
  'padding-block',
  'padding-block-start',
  'padding-block-end',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'margin-inline',
  'margin-inline-start',
  'margin-inline-end',
  'margin-block',
  'margin-block-start',
  'margin-block-end',
  'gap',
  'row-gap',
  'column-gap',
  'border-radius',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'border-start-start-radius',
  'border-start-end-radius',
  'border-end-start-radius',
  'border-end-end-radius',
  'line-height',
  'letter-spacing',
])

const CSS_HAIRLINE_BORDER_PROPS = new Set([
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-inline',
  'border-inline-start',
  'border-inline-end',
  'border-block',
  'border-block-start',
  'border-block-end',
  'border-width',
  'outline',
])

const NON_SEMANTIC_CLICK_COMPONENTS = new Set(['Box', 'Paper', 'Card', 'Text'])

function isValidIsoDate(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

function getTodayIso(now = new Date()) {
  return now.toISOString().slice(0, 10)
}

function stripCommentsPreservingLines(source, isCss) {
  let out = ''
  let i = 0
  let inSingle = false
  let inDouble = false
  let inTemplate = false
  let inLineComment = false
  let inBlockComment = false

  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false
        out += '\n'
      } else {
        out += ' '
      }
      i += 1
      continue
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false
        out += '  '
        i += 2
      } else {
        out += ch === '\n' ? '\n' : ' '
        i += 1
      }
      continue
    }

    if (inSingle) {
      out += ch
      if (ch === '\\' && next !== undefined) {
        out += next
        i += 2
        continue
      }
      if (ch === "'") inSingle = false
      i += 1
      continue
    }

    if (inDouble) {
      out += ch
      if (ch === '\\' && next !== undefined) {
        out += next
        i += 2
        continue
      }
      if (ch === '"') inDouble = false
      i += 1
      continue
    }

    if (inTemplate) {
      out += ch
      if (ch === '\\' && next !== undefined) {
        out += next
        i += 2
        continue
      }
      if (ch === '`') inTemplate = false
      i += 1
      continue
    }

    if (!isCss && ch === '/' && next === '/') {
      inLineComment = true
      out += '  '
      i += 2
      continue
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true
      out += '  '
      i += 2
      continue
    }

    if (ch === "'") {
      inSingle = true
      out += ch
      i += 1
      continue
    }

    if (ch === '"') {
      inDouble = true
      out += ch
      i += 1
      continue
    }

    if (!isCss && ch === '`') {
      inTemplate = true
      out += ch
      i += 1
      continue
    }

    out += ch
    i += 1
  }

  return out
}

function parseExemptionFromLine(rawLine) {
  const marker = EXEMPT_MARKER_RE.exec(rawLine)
  if (!marker) return null

  const payload = marker[1].trim()
  const strict = EXEMPT_STRICT_RE.exec(payload)
  if (!strict) {
    return {
      valid: false,
      raw: payload,
      reason:
        'Malformed exemption comment. Required format: rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD',
    }
  }

  const [, ruleId, reason, until] = strict
  if (!reason.trim() || !isValidIsoDate(until)) {
    return {
      valid: false,
      raw: payload,
      reason:
        'Invalid exemption reason or date. Required format: rogym-convention-exempt: <RULE_ID> <reason> until: YYYY-MM-DD',
    }
  }

  return {
    valid: true,
    ruleId,
    reason: reason.trim(),
    until,
  }
}

function findApplicableExemption(rawLines, lineNumber) {
  const candidates = []
  const currentIdx = lineNumber - 1

  if (currentIdx >= 0 && currentIdx < rawLines.length) {
    candidates.push({ line: lineNumber, text: rawLines[currentIdx] })
  }

  let prevIdx = currentIdx - 1
  while (prevIdx >= 0 && rawLines[prevIdx].trim() === '') {
    prevIdx -= 1
  }
  if (prevIdx >= 0) {
    candidates.push({ line: prevIdx + 1, text: rawLines[prevIdx] })
  }

  for (const candidate of candidates) {
    const parsed = parseExemptionFromLine(candidate.text)
    if (parsed) {
      return { ...parsed, commentLine: candidate.line }
    }
  }

  return null
}

function stripRemAndEmCalls(value) {
  return value.replace(/\b(?:rem|em)\([^()]*\)/gi, '')
}

function getLineNumberFromIndex(source, index) {
  let line = 1
  for (let i = 0; i < index; i += 1) {
    if (source[i] === '\n') line += 1
  }
  return line
}

function findNativeControlMantineTags(content, filePath, ext) {
  const scriptKind = ext === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  )
  const results = []

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sf)
      const replacement = NATIVE_WRAPPER_MANTINE_TAGS.get(tagName)
      if (replacement) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
        results.push({
          line: line + 1,
          message: `<${tagName}> renders a native browser control; use Mantine <${replacement}> instead.`,
        })
      } else if (tagName === 'TextInput') {
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr)) continue
          if (attr.name.getText(sf) !== 'type') continue
          const val = extractStaticJsxAttrValue(attr)
          if (typeof val === 'string' && NATIVE_DATE_TIME_INPUT_TYPES.has(val)) {
            const { line } = sf.getLineAndCharacterOfPosition(attr.getStart(sf))
            results.push({
              line: line + 1,
              message: `<TextInput type="${val}"> renders a native browser picker; use @mantine/dates (DateInput, DateTimePicker, or TimePicker) instead.`,
            })
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return results
}

function findRawHtmlJsxTags(content, filePath, ext) {
  const scriptKind = ext === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  )
  const results = []

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sf)
      if (/^[a-z]/.test(tagName)) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
        results.push({ tagName, line: line + 1 })
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return results
}

function extractStaticJsxAttrValue(attr) {
  if (!attr.initializer) return null
  if (ts.isStringLiteral(attr.initializer)) {
    return attr.initializer.text
  }
  if (
    ts.isJsxExpression(attr.initializer) &&
    attr.initializer.expression
  ) {
    const expr = attr.initializer.expression
    if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
      return expr.text
    }
    if (ts.isNumericLiteral(expr)) {
      return Number(expr.text)
    }
  }
  return null
}

function findRedundantMantineDefaultProps(content, filePath, ext) {
  const scriptKind = ext === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  )
  const results = []

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sf)
      const tagLine =
        sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1

      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr)) continue
        const propName = attr.name.getText(sf)
        const propLine =
          sf.getLineAndCharacterOfPosition(attr.getStart(sf)).line + 1

        if (propName === 'radius') {
          const val = extractStaticJsxAttrValue(attr)
          if (tagName === 'Avatar') {
            results.push({
              tagLine,
              propLine,
              message: `Redundant radius prop on <Avatar>; Mantine v9 Avatar is circular (1000px) by default.`,
            })
          } else if (val === 'md') {
            results.push({
              tagLine,
              propLine,
              message: `Redundant radius="md" on <${tagName}>; already inherited from theme.defaultRadius ("md") in src/theme.ts.`,
            })
          } else if (val === 'xl') {
            results.push({
              tagLine,
              propLine,
              message: `Unnecessary radius="xl" override on <${tagName}>; inherit theme.defaultRadius ("md") unless exempted.`,
            })
          } else if (val === 'lg' && SURFACE_NO_LG_RADIUS_TAGS.has(tagName)) {
            results.push({
              tagLine,
              propLine,
              message: `Unnecessary radius="lg" override on <${tagName}>; inherit theme.defaultRadius ("md") for consistent surfaces.`,
            })
          }
        } else if (propName === 'variant') {
          const defaultVariant = REDUNDANT_DEFAULT_VARIANTS.get(tagName)
          const val = extractStaticJsxAttrValue(attr)
          if (defaultVariant && val === defaultVariant) {
            results.push({
              tagLine,
              propLine,
              message: `Redundant variant="${val}" on <${tagName}>; omit props that repeat Mantine v9 defaults.`,
            })
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return results
}

function findJsxOpeningTags(code, componentNames) {
  const results = []
  const tagStartRe = /<([A-Z][A-Za-z0-9_.]*)(?=[\s/>])/g
  let match

  while ((match = tagStartRe.exec(code)) !== null) {
    const tagName = match[1]
    if (!componentNames.has(tagName)) continue

    const startIndex = match.index
    let i = match.index + match[0].length
    let braceDepth = 0
    let inSingle = false
    let inDouble = false
    let inTemplate = false

    while (i < code.length) {
      const ch = code[i]
      const next = code[i + 1]

      if (inSingle) {
        if (ch === '\\' && next !== undefined) {
          i += 2
          continue
        }
        if (ch === "'") inSingle = false
        i += 1
        continue
      }
      if (inDouble) {
        if (ch === '\\' && next !== undefined) {
          i += 2
          continue
        }
        if (ch === '"') inDouble = false
        i += 1
        continue
      }
      if (inTemplate) {
        if (ch === '\\' && next !== undefined) {
          i += 2
          continue
        }
        if (ch === '`') inTemplate = false
        i += 1
        continue
      }

      if (ch === "'") {
        inSingle = true
        i += 1
        continue
      }
      if (ch === '"') {
        inDouble = true
        i += 1
        continue
      }
      if (ch === '`') {
        inTemplate = true
        i += 1
        continue
      }

      if (ch === '{') {
        braceDepth += 1
        i += 1
        continue
      }
      if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1)
        i += 1
        continue
      }

      if (braceDepth === 0 && ch === '>') {
        const snippet = code.slice(startIndex, i + 1)
        results.push({
          tagName,
          snippet,
          startIndex,
          line: getLineNumberFromIndex(code, startIndex),
        })
        break
      }

      i += 1
    }
  }

  return results
}

function isSemanticColorVar(value) {
  return ALLOWED_MANTINE_CSS_VAR_RE.test(value.trim())
}

function isNumericShadeToken(value) {
  return /^[a-z]+\.[0-9]$/i.test(value.trim())
}

export function analyzeSource(content, filePath, options = {}) {
  const normalizedPath = filePath.replace(/\\/g, '/')
  const isCssModule = normalizedPath.endsWith('.module.css')
  const ext = path.extname(normalizedPath)
  const isJsx = JSX_EXTENSIONS.has(ext)
  const isCode = CODE_EXTENSIONS.has(ext)

  if (!isCssModule && !isCode) {
    return { errors: [], warnings: [] }
  }

  const strictExpiry = Boolean(options.strictExpiry)
  const todayIso = getTodayIso(options.now ? new Date(options.now) : new Date())
  const rawLines = content.split(/\r?\n/)
  const stripped = stripCommentsPreservingLines(content, isCssModule)
  const codeLines = stripped.split(/\r?\n/)

  const errors = []
  const warnings = []
  const reportedExemptIssues = new Set()

  rawLines.forEach((rawLine, idx) => {
    const lineNum = idx + 1
    const parsed = parseExemptionFromLine(rawLine)
    if (!parsed) return

    if (!parsed.valid) {
      const key = `malformed:${lineNum}`
      if (!reportedExemptIssues.has(key)) {
        reportedExemptIssues.add(key)
        errors.push({
          file: normalizedPath,
          line: lineNum,
          ruleId: 'SEM-GOV-001',
          message: parsed.reason,
        })
      }
    } else if (parsed.until < todayIso) {
      const key = `expired:${lineNum}`
      if (!reportedExemptIssues.has(key)) {
        reportedExemptIssues.add(key)
        const target = strictExpiry ? errors : warnings
        target.push({
          file: normalizedPath,
          line: lineNum,
          ruleId: 'SEM-GOV-001',
          message: `Exemption for ${parsed.ruleId} expired on ${parsed.until} ("${parsed.reason}"). Remove exemption or renew with justification.`,
        })
      }
    }
  })

  function report(lineNumber, ruleId, message) {
    const exempt = findApplicableExemption(rawLines, lineNumber)
    if (exempt && exempt.valid && exempt.ruleId === ruleId) {
      return
    }
    errors.push({
      file: normalizedPath,
      line: lineNumber,
      ruleId,
      message,
    })
  }

  codeLines.forEach((line, idx) => {
    const lineNum = idx + 1
    let match

    // Group 1: Zero Custom Hex / RGB / HSL (SEM-TOKEN-001)
    HEX_COLOR_RE.lastIndex = 0
    while ((match = HEX_COLOR_RE.exec(line)) !== null) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        `Hardcoded hex color "${match[0].trim()}" is forbidden (Zero-Hex policy).`
      )
    }

    COLOR_FN_RE.lastIndex = 0
    while ((match = COLOR_FN_RE.exec(line)) !== null) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        `Color function "${match[0].trim()}" is forbidden (Zero-Hex policy).`
      )
    }

    if (/\bvirtualColor\s*\(/.test(line)) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        'virtualColor() is forbidden; register semantic roles via DEFAULT_THEME.colors in src/theme.ts.'
      )
    }

    if (/\bcolorsTuple\s*\(/.test(line)) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        'colorsTuple() is forbidden (Zero-Hex policy).'
      )
    }

    if (/:\s*MantineColorsTuple\s*=\s*\[/.test(line)) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        'Custom MantineColorsTuple array definition is forbidden (Zero-Hex policy).'
      )
    }

    LEGACY_CUSTOM_VAR_RE.lastIndex = 0
    while ((match = LEGACY_CUSTOM_VAR_RE.exec(line)) !== null) {
      report(
        lineNum,
        'SEM-TOKEN-001',
        `Legacy custom CSS variable "${match[0]}" is forbidden in Mantine v9 code; use Mantine semantic tokens.`
      )
    }

    // Group 2: Competing styling frameworks (SEM-TOKEN-006)
    if (isCode) {
      COMPETING_STYLE_IMPORT_RE.lastIndex = 0
      while ((match = COMPETING_STYLE_IMPORT_RE.exec(line)) !== null) {
        report(
          lineNum,
          'SEM-TOKEN-006',
          `Competing styling utility "${match[0]}" is forbidden in Mantine v9 code; use Mantine style props, Styles API, and *.module.css.`
        )
      }

      COMPETING_CN_CALL_RE.lastIndex = 0
      while ((match = COMPETING_CN_CALL_RE.exec(line)) !== null) {
        report(
          lineNum,
          'SEM-TOKEN-006',
          `Competing styling call "${match[0].trim()}" is forbidden in Mantine v9 code; use CSS Modules or clsx only for module class composition.`
        )
      }
    }

    // Group 3: Standalone numeric shade CSS vars & physical Mantine CSS color vars (SEM-TOKEN-004)
    const lineForCssVarCheck = isCssModule
      ? line.replace(NESTED_SUBTLE_SURFACE_RE, '')
      : line

    const reportedVarsOnLine = new Set()

    SHADE_VAR_RE.lastIndex = 0
    while ((match = SHADE_VAR_RE.exec(lineForCssVarCheck)) !== null) {
      reportedVarsOnLine.add(match[0])
      report(
        lineNum,
        'SEM-TOKEN-004',
        `Standalone numeric shade CSS variable "${match[0]}" is forbidden. Only "light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))" is allowed in *.module.css for nested subtle surfaces.`
      )
    }

    PHYSICAL_CSS_VAR_RE.lastIndex = 0
    while ((match = PHYSICAL_CSS_VAR_RE.exec(lineForCssVarCheck)) !== null) {
      const fullVar = match[0]
      const colorName = match[1].toLowerCase()
      if (reportedVarsOnLine.has(fullVar)) continue
      if (PHYSICAL_MANTINE_COLORS.has(colorName)) {
        report(
          lineNum,
          'SEM-TOKEN-004',
          `Physical Mantine CSS color variable "${fullVar}" is forbidden; use semantic role variables (--mantine-color-brand|success|warning|danger|neutral-*) or surface/text tokens.`
        )
      }
    }

    // Group 6: Hardcoded px in *.module.css (SEM-TOKEN-008)
    if (isCssModule) {
      const declRe = /([a-z-]+)\s*:\s*([^;{}]+)/gi
      let declMatch
      while ((declMatch = declRe.exec(line)) !== null) {
        const prop = declMatch[1].toLowerCase()
        const rawValue = declMatch[2]
        const valueWithoutRemEm = stripRemAndEmCalls(rawValue)

        if (CSS_STRICT_NO_PX_PROPS.has(prop)) {
          const pxMatch = /\b\d+(?:\.\d+)?px\b/i.exec(valueWithoutRemEm)
          if (pxMatch) {
            report(
              lineNum,
              'SEM-TOKEN-008',
              `Hardcoded "${pxMatch[0]}" on "${prop}" is forbidden; use Mantine tokens or rem()/em().`
            )
          }
        } else if (CSS_HAIRLINE_BORDER_PROPS.has(prop)) {
          const pxRe = /\b(\d+(?:\.\d+)?)px\b/gi
          let pxMatch
          while ((pxMatch = pxRe.exec(valueWithoutRemEm)) !== null) {
            const num = Number(pxMatch[1])
            if (num !== 1 && num !== 0) {
              report(
                lineNum,
                'SEM-TOKEN-008',
                `Hardcoded "${pxMatch[0]}" on "${prop}" is forbidden (only 1px hairline border is allowed); use rem().`
              )
            }
          }
        }
      }
    }

    // JSX-specific checks (Groups 2, 3, 4, 5, 7)
    if (isJsx) {
      const trimmedLine = line.trimStart()
      const isJsVarDecl = /^(?:export\s+)?(?:const|let|var)\s+/.test(
        trimmedLine
      )

      if (!isJsVarDecl) {
        JSX_COLOR_PROP_RE.lastIndex = 0
        while ((match = JSX_COLOR_PROP_RE.exec(line)) !== null) {
          const propName = match[1]
          const value = (match[2] ?? match[3] ?? match[4] ?? '').trim()
          if (!value) continue

          if (isNumericShadeToken(value)) {
            report(
              lineNum,
              'SEM-TOKEN-001',
              `Numeric shade "${value}" on "${propName}" prop is forbidden; use a semantic role without shade suffix.`
            )
            continue
          }

          const allowSet =
            propName === 'c' ? ALLOWED_C_PROP_VALUES : ALLOWED_COLOR_PROP_VALUES

          if (!allowSet.has(value) && !isSemanticColorVar(value)) {
            report(
              lineNum,
              'SEM-TOKEN-002',
              `Invalid ${propName}="${value}". Only semantic color roles (brand, success, warning, danger, neutral)${propName === 'c' ? ' and dimmed' : ''} are allowed.`
            )
          }
        }

        JSX_BG_PROP_RE.lastIndex = 0
        while ((match = JSX_BG_PROP_RE.exec(line)) !== null) {
          const value = (match[1] ?? match[2] ?? match[3] ?? '').trim()
          if (!value) continue

          if (isNumericShadeToken(value)) {
            report(
              lineNum,
              'SEM-TOKEN-001',
              `Numeric shade "${value}" on "bg" prop is forbidden; use a semantic surface token or CSS Module.`
            )
            continue
          }

          if (PHYSICAL_MANTINE_COLORS.has(value.toLowerCase())) {
            report(
              lineNum,
              'SEM-TOKEN-002',
              `Physical color bg="${value}" is forbidden; use a semantic role or Mantine surface variable.`
            )
          }
        }
      }

      // Group 4: Ban bd=, bdrs=, style={{...}} (SEM-TOKEN-003)
      JSX_BD_OR_BDRS_RE.lastIndex = 0
      while ((match = JSX_BD_OR_BDRS_RE.exec(line)) !== null) {
        report(
          lineNum,
          'SEM-TOKEN-003',
          `Inline shorthand prop "${match[0].trim()}" is forbidden; use Paper withBorder, radius, or a CSS Module.`
        )
      }

      JSX_INLINE_STYLE_RE.lastIndex = 0
      while ((match = JSX_INLINE_STYLE_RE.exec(line)) !== null) {
        report(
          lineNum,
          'SEM-TOKEN-003',
          'Inline style={{...}} prop is forbidden; use Mantine style props or a CSS Module.'
        )
      }

      // Group 5: Ban hardcoded string px on JSX style props (SEM-TOKEN-008)
      JSX_HARDCODED_PX_RE.lastIndex = 0
      while ((match = JSX_HARDCODED_PX_RE.exec(line)) !== null) {
        report(
          lineNum,
          'SEM-TOKEN-008',
          `Hardcoded pixel string in JSX prop (${match[0].trim()}) is forbidden; use theme scale tokens or numeric props.`
        )
      }
    }
  })

  // Group 7: Ban all Raw HTML / Intrinsic JSX Elements via TypeScript AST (SEM-HTML-001 & SEM-HTML-002)
  if (isJsx) {
    for (const { tagName, line: lineNum } of findRawHtmlJsxTags(
      content,
      normalizedPath,
      ext
    )) {
      if (RAW_HTML_CONTAINER_TAGS.has(tagName)) {
        report(
          lineNum,
          'SEM-HTML-002',
          `Raw HTML container <${tagName}> is forbidden; use Mantine Box, Stack, Group, Paper, or Text.`
        )
      } else {
        report(
          lineNum,
          'SEM-HTML-001',
          `Raw HTML element <${tagName}> is forbidden; use the Mantine v9 equivalent component.`
        )
      }
    }

    for (const { line: lineNum, message } of findNativeControlMantineTags(
      content,
      normalizedPath,
      ext
    )) {
      report(lineNum, 'SEM-HTML-004', message)
    }
  }

  // Group 8: Ban non-semantic onClick on Box, Paper, Card, Text (SEM-HTML-003)
  if (isJsx) {
    const openingTags = findJsxOpeningTags(
      stripped,
      NON_SEMANTIC_CLICK_COMPONENTS
    )
    for (const tag of openingTags) {
      if (/\bonClick\s*=/.test(tag.snippet)) {
        const onClickOffset = tag.snippet.search(/\bonClick\s*=/)
        const onClickLine = getLineNumberFromIndex(
          stripped,
          tag.startIndex + onClickOffset
        )
        const exemptOnTag = findApplicableExemption(rawLines, tag.line)
        const exemptOnProp = findApplicableExemption(rawLines, onClickLine)
        const hasValidExempt =
          (exemptOnTag &&
            exemptOnTag.valid &&
            exemptOnTag.ruleId === 'SEM-HTML-003') ||
          (exemptOnProp &&
            exemptOnProp.valid &&
            exemptOnProp.ruleId === 'SEM-HTML-003')

        if (!hasValidExempt) {
          errors.push({
            file: normalizedPath,
            line: onClickLine,
            ruleId: 'SEM-HTML-003',
            message: `Non-semantic onClick on <${tag.tagName}> is forbidden; use Button, ActionIcon, UnstyledButton, or Anchor.`,
          })
        }
      }
    }
  }

  // Group 9: Ban redundant or unnecessary Mantine default prop overrides via AST (SEM-DEFAULT-001)
  if (isJsx) {
    for (const { tagLine, propLine, message } of findRedundantMantineDefaultProps(
      content,
      normalizedPath,
      ext
    )) {
      const exemptOnTag = findApplicableExemption(rawLines, tagLine)
      const exemptOnProp = findApplicableExemption(rawLines, propLine)
      const hasValidExempt =
        (exemptOnTag &&
          exemptOnTag.valid &&
          exemptOnTag.ruleId === 'SEM-DEFAULT-001') ||
        (exemptOnProp &&
          exemptOnProp.valid &&
          exemptOnProp.ruleId === 'SEM-DEFAULT-001')

      if (!hasValidExempt) {
        errors.push({
          file: normalizedPath,
          line: propLine,
          ruleId: 'SEM-DEFAULT-001',
          message,
        })
      }
    }
  }

  return { errors, warnings }
}

function collectFilesRecursive(dirPath, predicate, out = []) {
  if (!fs.existsSync(dirPath)) return out
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue
    const fullPath = path.join(dirPath, entry.name)
    if (entry.isDirectory()) {
      collectFilesRecursive(fullPath, predicate, out)
    } else if (entry.isFile() && predicate(fullPath)) {
      out.push(fullPath)
    }
  }
  return out
}

function isLintableFile(filePath) {
  return (
    filePath.endsWith('.module.css') ||
    CODE_EXTENSIONS.has(path.extname(filePath))
  )
}

export const DEFAULT_SCAN_TARGETS = ['src']

export const FULL_SCAN_DIRS = ['src']

export function resolveTargetFiles(cliArgs = []) {
  const pathArgs = cliArgs.filter((arg) => !arg.startsWith('--'))
  const scanAll = cliArgs.includes('--all')
  const files = new Set()

  if (pathArgs.length > 0 && !scanAll) {
    for (const rawTarget of pathArgs) {
      const resolved = path.isAbsolute(rawTarget)
        ? rawTarget
        : path.resolve(REPO_ROOT, rawTarget)
      if (!fs.existsSync(resolved)) {
        throw new Error(`Target path not found: ${rawTarget}`)
      }
      const stat = fs.statSync(resolved)
      if (stat.isDirectory()) {
        collectFilesRecursive(resolved, isLintableFile).forEach((f) =>
          files.add(f)
        )
      } else if (stat.isFile() && isLintableFile(resolved)) {
        files.add(resolved)
      }
    }
    return Array.from(files).sort((a, b) => a.localeCompare(b))
  }

  if (scanAll) {
    for (const dir of FULL_SCAN_DIRS) {
      collectFilesRecursive(path.join(REPO_ROOT, dir), isLintableFile).forEach(
        (f) => files.add(f)
      )
    }
    return Array.from(files).sort((a, b) => a.localeCompare(b))
  }

  // Default Boy Scout scope: Mantine-managed files + all *.module.css under src/
  for (const relTarget of DEFAULT_SCAN_TARGETS) {
    const resolved = path.resolve(REPO_ROOT, relTarget)
    if (!fs.existsSync(resolved)) continue
    const stat = fs.statSync(resolved)
    if (stat.isDirectory()) {
      collectFilesRecursive(resolved, isLintableFile).forEach((f) =>
        files.add(f)
      )
    } else if (stat.isFile() && isLintableFile(resolved)) {
      files.add(resolved)
    }
  }

  collectFilesRecursive(
    path.join(REPO_ROOT, 'src'),
    (f) => f.endsWith('.module.css')
  ).forEach((f) => files.add(f))

  return Array.from(files).sort((a, b) => a.localeCompare(b))
}

function runCli(argv = process.argv.slice(2)) {
  const strictExpiry = argv.includes('--strict-expiry')
  let targetFiles

  try {
    targetFiles = resolveTargetFiles(argv)
  } catch (err) {
    console.error(`[ui:lint] Error: ${err.message}`)
    process.exit(1)
  }

  let totalErrors = 0
  let totalWarnings = 0

  for (const absPath of targetFiles) {
    const relPath = path.relative(REPO_ROOT, absPath).replace(/\\/g, '/')
    const content = fs.readFileSync(absPath, 'utf-8')
    const { errors, warnings } = analyzeSource(content, relPath, {
      strictExpiry,
    })

    for (const w of warnings) {
      console.warn(`[WARN] ${w.file}:${w.line} [${w.ruleId}] ${w.message}`)
      totalWarnings += 1
    }
    for (const e of errors) {
      console.error(`[FAIL] ${e.file}:${e.line} [${e.ruleId}] ${e.message}`)
      totalErrors += 1
    }
  }

  if (totalErrors > 0) {
    console.error(
      `\n[FAIL] [ui:lint] Checked ${targetFiles.length} file(s): ${totalErrors} error(s), ${totalWarnings} warning(s).`
    )
    process.exit(1)
  }

  console.log(
    `[PASS] [ui:lint] Checked ${targetFiles.length} file(s): 0 errors, ${totalWarnings} warning(s).`
  )
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isMain) {
  runCli()
}
