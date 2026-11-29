/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(import.meta.dirname, '..', 'index.css'), 'utf8')
const rule = (selector: string) => css.match(new RegExp(`${selector.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`))?.[1] ?? ''

describe('filter spacing and label size', () => {
  it('defines a small spacing scale and one label size', () => {
    expect(css).toMatch(/--space-1: 0\.5rem; --space-2: 0\.75rem; --space-3: 1rem; --label-size: 1\.125rem/)
  })
  it('uses the one label size for both filter labels', () => {
    expect(rule('.combo-label')).toContain('font-size: var(--label-size)')
    expect(rule('.type-chips legend')).toContain('font-size: var(--label-size)')
  })
  it('uses the scale, not one-off values, around the type chips and glossary', () => {
    for (const sel of ['.filters', '.type-chips', '.type-chips legend', '.combo-label', '.glossary']) {
      expect(rule(sel)).toMatch(/var\(--space-\d\)/)
    }
  })
})
