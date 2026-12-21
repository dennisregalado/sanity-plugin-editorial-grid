import {describe, expect, it} from 'vitest'

import type {GridItem} from './patches'
import {
  buildSequence,
  getSequenceInsertPatches,
  getSequenceMovePatches,
  getSequenceRemovePatches,
} from './sequence'

const plain = {slots: false, slotCount: 0, positionField: 'position'}
const slots = {slots: true, slotCount: 4, positionField: 'position'}
const ids = (entries: {id: string}[]) => entries.map((entry) => entry.id)

describe('buildSequence', () => {
  it('follows the array without slots', () => {
    const items: GridItem[] = [{_key: 'a'}, {_key: 'b'}]
    expect(ids(buildSequence(items, plain))).toEqual(['a', 'b'])
  })

  it('places cards among slots at their positions', () => {
    const items: GridItem[] = [
      {_key: 'a', position: 1},
      {_key: 'b', position: 2},
    ]
    expect(ids(buildSequence(items, slots))).toEqual([
      'slot:0',
      'a',
      'b',
      'slot:1',
      'slot:2',
      'slot:3',
    ])
  })
})

describe('moves', () => {
  it('moves a card in the array', () => {
    const items: GridItem[] = [{_key: 'a'}, {_key: 'b'}, {_key: 'c'}]
    const patches = getSequenceMovePatches(items, buildSequence(items, plain), 'a', 2, plain)
    expect(patches).toMatchObject([
      {type: 'unset', path: [{_key: 'a'}]},
      {type: 'insert', position: 'after', path: [{_key: 'c'}], items: [{_key: 'a'}]},
    ])
  })

  it('stores the new positions with slots', () => {
    const items: GridItem[] = [
      {_key: 'a', position: 1},
      {_key: 'b', position: 4},
    ]
    // [slot0, a, slot1, slot2, b, slot3] → move b to index 0
    const patches = getSequenceMovePatches(items, buildSequence(items, slots), 'b', 0, slots)
    expect(patches).toMatchObject([
      {type: 'unset', path: [{_key: 'b'}]},
      {type: 'insert', position: 'before', path: [{_key: 'a'}]},
      {type: 'set', path: [{_key: 'b'}, 'position'], value: 0},
      {type: 'set', path: [{_key: 'a'}, 'position'], value: 2},
    ])
  })
})

describe('insert and remove', () => {
  it('inserts with a position and shifts the cards after it', () => {
    const items: GridItem[] = [{_key: 'a', position: 2}]
    const patches = getSequenceInsertPatches(
      items,
      buildSequence(items, slots),
      {_key: 'n', _type: 'ad'},
      1,
      slots,
    )
    expect(patches).toMatchObject([
      {type: 'insert', position: 'before', path: [{_key: 'a'}], items: [{_key: 'n', position: 1}]},
      {type: 'set', path: [{_key: 'a'}, 'position'], value: 3},
    ])
  })

  it('removes and moves the later cards up', () => {
    const items: GridItem[] = [
      {_key: 'a', position: 0},
      {_key: 'b', position: 3},
    ]
    const patches = getSequenceRemovePatches(items, buildSequence(items, slots), 'a', slots)
    expect(patches).toMatchObject([
      {type: 'unset', path: [{_key: 'a'}]},
      {type: 'set', path: [{_key: 'b'}, 'position'], value: 2},
    ])
  })
})
