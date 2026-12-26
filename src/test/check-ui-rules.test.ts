import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

interface LintDiagnostic {
  file: string
  line: number
  ruleId: string
  message: string
}

type AnalyzeSourceFn = (
  content: string,
  filePath: string,
  options?: { strictExpiry?: boolean; now?: string }
) => { errors: LintDiagnostic[]; warnings: LintDiagnostic[] }

let analyzeSource: AnalyzeSourceFn

beforeAll(async () => {
  const scriptUrl = pathToFileURL(
    path.resolve(__dirname, '../../scripts/check-ui-rules.mjs')
  ).href
  const mod = (await import(/* @vite-ignore */ scriptUrl)) as {
    analyzeSource: AnalyzeSourceFn
  }
  analyzeSource = mod.analyzeSource
})

describe('check-ui-rules AST raw HTML enforcement', () => {
  it('flags raw HTML tags outside the legacy 22-tag list', () => {
    const source = `
      export function Sample() {
        return (
          <section>
            <label htmlFor="x">Name</label>
            <output>ok</output>
            <video src="a.mp4" />
            <tr><td>cell</td></tr>
          </section>
        )
      }
    `
    const { errors } = analyzeSource(source, 'src/pages/Sample.tsx')
    const htmlErrors = errors.filter((e) => e.ruleId === 'SEM-HTML-001')
    expect(htmlErrors.map((e) => e.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('<section>'),
        expect.stringContaining('<label>'),
        expect.stringContaining('<output>'),
        expect.stringContaining('<video>'),
        expect.stringContaining('<tr>'),
        expect.stringContaining('<td>'),
      ])
    )
  })

  it('flags multiline raw HTML container and element tags at their opening line', () => {
    const source = [
      'export function Multiline() {',
      '  return (',
      '    <div',
      '      data-testid="box"',
      '    >',
      '      <button',
      '        type="button"',
      '      >Click</button>',
      '    </div>',
      '  )',
      '}',
    ].join('\n')

    const { errors } = analyzeSource(source, 'src/pages/Multiline.tsx')
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'SEM-HTML-002', line: 3 }),
        expect.objectContaining({ ruleId: 'SEM-HTML-001', line: 6 }),
      ])
    )
  })

  it('does not flag TypeScript generics, JSX fragments, or Mantine polymorphic components', () => {
    const source = `
      import { useState } from 'react'
      import { AppShell, Box, Text } from '@mantine/core'

      export function ValidMantine() {
        const [items] = useState<Array<string>>([])
        const map: Record<string, number> = { count: items.length }
        return (
          <>
            <AppShell.Header component="div">
              <Box component="section">
                <Text component="output">{map.count}</Text>
              </Box>
            </AppShell.Header>
          </>
        )
      }
    `
    const { errors } = analyzeSource(source, 'src/pages/ValidMantine.tsx')
    expect(errors).toEqual([])
  })

  it('respects valid exemption comments on preceding or same line', () => {
    const exemptMarker = ['rogym', 'convention', 'exempt'].join('-')
    const source = [
      'export function ExemptSample() {',
      '  return (',
      `    // ${exemptMarker}: SEM-HTML-001 Canvas mount until: 2028-12-31`,
      '    <canvas />',
      '  )',
      '}',
    ].join('\n')

    const { errors } = analyzeSource(source, 'src/pages/ExemptSample.tsx', {
      now: '2026-12-26',
    })
    expect(errors).toEqual([])
  })
})

describe('check-ui-rules AST Mantine default props enforcement (SEM-DEFAULT-001)', () => {
  it('flags redundant radius="md", radius="xl", Paper/Card radius="lg", Avatar radius, and default variants', () => {
    const source = `
      import { ActionIcon, Avatar, Button, Card, Paper, TextInput } from '@mantine/core'

      export function BadDefaults() {
        return (
          <Paper withBorder radius="md">
            <Card radius="lg">
              <Avatar radius={96} name="SQB" />
              <TextInput radius="xl" variant="default" placeholder="Search" />
              <Button variant="filled" color="brand">Save</Button>
              <ActionIcon variant="filled" aria-label="Send">x</ActionIcon>
            </Card>
          </Paper>
        )
      }
    `
    const { errors } = analyzeSource(source, 'src/pages/BadDefaults.tsx')
    const defaultErrors = errors.filter((e) => e.ruleId === 'SEM-DEFAULT-001')
    expect(defaultErrors).toHaveLength(7)
  })

  it('allows deliberate shape exceptions and non-default variants', () => {
    const source = `
      import { Avatar, Button, Image, Paper, Skeleton, TextInput } from '@mantine/core'

      export function ValidDefaults() {
        return (
          <Paper radius={0}>
            <Paper withBorder radius="sm">
              <Avatar name="SQB" />
              <Skeleton h={20} radius="sm" />
              <Skeleton h={40} radius="lg" />
              <Image src="/a.png" alt="a" radius="sm" />
              <TextInput placeholder="Search" />
              <Button variant="default" color="brand">Cancel</Button>
            </Paper>
          </Paper>
        )
      }
    `
    const { errors } = analyzeSource(source, 'src/pages/ValidDefaults.tsx')
    expect(errors).toEqual([])
  })

  it('respects valid SEM-DEFAULT-001 exemption comments', () => {
    const exemptMarker = ['rogym', 'convention', 'exempt'].join('-')
    const source = [
      "import { Button } from '@mantine/core'",
      'export function ExemptRadius() {',
      '  return (',
      `    // ${exemptMarker}: SEM-DEFAULT-001 Pill CTA per spec until: 2028-12-31`,
      '    <Button radius="xl">Go</Button>',
      '  )',
      '}',
    ].join('\n')

    const { errors } = analyzeSource(source, 'src/pages/ExemptRadius.tsx', {
      now: '2026-12-26',
    })
    expect(errors).toEqual([])
  })
})
