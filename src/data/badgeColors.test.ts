/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BADGE_TONE } from './propertyTypes'

// Vitest turns CSS imports into empty strings, so read the real stylesheet from disk.
const css = readFileSync(resolve(import.meta.dirname, '../index.css'), 'utf8')
const TONES = [...new Set(Object.values(BADGE_TONE))]

type Pair = { background: string; color: string }

/** The first definition of each tone is the light-mode one, the second is inside the dark-mode media query. */
function palette(mode: 'light' | 'dark'): Record<string, Pair> {
  const out: Record<string, Pair> = {}
  for (const tone of TONES) {
    const matches = [...css.matchAll(new RegExp(`\\.badge-${tone} \\{ background: (#[0-9a-f]{6}); color: (#[0-9a-f]{6}); \\}`, 'g'))]
    expect(matches, `.badge-${tone} needs a light and a dark definition`).toHaveLength(2)
    const m = matches[mode === 'light' ? 0 : 1]
    out[tone] = { background: m[1], color: m[2] }
  }
  return out
}

const channel = (c: number) => {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(channel)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** CIE76 colour difference: about 2 is just noticeable, 20 or more reads as clearly a different colour. */
function lab(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map(channel)
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}
const difference = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]))

describe.each(['light', 'dark'] as const)('badge colors in %s mode', (mode) => {
  const colors = palette(mode)

  it('keeps the label readable with a comfortable margin over the 4.5:1 minimum', () => {
    for (const [tone, { background, color }] of Object.entries(colors)) {
      expect(contrast(color, background), `${tone} text contrast`).toBeGreaterThanOrEqual(6)
    }
  })

  it('makes every special-population badge clearly a color, not a gray', () => {
    for (const tone of TONES.filter((t) => t !== 'general')) {
      expect(difference(colors[tone].background, colors.general.background), `${tone} vs the gray general badge`).toBeGreaterThanOrEqual(20)
    }
  })

  it('keeps the badge colors distinguishable from one another', () => {
    for (let i = 0; i < TONES.length; i++) {
      for (let j = i + 1; j < TONES.length; j++) {
        const [a, b] = [TONES[i], TONES[j]]
        expect(difference(colors[a].background, colors[b].background), `${a} vs ${b}`).toBeGreaterThanOrEqual(12)
      }
    }
  })
})

describe('badge color checks themselves', () => {
  it('measure what they claim to', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(difference('#ffffff', '#ffffff')).toBe(0)
    expect(difference('#ff0000', '#00ff00')).toBeGreaterThan(80)
    // The old pale tints would have been caught.
    expect(difference('#e1f5ee', '#edeff0')).toBeLessThan(20)
  })
})
