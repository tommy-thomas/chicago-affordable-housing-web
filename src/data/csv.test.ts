import { describe, expect, it } from 'vitest'
import { csvCell, csvFilename, propertiesToCsv } from './csv'
import type { Property } from '../types'

const p = {
  id: 'a', name: 'Alpha Court', address: '1 Main St', zip: '60601', phone: '773-281-0701', managementCompany: 'Acme, Inc.',
  units: 12, propertyType: 'Senior', propertyTypeRaw: 'Senior', communityArea: 'Loop', communityAreaNumber: '32', lat: 41.9, lng: -87.6,
} as Property

describe('csvCell', () => {
  it('leaves plain text alone and quotes commas, quotes and line breaks', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a, b')).toBe('"a, b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('two\nlines')).toBe('"two\nlines"')
  })
  it('defuses text a spreadsheet would run as a formula', () => {
    for (const bad of ['=SUM(A1)', '+1', '-2', '@cmd', '\tTab']) expect(csvCell(bad).replace(/^"/, '')).toMatch(/^'/)
  })
  it('does not touch real numbers, such as a negative longitude, and leaves missing values empty', () => {
    expect(csvCell(-87.6)).toBe('-87.6')
    expect(csvCell(null)).toBe('')
  })
})

describe('propertiesToCsv', () => {
  it('has a header row and one row per property, in the order given', () => {
    const csv = propertiesToCsv([p, { ...p, id: 'b', name: 'Beta, Flats' }])
    const lines = csv.trimEnd().split('\r\n')
    expect(lines[0]).toBe('Name,Address,ZIP,Community area,Property type,Units,Phone,Management company,Latitude,Longitude')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toBe('Alpha Court,1 Main St,60601,Loop,Senior,12,773-281-0701,"Acme, Inc.",41.9,-87.6')
    expect(lines[2].startsWith('"Beta, Flats"')).toBe(true)
  })
  it('has nothing private in it: no ids, favorites, notes or distances', () => {
    expect(propertiesToCsv([p])).not.toMatch(/\ba\b,|favorite|note|distance|miles/i)
  })
})

describe('csvFilename', () => {
  it('names the file with the date', () => {
    expect(csvFilename(new Date(2026, 10, 9))).toBe('chicago-affordable-housing-2026-11-09.csv')
  })
})
