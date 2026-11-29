/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { CATEGORIES, normalizeRows, type RawRow } from './api'
import { BADGE_TONE, badgeTone, FALLBACK_INFO, HELPLINE, HOW_TO_APPLY_STEPS, TYPE_INFO, typeInfo } from './propertyTypes'

describe('property type explainers', () => {
  it('describes every category the app can produce', () => {
    for (const category of CATEGORIES) {
      const info = TYPE_INFO[category]
      expect(info, `missing explainer for "${category}"`).toBeDefined()
      expect(info.summary.length).toBeGreaterThan(20)
      expect(info.whoFor.length).toBeGreaterThan(20)
    }
  })

  it('has no explainer for a category that does not exist', () => {
    for (const key of Object.keys(TYPE_INFO)) expect(CATEGORIES, `stale explainer "${key}"`).toContain(key)
  })

  it('covers every property type in the sample data', () => {
    for (const p of normalizeRows(fixture as RawRow[])) {
      expect(typeInfo(p.propertyType)).not.toBe(FALLBACK_INFO)
    }
  })

  it('falls back for an unknown type', () => {
    expect(typeInfo('Something New')).toBe(FALLBACK_INFO)
  })

  it('never states dollar amounts, since income limits change every year', () => {
    const all = [...Object.values(TYPE_INFO).flatMap((i) => [i.summary, i.whoFor]), ...HOW_TO_APPLY_STEPS].join(' ')
    expect(all).not.toMatch(/\$\s?\d/)
  })

  it('gives every category a badge color, and every badge color a matching style', () => {
    for (const category of CATEGORIES) expect(BADGE_TONE[category], `no badge tone for "${category}"`).toBeDefined()
    // Vitest turns CSS imports into empty strings, so read the real stylesheet from disk.
    const css = readFileSync(resolve(import.meta.dirname, '../index.css'), 'utf8')
    expect(css.length).toBeGreaterThan(1000)
    for (const tone of new Set(Object.values(BADGE_TONE))) {
      // Defined once for light mode and once for dark mode.
      expect(css.match(new RegExp(`\\.badge-${tone} \\{`, 'g'))?.length, `.badge-${tone} needs light and dark styles`).toBe(2)
    }
  })

  it('falls back to the quiet tone for an unknown category', () => {
    expect(badgeTone('Something New')).toBe('general')
  })

  it('points to the statewide helpline', () => {
    expect(HELPLINE.site).toBe('https://www.ilhousingsearch.org/')
    expect(HELPLINE.tel).toMatch(/^\+1\d{10}$/)
  })
})
