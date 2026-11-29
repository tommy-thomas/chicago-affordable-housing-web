import { describe, expect, it } from 'vitest'
import { describePhone, parsePhone } from './phone'

describe('parsePhone', () => {
  it.each([
    ['773-292-6360', '+17732926360', '(773) 292-6360'],
    ['(773) 292-6360', '+17732926360', '(773) 292-6360'],
    ['773.292.6360', '+17732926360', '(773) 292-6360'],
    ['7732926360', '+17732926360', '(773) 292-6360'],
    ['1-773-292-6360', '+17732926360', '(773) 292-6360'],
    ['  312-820-1000  ', '+13128201000', '(312) 820-1000'],
  ])('reads %s', (raw, tel, display) => {
    expect(parsePhone(raw)).toEqual({ tel, display, extension: undefined })
  })

  it.each([
    ['224-470-6824, ext. 2', '+12244706824', '2'],
    ['773-281-0701, ext. 1014', '+17732810701', '1014'],
    ['773-281-0701 x1014', '+17732810701', '1014'],
    ['773-281-0701 Ext 7', '+17732810701', '7'],
    ['773-281-0701 extension 12', '+17732810701', '12'],
  ])('keeps the extension of %s separate from the number to dial', (raw, tel, extension) => {
    const parsed = parsePhone(raw)
    expect(parsed?.tel).toBe(tel)
    expect(parsed?.extension).toBe(extension)
    // The dialed number is exactly +1 and ten digits: the extension never gets appended to it.
    expect(parsed?.tel).toMatch(/^\+1\d{10}$/)
  })

  it.each(['', '   ', 'n/a', 'call the office', '312-820-100', '12345', '773-292-6360-1234567', '2-773-292-6360'])(
    'gives up on %j instead of building a bad link',
    (raw) => expect(parsePhone(raw)).toBeNull(),
  )

  it('produces a tel number that is only a plus and digits', () => {
    expect(parsePhone('(773) 292-6360, ext. 9')?.tel).toMatch(/^\+1\d{10}$/)
  })
})

describe('describePhone', () => {
  it('reads out the extension when there is one', () => {
    expect(describePhone(parsePhone('224-470-6824, ext. 2') as NonNullable<ReturnType<typeof parsePhone>>)).toBe('(224) 470-6824, extension 2')
    expect(describePhone(parsePhone('773-292-6360') as NonNullable<ReturnType<typeof parsePhone>>)).toBe('(773) 292-6360')
  })
})
