import {describe, expect, it} from 'vitest'

import {
  breakpointAt,
  clampSpan,
  formatSpan,
  gridCss,
  gridItemStyle,
  imageSizes,
  interleave,
  parseSpan,
  placeItems,
  resolveSpans,
} from '.'

const s = (value: string) => parseSpan(value)

describe('parseSpan', () => {
  it('reads span strings', () => {
    expect(parseSpan('2x1')).toEqual({columns: 2, rows: 1})
    expect(parseSpan('4×2')).toEqual({columns: 4, rows: 2})
    expect(parseSpan(' 2 X 2 ')).toEqual({columns: 2, rows: 2})
  })

  it('reads span objects', () => {
    expect(parseSpan({columns: 3, rows: 1})).toEqual({columns: 3, rows: 1})
  })

  it('falls back for anything else', () => {
    expect(parseSpan('large')).toEqual({columns: 1, rows: 1})
    expect(parseSpan(undefined)).toEqual({columns: 1, rows: 1})
    expect(parseSpan('0x1')).toEqual({columns: 1, rows: 1})
    expect(parseSpan(null, {columns: 2, rows: 1})).toEqual({columns: 2, rows: 1})
  })

  it('round-trips with formatSpan', () => {
    expect(formatSpan(parseSpan('2x2'))).toBe('2x2')
  })
})

describe('clampSpan', () => {
  it('never spans more columns than the grid has', () => {
    expect(clampSpan(s('4x2'), 2)).toEqual({columns: 2, rows: 2})
    expect(clampSpan(s('1x1'), 4)).toEqual({columns: 1, rows: 1})
  })
})

describe('breakpointAt', () => {
  const breakpoints = [
    {minWidth: 1000, columns: 3},
    {minWidth: 0, columns: 2},
    {minWidth: 1350, columns: 4},
  ]

  it('picks the last breakpoint that starts at or below the width', () => {
    expect(breakpointAt(breakpoints, 320).columns).toBe(2)
    expect(breakpointAt(breakpoints, 1000).columns).toBe(3)
    expect(breakpointAt(breakpoints, 1600).columns).toBe(4)
  })
})

describe('placeItems', () => {
  it('flows cards row by row', () => {
    const layout = placeItems([s('1x1'), s('2x1'), s('1x1'), s('1x1')], 4)
    expect(layout.items.map(({column, row}) => [column, row])).toEqual([
      [0, 0],
      [1, 0],
      [3, 0],
      [0, 1],
    ])
    expect(layout.rows).toBe(2)
    expect(layout.holes).toEqual([])
    expect(layout.trailing).toEqual([
      {column: 1, row: 1},
      {column: 2, row: 1},
      {column: 3, row: 1},
    ])
  })

  it('reports the hole a wide card leaves at the end of a row', () => {
    // 1x1 1x1 1x1 [hole] / 2x1 …
    const layout = placeItems([s('1x1'), s('1x1'), s('1x1'), s('2x1')], 4)
    expect(layout.items[3]).toEqual({column: 0, row: 1, columns: 2, rows: 1})
    expect(layout.holes).toEqual([{column: 3, row: 0}])
  })

  it('fills holes with later cards in dense mode', () => {
    const spans = [s('1x1'), s('1x1'), s('1x1'), s('2x1'), s('1x1')]
    expect(placeItems(spans, 4).items[4]).toEqual({column: 2, row: 1, columns: 1, rows: 1})
    const dense = placeItems(spans, 4, {dense: true})
    expect(dense.items[4]).toEqual({column: 3, row: 0, columns: 1, rows: 1})
    expect(dense.holes).toEqual([])
  })

  it('places cards beside a card that spans two rows', () => {
    const layout = placeItems([s('2x2'), s('1x1'), s('1x1'), s('1x1'), s('1x1')], 4)
    expect(layout.items.map(({column, row}) => [column, row])).toEqual([
      [0, 0],
      [2, 0],
      [3, 0],
      [2, 1],
      [3, 1],
    ])
    expect(layout.rows).toBe(2)
    expect(layout.holes).toEqual([])
  })

  it('clamps spans to the grid', () => {
    const layout = placeItems([s('4x2'), s('1x1')], 2)
    expect(layout.items[0]).toEqual({column: 0, row: 0, columns: 2, rows: 2})
    expect(layout.items[1]).toEqual({column: 0, row: 2, columns: 1, rows: 1})
  })
})

describe('interleave', () => {
  const products = ['p0', 'p1', 'p2', 'p3', 'p4']

  it('puts each card at its position in the merged list', () => {
    const cards = [
      {id: 'a', position: 1},
      {id: 'b', position: 4},
    ]
    expect(interleave(products, cards).map((x) => (typeof x === 'string' ? x : x.id))).toEqual([
      'p0',
      'a',
      'p1',
      'p2',
      'b',
      'p3',
      'p4',
    ])
  })

  it('keeps adjacent cards next to each other', () => {
    const cards = [
      {id: 'a', position: 0},
      {id: 'b', position: 1},
    ]
    expect(interleave(products, cards).slice(0, 3)).toEqual([cards[0], cards[1], 'p0'])
  })

  it('appends cards past the end, or drops them', () => {
    const cards = [{id: 'a', position: 20}]
    expect(interleave(['p0'], cards)).toEqual(['p0', cards[0]])
    expect(interleave(['p0'], cards, {overflow: 'drop'})).toEqual(['p0'])
  })

  it('places cards without a position after the one before them', () => {
    const cards = [{id: 'a', position: 2}, {id: 'b'}]
    expect(interleave(products, cards).slice(0, 5)).toEqual(['p0', 'p1', cards[0], cards[1], 'p2'])
  })
})

describe('css helpers', () => {
  const breakpoints = [
    {minWidth: 0, columns: 2, gap: 10, aspectRatio: 0.75},
    {minWidth: 800, columns: 4, gap: 16, aspectRatio: 0.75},
  ]

  it('gives each card its span per breakpoint', () => {
    expect(gridItemStyle('4x2', breakpoints)).toEqual({
      '--editorial-grid-columns-0': 2,
      '--editorial-grid-rows-0': 2,
      '--editorial-grid-columns-1': 4,
      '--editorial-grid-rows-1': 2,
    })
    expect(resolveSpans('4x2', breakpoints).map(({columns, rows}) => [columns, rows])).toEqual([
      [2, 2],
      [4, 2],
    ])
  })

  it('writes a rule per breakpoint', () => {
    const css = gridCss(breakpoints)
    expect(css).toContain('[data-editorial-grid]{display:grid;container-type:inline-size;}')
    expect(css).toContain('grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')
    expect(css).toContain(
      '@media (min-width:800px){[data-editorial-grid]{grid-template-columns:repeat(4',
    )
    expect(css).toContain(
      'height:calc(var(--editorial-grid-rows-1,1) * ((100cqw - 48px) / 4 / 0.75) + (var(--editorial-grid-rows-1,1) - 1) * 16px)',
    )
  })

  it('writes image sizes, largest breakpoint first', () => {
    expect(imageSizes('2x1', breakpoints)).toBe(
      '(min-width: 800px) calc((100vw - 48px) * 0.5 + 16px), 100vw',
    )
    expect(imageSizes('1x1', [{minWidth: 0, columns: 2}])).toBe('calc(100vw * 0.5)')
  })
})
