import {randomKey} from '@sanity/util/content'
import {type FormPatch, insert, set, unset} from 'sanity'

/** An array item: a member with a `_key` */
export interface GridItem {
  _key: string
  _type?: string
  [field: string]: unknown
}

export function isGridItem(value: unknown): value is GridItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as {_key?: unknown})._key === 'string'
  )
}

/**
 * Patches that move the item with `key` so it follows `afterKey` (or comes first, without one).
 * Like the Studio's own array move (`unset` + `insert` by key), so concurrent edits elsewhere in the
 * array are kept. No patches when it doesn't move.
 */
export function getMovePatches(
  items: GridItem[],
  key: string,
  afterKey: string | undefined,
): FormPatch[] {
  const index = items.findIndex((item) => item._key === key)
  const item = items[index]
  if (!item || afterKey === key) return []

  const previous = items[index - 1]
  if (afterKey ? previous?._key === afterKey : index === 0) return []

  const first = items.find((other) => other._key !== key)
  const target = afterKey
    ? insert([item], 'after', [{_key: afterKey}])
    : first
      ? insert([item], 'before', [{_key: first._key}])
      : insert([item], 'after', [-1])

  return [unset([{_key: key}]), target]
}

/** A copy of an item with a new key (nested keys are kept: they only need to be unique locally) */
export function duplicateItem(item: GridItem, taken: Iterable<string>): GridItem {
  return {...item, _key: uniqueKey(taken)}
}

export function uniqueKey(taken: Iterable<string>): string {
  const keys = new Set(taken)
  let key = randomKey(12)
  while (keys.has(key)) key = randomKey(12)
  return key
}

/** Patches that insert `item` after `afterKey`, before `beforeKey`, or at the end */
export function getInsertPatches(
  item: GridItem,
  target: {afterKey?: string; beforeKey?: string},
): FormPatch[] {
  if (target.afterKey) return [insert([item], 'after', [{_key: target.afterKey}])]
  if (target.beforeKey) return [insert([item], 'before', [{_key: target.beforeKey}])]
  return [insert([item], 'after', [-1])]
}

/** Sets a field of the item with `key` */
export function getFieldPatch(key: string, field: string, value: unknown): FormPatch {
  return value === undefined ? unset([{_key: key}, field]) : set(value, [{_key: key}, field])
}
