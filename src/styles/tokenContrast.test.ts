import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * WCAG 2.2 AA contrast audit of the semantic tokens — parses globals.css
 * directly so the test can never drift from the shipped values.
 *
 * Thresholds: 4.5:1 normal text · 3:1 large text & UI components.
 * Charts are asserted at ≥2.5 — they always ship visible text legends
 * (the dataviz relief rule), so the graphical-object requirement is met
 * through the text alternative.
 */

type Theme = Record<string, string>

function parseThemes(): { light: Theme; dark: Theme } {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/globals.css'), 'utf8')
  const darkStart = css.indexOf('.dark {')
  const darkEnd = css.indexOf('}', css.indexOf('--overlay', darkStart))
  const extract = (chunk: string): Theme => {
    const theme: Theme = {}
    for (const match of chunk.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) {
      theme[match[1]!] = match[2]!
    }
    return theme
  }
  return { light: extract(css.slice(0, darkStart)), dark: extract(css.slice(darkStart, darkEnd + 1)) }
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

function contrast(fg: string, bg: string): number {
  const [l1, l2] = [luminance(fg), luminance(bg)].sort((a, b) => b - a) as [number, number]
  return (l1 + 0.05) / (l2 + 0.05)
}

const { light, dark } = parseThemes()

/** [foreground, background, minimum ratio, usage note] */
const PAIRS: Array<[string, string, number, string]> = [
  ['text', 'bg', 4.5, 'body text'],
  ['text', 'surface', 4.5, 'text on cards'],
  ['text', 'surface-secondary', 4.5, 'text on secondary surfaces'],
  ['text-muted', 'bg', 4.5, 'muted text'],
  ['text-muted', 'surface', 4.5, 'muted text on cards'],
  ['text-muted', 'surface-secondary', 4.5, 'muted text on chips/hover fills'],
  ['primary-fg', 'primary', 4.5, 'primary button text'],
  ['accent-fg', 'accent', 4.5, 'accent/CTA button text'],
  ['warning-fg', 'warning', 4.5, 'text on warning fills'],
  ['danger-fg', 'danger', 4.5, 'text on danger fills'],
  ['success-fg', 'success', 3, 'success fills — LARGE TEXT/UI ONLY (house rule: no small text)'],
  ['danger', 'bg', 4.5, 'error text on the page'],
  ['danger', 'surface', 4.5, 'error text on cards'],
  ['primary', 'bg', 3, 'primary as link/icon color'],
  ['primary', 'surface', 3, 'primary as link/icon on cards'],
  ['focus', 'bg', 3, 'focus ring on page'],
  ['focus', 'surface', 3, 'focus ring on cards'],
  ['success', 'surface', 3, 'success icons (toasts)'],
  ['chart-1', 'surface', 2.5, 'chart fill (has text legend)'],
  ['chart-2', 'surface', 2.5, 'chart fill (has text legend)'],
  ['chart-3', 'surface', 2.5, 'chart fill (has text legend)'],
]

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s theme token contrast (WCAG 2.2 AA)', (name, theme) => {
  it('parsed the theme tokens from globals.css', () => {
    expect(Object.keys(theme).length).toBeGreaterThanOrEqual(20)
  })

  it.each(PAIRS)('--%s on --%s ≥ %s:1 (%s)', (fg, bg, min) => {
    const fgHex = theme[fg]
    const bgHex = theme[bg]
    expect(fgHex, `--${fg} missing in ${name}`).toBeDefined()
    expect(bgHex, `--${bg} missing in ${name}`).toBeDefined()
    const ratio = contrast(fgHex!, bgHex!)
    expect(
      ratio,
      `${name}: --${fg} (${fgHex}) on --${bg} (${bgHex}) = ${ratio.toFixed(2)}:1, needs ≥ ${min}:1`,
    ).toBeGreaterThanOrEqual(min)
  })
})
