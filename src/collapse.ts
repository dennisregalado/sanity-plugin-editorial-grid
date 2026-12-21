import {useWorkspace} from 'sanity'

import type {GridPlacement} from './layout'

/** Sanity's default for arrays in the grid layout, for Studios without `form.arrays.collapseItems` */
const DEFAULT_LIMIT = 8

function isUsableLimit(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

/**
 * How many items a long grid shows before it collapses, from the same settings as the Studio's own
 * arrays: the field's `options.collapseItemsAfter` (`false` never collapses), else the Studio's
 * `form.arrays.collapseItems` (its grid limit). `undefined`: never collapse.
 */
export function useCollapseLimit(collapseItemsAfter: unknown): number | undefined {
  const workspace = useWorkspace() as {
    form?: {arrays?: {collapseItems?: {enabled?: boolean; gridLimit?: unknown}}}
  }
  if (collapseItemsAfter === false) return undefined
  if (isUsableLimit(collapseItemsAfter)) return collapseItemsAfter
  const settings = workspace.form?.arrays?.collapseItems
  if (settings?.enabled === false) return undefined
  return isUsableLimit(settings?.gridLimit) ? settings.gridLimit : DEFAULT_LIMIT
}

/**
 * Where a collapsed grid ends: the number of rows that hold at least the first `limit` items,
 * moved down until no card crosses the edge, so the grid is never cut through a card. `undefined`
 * when there's nothing to hide.
 */
export function collapsedRows(
  items: readonly GridPlacement[],
  rows: number,
  limit: number | undefined,
): number | undefined {
  if (limit === undefined || items.length <= limit) return undefined
  let cut = Math.max(...items.slice(0, limit).map((item) => item.row + item.rows))
  for (;;) {
    const crossing = items.filter((item) => item.row < cut && item.row + item.rows > cut)
    if (crossing.length === 0) break
    cut = Math.max(...crossing.map((item) => item.row + item.rows))
  }
  return cut < rows ? cut : undefined
}
