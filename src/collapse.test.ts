import {describe, expect, it} from 'vitest'

import {collapsedRows} from './collapse'
import {placeItems} from './layout'

const ones = (count: number) => Array.from({length: count}, () => ({columns: 1, rows: 1}))

describe('collapsedRows', () => {
  it("doesn't collapse a grid with no more items than the limit", () => {
    const layout = placeItems(ones(8), 4)
    expect(collapsedRows(layout.items, layout.rows, 8)).toBeUndefined()
    expect(collapsedRows(layout.items, layout.rows, undefined)).toBeUndefined()
  })

  it('shows the rows that hold the first items', () => {
    const layout = placeItems(ones(20), 4)
    expect(collapsedRows(layout.items, layout.rows, 8)).toBe(2)
    // A partly filled row shows whole
    expect(collapsedRows(layout.items, layout.rows, 6)).toBe(2)
  })

  it('never cuts through a tall card', () => {
    // Row 0: a 2×2 and two 1×1; row 1: two 1×1 beside the 2×2's lower half
    const layout = placeItems(
      [{columns: 2, rows: 2}, ...ones(3), {columns: 1, rows: 3}, ...ones(10)],
      4,
    )
    // The first 3 items end in row 1, but the 4th (row 1) is beside a 1×3 card from row 1
    const cut = collapsedRows(layout.items, layout.rows, 3)
    for (const item of layout.items) {
      expect(item.row >= cut! || item.row + item.rows <= cut!).toBe(true)
    }
  })

  it("doesn't collapse when the cut would be the grid's end", () => {
    // A 1×3 beside the first row reaches the last row: moving the cut past it leaves nothing hidden
    const layout = placeItems([...ones(3), {columns: 1, rows: 3}, ...ones(2)], 4)
    expect(collapsedRows(layout.items, layout.rows, 3)).toBeUndefined()
  })
})
