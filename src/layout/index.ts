/**
 * Framework-agnostic grid helpers, shared by the Studio input and your site
 * (`sanity-plugin-editorial-grid/layout`). No React, no Sanity: safe to import anywhere.
 *
 * @packageDocumentation
 */

/**
 * A breakpoint of the grid: from `minWidth` (px, the site's viewport) up, it has `columns` columns.
 *
 * @public
 */
export interface GridBreakpoint {
  /** Short id, e.g. `mobile` or `desktop` */
  name?: string
  /** Shown in the Studio's breakpoint switch, e.g. `Mobile` */
  title?: string
  /** Viewport width (px) this breakpoint starts at. The first breakpoint should start at `0`. */
  minWidth: number
  /** Number of columns */
  columns: number
  /**
   * Width ÷ height of a 1×1 card, e.g. `2 / 3` for portrait cards. Rows are as tall as a 1×1 card is,
   * so a 2×2 card is exactly two cards and a gap tall. Leave it out for rows sized by their content.
   */
  aspectRatio?: number
  /** Gap between cards (px) */
  gap?: number
}

/**
 * How many columns and rows a card spans.
 *
 * @public
 */
export interface GridSpan {
  columns: number
  rows: number
}

/**
 * Where a card sits once placed: its first column and row (0-based) and its span.
 *
 * @public
 */
export interface GridPlacement extends GridSpan {
  column: number
  row: number
}

/**
 * The result of {@link placeItems}.
 *
 * @public
 */
export interface GridLayout {
  /** One placement per item, in the order given */
  items: GridPlacement[]
  /** Number of rows the grid has */
  rows: number
  /**
   * Empty cells that later cards can't fill (CSS grid's auto-placement has moved past them): the
   * gaps a visitor sees. Empty cells after the last card are not holes.
   */
  holes: Array<{column: number; row: number}>
  /** Empty cells after the last card, where the next card would go */
  trailing: Array<{column: number; row: number}>
}

/**
 * Two columns on small screens, four from 800px: the layout Baggy, Vacation and Topicals share.
 *
 * @public
 */
export const DEFAULT_BREAKPOINTS: GridBreakpoint[] = [
  {name: 'mobile', title: 'Mobile', minWidth: 0, columns: 2},
  {name: 'desktop', title: 'Desktop', minWidth: 800, columns: 4},
]

/** @public */
export const DEFAULT_SPAN: GridSpan = {columns: 1, rows: 1}

const SPAN_PATTERN = /^\s*(\d+)\s*[x×*]\s*(\d+)\s*$/i

/**
 * Reads a stored span: `"2x1"` (columns × rows; `×` works too) or `{columns, rows}`. Anything else
 * gives `fallback` (1×1 unless set).
 *
 * @public
 */
export function parseSpan(value: unknown, fallback: GridSpan = DEFAULT_SPAN): GridSpan {
  if (typeof value === 'string') {
    const match = SPAN_PATTERN.exec(value)
    if (match) return normalize({columns: Number(match[1]), rows: Number(match[2])}, fallback)
  } else if (value && typeof value === 'object') {
    const {columns, rows} = value as Partial<GridSpan>
    if (typeof columns === 'number' && typeof rows === 'number') {
      return normalize({columns, rows}, fallback)
    }
  }
  return fallback
}

/**
 * Whether a stored value is a valid span string such as `"2x1"`
 *
 * @public
 */
export function isSpanString(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = SPAN_PATTERN.exec(value)
  return Boolean(match && Number(match[1]) >= 1 && Number(match[2]) >= 1)
}

function normalize(span: GridSpan, fallback: GridSpan): GridSpan {
  const columns = Math.floor(span.columns)
  const rows = Math.floor(span.rows)
  return columns >= 1 && rows >= 1 ? {columns, rows} : fallback
}

/**
 * The stored form of a span: `"2x1"`.
 *
 * @public
 */
export function formatSpan(span: GridSpan): string {
  return `${span.columns}x${span.rows}`
}

/**
 * A span as it lays out in a grid of `columns` columns: never wider than the grid. A 4×2 card in a
 * 2-column grid spans 2×2.
 *
 * @public
 */
export function clampSpan(span: GridSpan, columns: number): GridSpan {
  return {columns: Math.max(1, Math.min(span.columns, columns)), rows: span.rows}
}

/**
 * Breakpoints from smallest to largest, without repeats of the same `minWidth`.
 *
 * @public
 */
export function sortBreakpoints(breakpoints: readonly GridBreakpoint[]): GridBreakpoint[] {
  const sorted = [...breakpoints]
    .filter((breakpoint) => breakpoint.columns >= 1)
    .sort((a, b) => a.minWidth - b.minWidth)
  return sorted.filter((breakpoint, index) => sorted[index + 1]?.minWidth !== breakpoint.minWidth)
}

/**
 * The breakpoint that applies at a viewport `width`: the last one that starts at or below it.
 *
 * @public
 */
export function breakpointAt(
  breakpoints: readonly GridBreakpoint[],
  width: number,
): GridBreakpoint {
  const sorted = sortBreakpoints(breakpoints.length ? breakpoints : DEFAULT_BREAKPOINTS)
  let match = sorted[0]
  for (const breakpoint of sorted) {
    if (breakpoint.minWidth <= width) match = breakpoint
  }
  return match
}

/**
 * Options for {@link placeItems}.
 *
 * @public
 */
export interface PlaceItemsOptions {
  /** Like `grid-auto-flow: row dense`: later, smaller cards fill holes left by bigger ones */
  dense?: boolean
}

/**
 * Places cards the way CSS grid's auto-placement does (`grid-auto-flow: row`, or `row dense`) in
 * a grid of `columns` columns. Spans are clamped to the grid's width first. Use it to find holes,
 * or to position cards explicitly where CSS can't do it for you.
 *
 * @public
 */
export function placeItems(
  spans: readonly GridSpan[],
  columns: number,
  options: PlaceItemsOptions = {},
): GridLayout {
  const width = Math.max(1, Math.floor(columns))
  const taken: boolean[][] = []
  const isFree = (row: number, column: number) => !taken[row]?.[column]
  const fits = (row: number, column: number, span: GridSpan) => {
    if (column + span.columns > width) return false
    for (let r = row; r < row + span.rows; r++) {
      for (let c = column; c < column + span.columns; c++) {
        if (!isFree(r, c)) return false
      }
    }
    return true
  }
  const take = (row: number, column: number, span: GridSpan) => {
    for (let r = row; r < row + span.rows; r++) {
      taken[r] ??= []
      for (let c = column; c < column + span.columns; c++) taken[r][c] = true
    }
  }

  // The auto-placement cursor: sparse placement never goes back before it
  let cursorRow = 0
  let cursorColumn = 0
  const items: GridPlacement[] = []

  for (const rawSpan of spans) {
    const span = clampSpan(rawSpan, width)
    let row = options.dense ? 0 : cursorRow
    let column = options.dense ? 0 : cursorColumn

    while (!fits(row, column, span)) {
      column++
      if (column + span.columns > width) {
        column = 0
        row++
      }
    }

    take(row, column, span)
    items.push({...span, column, row})
    cursorRow = row
    cursorColumn = column + span.columns
  }

  const rows = taken.length
  const holes: GridLayout['holes'] = []
  const trailing: GridLayout['trailing'] = []
  // Cells before the cursor (in reading order) can't take another card: in dense mode, before the
  // start of the last card placed
  const last = items[items.length - 1]
  const endRow = options.dense ? (last?.row ?? 0) : cursorRow
  const endColumn = options.dense ? (last?.column ?? 0) : cursorColumn

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < width; column++) {
      if (!isFree(row, column)) continue
      const beforeCursor = row < endRow || (row === endRow && column < endColumn)
      ;(beforeCursor ? holes : trailing).push({column, row})
    }
  }

  return {items, rows, holes, trailing}
}

/**
 * Options for {@link interleave}.
 *
 * @public
 */
export interface InterleaveOptions<Card> {
  /** A card's position: its 0-based index in the merged list. Default: `card.position`. */
  getPosition?: (card: Card) => number | null | undefined
  /**
   * What happens to cards whose position is past the end of the merged list (there aren't enough
   * items before them). `append` (default) adds them at the end, in order; `drop` leaves them out.
   */
  overflow?: 'append' | 'drop'
}

function defaultPosition(card: unknown): number | undefined {
  const position =
    card && typeof card === 'object' ? (card as {position?: unknown}).position : undefined
  return typeof position === 'number' && Number.isFinite(position) ? position : undefined
}

/**
 * Merges cards placed at fixed positions into a list of items (e.g. products from Shopify): a card
 * with position `n` is the `n`th entry (0-based) of the result, whatever the items are. Cards
 * without a position keep their order relative to the positioned ones and go after the one before
 * them.
 *
 * @example
 * ```ts
 * interleave(products, collection.cards) // [p0, AD (position 1), p1, p2, AD (position 4), p3, …]
 * ```
 *
 * @public
 */
export function interleave<Item, Card>(
  items: readonly Item[],
  cards: readonly Card[],
  options: InterleaveOptions<Card> = {},
): Array<Item | Card> {
  const getPosition: (card: Card) => number | null | undefined =
    options.getPosition ?? defaultPosition
  const queue: Array<{card: Card; position: number}> = []
  let previous = -1
  for (const card of cards) {
    const position = getPosition(card)
    previous =
      typeof position === 'number' && position >= 0
        ? Math.max(Math.floor(position), previous + 1)
        : previous + 1
    queue.push({card, position: previous})
  }
  queue.sort((a, b) => a.position - b.position)

  const result: Array<Item | Card> = []
  let itemIndex = 0
  let cardIndex = 0
  while (itemIndex < items.length || cardIndex < queue.length) {
    const next = queue[cardIndex]
    if (next && (next.position <= result.length || itemIndex >= items.length)) {
      if (next.position > result.length && options.overflow === 'drop') break
      result.push(next.card)
      cardIndex++
    } else {
      result.push(items[itemIndex++])
    }
  }
  return result
}

/**
 * Options for {@link gridCss}.
 *
 * @public
 */
export interface GridCssOptions {
  /** The grid's selector. Default `[data-editorial-grid]`. */
  selector?: string
  /**
   * Respond to a container (`@container`) instead of the viewport (`@media`). The grid's parent
   * must then be a size container (`container-type: inline-size`).
   */
  container?: boolean
  /** `grid-auto-flow: row dense` */
  dense?: boolean
}

/**
 * CSS for a grid and its cards, with a rule per breakpoint: columns, gap, each card's span and,
 * for breakpoints with an `aspectRatio`, each card's height (a whole number of rows, each as tall
 * as a 1×1 card). Cards read their span from the custom properties {@link gridItemStyle} sets, so
 * the same stylesheet serves every card.
 *
 * @example
 * ```tsx
 * <style>{gridCss(breakpoints)}</style>
 * <ul data-editorial-grid>
 *   {cards.map((card) => <li key={card._key} style={gridItemStyle(card.span, breakpoints)}>…</li>)}
 * </ul>
 * ```
 *
 * @public
 */
export function gridCss(
  breakpoints: readonly GridBreakpoint[] = DEFAULT_BREAKPOINTS,
  options: GridCssOptions = {},
): string {
  const selector = options.selector ?? '[data-editorial-grid]'
  const sorted = sortBreakpoints(breakpoints)
  const sized = sorted.some((breakpoint) => breakpoint.aspectRatio)
  const rules: string[] = [
    // The cards measure the grid's width (`cqw`) to size their rows
    `${selector}{display:grid;${options.dense ? 'grid-auto-flow:row dense;' : ''}${
      sized ? 'container-type:inline-size;' : ''
    }}`,
  ]

  sorted.forEach((breakpoint, index) => {
    const columns = `var(--editorial-grid-columns-${index},1)`
    const rows = `var(--editorial-grid-rows-${index},1)`
    const gap = breakpoint.gap ?? 0
    const grid = [
      `grid-template-columns:repeat(${breakpoint.columns},minmax(0,1fr))`,
      breakpoint.gap === undefined ? '' : `gap:${gap}px`,
    ]
    const item = [`grid-column:span ${columns}`, `grid-row:span ${rows}`]
    if (breakpoint.aspectRatio) {
      // One row is as tall as a 1×1 card: a column's width ÷ the aspect ratio
      const row = `((100cqw - ${(breakpoint.columns - 1) * gap}px) / ${breakpoint.columns} / ${round(
        breakpoint.aspectRatio,
      )})`
      item.push(`height:calc(${rows} * ${row} + (${rows} - 1) * ${gap}px)`)
    } else if (sized) {
      item.push('height:auto')
    }
    const body = `${selector}{${grid.filter(Boolean).join(';')}}${selector}>*{${item.join(';')}}`

    rules.push(
      index === 0 && breakpoint.minWidth <= 0
        ? body
        : `@${options.container ? 'container' : 'media'} (min-width:${breakpoint.minWidth}px){${body}}`,
    )
  })

  return rules.join('\n')
}

/**
 * The custom properties a card needs for {@link gridCss}: its span at each breakpoint, clamped to
 * that breakpoint's columns. Spread it into a `style` prop (React, Svelte's `style:` or a string
 * with {@link styleString}).
 *
 * @public
 */
export function gridItemStyle(
  span: unknown,
  breakpoints: readonly GridBreakpoint[] = DEFAULT_BREAKPOINTS,
): Record<string, number> {
  const parsed = parseSpan(span)
  const style: Record<string, number> = {}
  sortBreakpoints(breakpoints).forEach((breakpoint, index) => {
    const clamped = clampSpan(parsed, breakpoint.columns)
    style[`--editorial-grid-columns-${index}`] = clamped.columns
    style[`--editorial-grid-rows-${index}`] = clamped.rows
  })
  return style
}

/**
 * A style object as a `style` attribute string: `--a:1;--b:2`.
 *
 * @public
 */
export function styleString(style: Record<string, string | number>): string {
  return Object.entries(style)
    .map(([property, value]) => `${property}:${value}`)
    .join(';')
}

/**
 * The span of a card at each breakpoint, clamped to its columns: for sites that map spans to their
 * own classes (e.g. Tailwind's `col-span-2 lg:col-span-4`).
 *
 * @public
 */
export function resolveSpans(
  span: unknown,
  breakpoints: readonly GridBreakpoint[] = DEFAULT_BREAKPOINTS,
): Array<GridSpan & {breakpoint: GridBreakpoint}> {
  const parsed = parseSpan(span)
  return sortBreakpoints(breakpoints).map((breakpoint) =>
    Object.assign(clampSpan(parsed, breakpoint.columns), {breakpoint}),
  )
}

/**
 * Options for {@link imageSizes}.
 *
 * @public
 */
export interface ImageSizesOptions {
  /** Space around the grid at every width (px): the page's side padding, both sides together */
  inset?: number
  /** The grid's largest width (px), if it stops growing */
  maxWidth?: number
}

/**
 * An `<img sizes>` value for a card: how wide it is at each breakpoint, from its span, the columns
 * and gaps. Largest breakpoint first, so the browser picks the right entry.
 *
 * @public
 */
export function imageSizes(
  span: unknown,
  breakpoints: readonly GridBreakpoint[] = DEFAULT_BREAKPOINTS,
  options: ImageSizesOptions = {},
): string {
  const parsed = parseSpan(span)
  const inset = options.inset ?? 0
  const sorted = sortBreakpoints(breakpoints)

  const entries = sorted.map((breakpoint) => {
    const {columns} = clampSpan(parsed, breakpoint.columns)
    const gap = breakpoint.gap ?? 0
    const grid = inset ? `(100vw - ${inset}px)` : '100vw'
    const fraction = columns / breakpoint.columns
    // Width of `columns` columns and the gaps between them
    const gaps = gap * (breakpoint.columns - 1)
    const inner = gap ? `(${grid} - ${gaps}px)` : grid
    const width =
      columns === breakpoint.columns
        ? grid === '100vw'
          ? '100vw'
          : `calc${grid}`
        : `calc(${inner} * ${round(fraction)}${gap ? ` + ${gap * (columns - 1)}px` : ''})`
    const capped =
      options.maxWidth !== undefined
        ? `min(${width}, ${Math.round((options.maxWidth - gaps) * fraction + gap * (columns - 1))}px)`
        : width
    return {minWidth: breakpoint.minWidth, size: capped}
  })

  return entries
    .reverse()
    .map(({minWidth, size}) => (minWidth > 0 ? `(min-width: ${minWidth}px) ${size}` : size))
    .join(', ')
}

function round(value: number): number {
  return Math.round(value * 10000) / 10000
}
