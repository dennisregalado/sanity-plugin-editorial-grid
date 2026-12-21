import {
  DEFAULT_BREAKPOINTS,
  type GridBreakpoint,
  type GridSpan,
  isSpanString,
  parseSpan,
  sortBreakpoints,
} from './layout'
import type {EditorialGridOptions, EditorialGridSlots} from './options'

/** The grid's options with every default filled in */
export interface GridConfig {
  breakpoints: GridBreakpoint[]
  /** The sizes editors can pick */
  sizes: GridSpan[]
  /** Largest columns and rows of the size picker */
  maxColumns: number
  maxRows: number
  defaultSpan: GridSpan
  spanField: string
  dense: boolean
  slots: Required<Pick<EditorialGridSlots, 'count' | 'title'>> &
    Pick<EditorialGridSlots, 'query' | 'params' | 'load'> & {enabled: boolean}
  positionField: string
  /** Titles show all the time, not only on hover */
  showTitles: boolean
  /** Titles show the item type's icon */
  showIcons: boolean
}

const DEFAULT_SLOT_COUNT = 12

export function resolveConfig(options: boolean | EditorialGridOptions | undefined): GridConfig {
  const custom = typeof options === 'object' && options ? options : {}
  const breakpoints = sortBreakpoints(
    custom.breakpoints?.length ? custom.breakpoints : DEFAULT_BREAKPOINTS,
  )
  const widest = Math.max(...breakpoints.map((breakpoint) => breakpoint.columns))

  const listed = (custom.sizes ?? []).filter(isSpanString).map((size) => parseSpan(size))
  const sizes = listed.length ? dedupe(listed) : allSizes(widest, 2)
  const slotOptions = typeof custom.slots === 'object' && custom.slots ? custom.slots : {}

  return {
    breakpoints,
    sizes,
    maxColumns: Math.max(widest, ...sizes.map((size) => size.columns)),
    maxRows: Math.max(2, ...sizes.map((size) => size.rows)),
    defaultSpan: parseSpan(custom.defaultSize),
    spanField: custom.spanField || 'span',
    dense: custom.dense === true,
    slots: {
      enabled: Boolean(custom.slots),
      count: Math.max(0, Math.floor(slotOptions.count ?? DEFAULT_SLOT_COUNT)),
      title: slotOptions.title ?? '',
      query: slotOptions.query,
      params: slotOptions.params,
      load: slotOptions.load,
    },
    positionField: custom.positionField || 'position',
    showTitles: custom.showTitles === true,
    showIcons: custom.showIcons === true,
  }
}

function allSizes(columns: number, rows: number): GridSpan[] {
  const sizes: GridSpan[] = []
  for (let row = 1; row <= rows; row++) {
    for (let column = 1; column <= columns; column++) sizes.push({columns: column, rows: row})
  }
  return sizes
}

function dedupe(sizes: GridSpan[]): GridSpan[] {
  const seen = new Set<string>()
  return sizes.filter((size) => {
    const key = `${size.columns}x${size.rows}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function isAllowedSize(config: GridConfig, span: GridSpan): boolean {
  return config.sizes.some((size) => size.columns === span.columns && size.rows === span.rows)
}
