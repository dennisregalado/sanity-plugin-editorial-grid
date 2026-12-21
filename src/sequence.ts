import {type FormPatch, unset} from 'sanity'

import type {GridConfig} from './config'
import {interleave} from './layout'
import {type GridItem, getFieldPatch, getInsertPatches, getMovePatches} from './patches'

/** What fills a cell of the grid: one of the array's cards, or a placeholder slot */
export type Entry =
  | {kind: 'card'; id: string; item: GridItem}
  | {kind: 'slot'; id: string; index: number}

interface SequenceOptions {
  slots: boolean
  slotCount: number
  positionField: string
}

export function sequenceOptions(config: GridConfig, slotCount: number): SequenceOptions {
  return {slots: config.slots.enabled, slotCount, positionField: config.positionField}
}

export const slotId = (index: number): string => `slot:${index}`

/**
 * The grid's entries in order. Without slots, the array's order. With slots, the cards sit at their
 * stored positions among `slotCount` slots (see `interleave`).
 */
export function buildSequence(items: GridItem[], options: SequenceOptions): Entry[] {
  const cards: Entry[] = items.map((item) => ({kind: 'card', id: item._key, item}))
  if (!options.slots) return cards

  const slots: Entry[] = Array.from({length: options.slotCount}, (_, index) => ({
    kind: 'slot',
    id: slotId(index),
    index,
  }))
  return interleave(slots, cards, {
    getPosition: (entry) =>
      entry.kind === 'card' ? positionOf(entry.item, options.positionField) : undefined,
  })
}

function positionOf(item: GridItem, field: string): number | undefined {
  const value = item[field]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/**
 * Patches for a new order of the grid's entries: the array follows the order of its cards, and
 * with slots each card stores its index in the new order.
 */
function getOrderPatches(
  items: GridItem[],
  next: Entry[],
  options: SequenceOptions,
  movedKey?: string,
): FormPatch[] {
  const patches: FormPatch[] = []
  const order = next.filter((entry) => entry.kind === 'card').map((entry) => entry.id)

  if (movedKey) {
    const index = order.indexOf(movedKey)
    patches.push(...getMovePatches(items, movedKey, index > 0 ? order[index - 1] : undefined))
  }

  if (options.slots) {
    next.forEach((entry, index) => {
      if (entry.kind !== 'card') return
      if (positionOf(entry.item, options.positionField) !== index) {
        patches.push(getFieldPatch(entry.id, options.positionField, index))
      }
    })
  }

  return patches
}

/** Patches that move the card with `id` to `toIndex` in the sequence */
export function getSequenceMovePatches(
  items: GridItem[],
  sequence: Entry[],
  id: string,
  toIndex: number,
  options: SequenceOptions,
): FormPatch[] {
  const fromIndex = sequence.findIndex((entry) => entry.id === id)
  const entry = sequence[fromIndex]
  if (!entry || entry.kind !== 'card' || fromIndex === toIndex) return []

  const next = [...sequence]
  next.splice(fromIndex, 1)
  next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, entry)
  return getOrderPatches(items, next, options, id)
}

/** Patches that add `item` at `index` in the sequence (the end, without one) */
export function getSequenceInsertPatches(
  items: GridItem[],
  sequence: Entry[],
  item: GridItem,
  index: number | undefined,
  options: SequenceOptions,
): FormPatch[] {
  const at = index === undefined ? sequence.length : Math.max(0, Math.min(index, sequence.length))
  const stored = options.slots ? {...item, [options.positionField]: at} : item
  const added: Entry = {kind: 'card', id: stored._key, item: stored}
  const next = [...sequence]
  next.splice(at, 0, added)

  // The array keeps its cards in grid order: insert next to the card before it
  const cards = next.filter((entry) => entry.kind === 'card')
  const position = cards.indexOf(added)
  const afterKey = position > 0 ? cards[position - 1].id : undefined
  const beforeKey = afterKey ? undefined : cards[position + 1]?.id

  // With slots, the cards after the new one move one place along
  return [
    ...getInsertPatches(stored, {afterKey, beforeKey}),
    ...getOrderPatches(items, next, options),
  ]
}

/** Patches that remove the card with `id`; with slots, the cards after it move up one place */
export function getSequenceRemovePatches(
  items: GridItem[],
  sequence: Entry[],
  id: string,
  options: SequenceOptions,
): FormPatch[] {
  const next = sequence.filter((entry) => entry.id !== id)
  return [unset([{_key: id}]), ...getOrderPatches(items, next, options)]
}
