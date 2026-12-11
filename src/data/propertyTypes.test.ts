/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import fixture from '../test/fixture.json'
import { CATEGORIES, normalizeRows, type RawRow } from './api'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { BADGE_TONE, badgeTone, HELPLINE, TYPES_WITH_INFO, typeInfo } from './propertyTypes'

describe('property type explainers', () => {
  it('describes every category the app can produce', () => {
    for (const category of CATEGORIES) {
      const info = en.eligibility.types[category as keyof typeof en.eligibility.types]
      expect(info, `missing explainer for "${category}"`).toBeDefined()
      expect(info.summary.length).toBeGreaterThan(20)
      expect(info.whoFor.length).toBeGreaterThan(20)
    }
  })

  it('has no explainer for a category that does not exist', () => {
    for (const key of TYPES_WITH_INFO) expect(CATEGORIES, `stale explainer "${key}"`).toContain(key)
  })

  it('covers every property type in the sample data', () => {
    for (const p of normalizeRows(fixture as RawRow[])) {
      expect(typeInfo(en, p.propertyType)).not.toBe(en.eligibility.fallback)
    }
  })

  it('falls back for an unknown type', () => {
    expect(typeInfo(en, 'Something New')).toBe(en.eligibility.fallback)
    expect(typeInfo(es, 'Something New')).toBe(es.eligibility.fallback)
    // Names like "toString" must not reach into the object's own methods.
    expect(typeInfo(en, 'toString')).toBe(en.eligibility.fallback)
  })

  it('never states dollar amounts, since income limits change every year', () => {
    for (const messages of [en, es]) {
      const { types, fallback, howToApply } = messages.eligibility
      const all = [...Object.values(types).flatMap((i) => [i.summary, i.whoFor]), fallback.summary, fallback.whoFor, ...howToApply.steps].join(' ')
      expect(all).not.toMatch(/\$\s?\d/)
    }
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
