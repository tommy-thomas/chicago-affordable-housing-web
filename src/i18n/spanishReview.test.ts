/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HELPLINE } from '../data/propertyTypes'
import { en } from './en'
import { es, REVIEWED } from './es'

const review = readFileSync(resolve(import.meta.dirname, '../../docs/spanish-review.md'), 'utf8')

// The wording that says who can live where, and the Information page.
function strings(m: typeof en) {
  const { types, fallback, glossary, about, audienceNote, howToApply, notice } = m.eligibility
  const info = m.info
  return [
    ...Object.values(types).flatMap((i) => [i.summary, i.whoFor]),
    fallback.summary,
    fallback.whoFor,
    glossary.summary,
    glossary.closing,
    about.heading(m.types.Senior),
    about.label(m.types.Senior),
    audienceNote,
    howToApply.heading,
    ...howToApply.steps,
    howToApply.note,
    notice,
    info.disclaimer,
    info.homeBody,
    info.dataBefore,
    info.dataAfter(HELPLINE.phone),
    info.feedbackBefore,
    info.feedbackAfter,
  ]
}

describe('docs/spanish-review.md', () => {
  it('has every English and Spanish eligibility sentence, so a reviewer can read them in one place', () => {
    for (const messages of [en, es]) {
      for (const text of strings(messages)) expect(review, `missing from docs/spanish-review.md: ${text.slice(0, 80)}`).toContain(text)
    }
  })

  it('has a place to record the reviewer, and says so until someone has reviewed', () => {
    expect(review).toContain('| Reviewer | Date | What they changed |')
    // Once someone reviews, REVIEWED becomes true and the first row of the record gets their name.
    if (!REVIEWED) expect(review).toContain('_not reviewed yet_')
    else expect(review).not.toContain('_not reviewed yet_')
  })
})

// A translation must not change a number: ages, percentages, square feet, phone numbers.
const NUMBERS = /\(\d{3}\) \d{3}-\d{4}|\d+(?:\.\d+)?%?/g
const numbersIn = (text: string) => (text.match(NUMBERS) ?? []).sort()

describe('numbers in the Spanish eligibility wording', () => {
  it('are the same as in English, sentence by sentence', () => {
    const english = strings(en)
    const spanish = strings(es)
    expect(spanish.length).toBe(english.length)
    english.forEach((text, i) => expect(numbersIn(spanish[i]), `numbers differ in: ${spanish[i].slice(0, 80)}`).toEqual(numbersIn(text)))
  })

  it('include the figures people rely on', () => {
    const all = (m: typeof en) => strings(m).join(' ')
    for (const messages of [en, es]) {
      for (const figure of ['60%', '40%', '100%', '50%', '62', '55', '250', '202', '(877) 428-8844']) expect(all(messages)).toContain(figure)
    }
  })
})
