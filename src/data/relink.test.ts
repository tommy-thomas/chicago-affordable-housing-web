import { describe, expect, it } from 'vitest'
import { knownFrom, planRelinks } from './relink'
import type { Property } from '../types'

const mk = (id: string, name: string, address: string, lat: number | null = 41.9, lng: number | null = -87.6): Property =>
  ({ id, name, address, lat, lng }) as Property

const oldA = mk('oldA', 'Alpha Court', '1 N. State St.')

describe('planRelinks', () => {
  it('follows a renamed place by its address', () => {
    const current = [mk('newA', 'Alpha Court Apartments', '1 North State Street'), mk('b', 'Beta', '2 Elm')]
    expect([...planRelinks(['oldA'], [knownFrom(oldA)], current)]).toEqual([['oldA', 'newA']])
  })

  it('follows a place whose address changed by its name', () => {
    const current = [mk('newA', 'Alpha Court', '99 W. Other Rd.', 50, -80), mk('b', 'Beta', '2 Elm')]
    expect([...planRelinks(['oldA'], [knownFrom(oldA)], current)]).toEqual([['oldA', 'newA']])
  })

  it('follows a place that changed both, by its location', () => {
    const current = [mk('newA', 'Totally New Name', '500 Different Ave.', 41.90005, -87.60005), mk('b', 'Beta', '2 Elm', 41.7, -87.7)]
    expect([...planRelinks(['oldA'], [knownFrom(oldA)], current)]).toEqual([['oldA', 'newA']])
  })

  it('does not guess when more than one place could be it', () => {
    const current = [mk('x', 'One', '1 North State Street'), mk('y', 'Two', '1 North State Street')]
    expect(planRelinks(['oldA'], [knownFrom(oldA)], current).size).toBe(0)
  })

  it('does not give one property to two missing places', () => {
    const oldB = mk('oldB', 'Alpha Court', '1 N. State St.')
    const current = [mk('newA', 'Alpha Court Apartments', '1 North State Street')]
    expect(planRelinks(['oldA', 'oldB'], [knownFrom(oldA), knownFrom(oldB)], current).size).toBe(0)
  })

  it('does not take a property that already has its own saved data', () => {
    const current = [mk('newA', 'Alpha Court Apartments', '1 North State Street')]
    expect(planRelinks(['oldA', 'newA'], [knownFrom(oldA)], current).size).toBe(0)
  })

  it('leaves places that are still in the list, and places it knows nothing about', () => {
    const current = [oldA, mk('b', 'Beta', '2 Elm')]
    expect(planRelinks(['oldA'], [knownFrom(oldA)], current).size).toBe(0)
    expect(planRelinks(['mystery'], [], current).size).toBe(0)
  })

  it('does not match a place far away just because it is the only one left', () => {
    const current = [mk('far', 'Gamma', '9 Far St', 42.5, -88)]
    expect(planRelinks(['oldA'], [knownFrom(oldA)], current).size).toBe(0)
  })
})
