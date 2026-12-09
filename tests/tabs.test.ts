import { describe, expect, it } from 'vitest'
import { moveTab, tabGroups, tabOrder } from '../src/core/tabs'

const ps = [
  { id: 'a', group: 'Juegos' },
  { id: 'b' },
  { id: 'c', group: 'Juegos' },
  { id: 'd', group: 'Apps ' }
]

describe('pestañas de proyecto (EV218)', () => {
  it('las de un grupo van juntas, los grupos en el orden de su primer proyecto', () => {
    expect(tabOrder(ps).map((p) => p.id)).toEqual(['a', 'c', 'b', 'd'])
    expect(tabGroups(ps)).toEqual(['Juegos', 'Apps'])
  })
  it('el orden guardado manda sobre el de alta', () => {
    expect(tabOrder([{ id: 'x', order: 2 }, { id: 'y', order: 0 }, { id: 'z', order: 1 }]).map((p) => p.id)).toEqual(['y', 'z', 'x'])
  })
  it('mover solo dentro de su grupo', () => {
    const m = moveTab(ps, 'c', -1)!
    expect(tabOrder(ps.map((p) => ({ ...p, order: m.get(p.id) }))).map((p) => p.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(moveTab(ps, 'c', 1)).toBeUndefined()
    expect(moveTab(ps, 'a', -1)).toBeUndefined()
  })
})
