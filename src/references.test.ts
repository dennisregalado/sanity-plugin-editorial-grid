import {createSchema, isArraySchemaType, isObjectSchemaType, type SchemaType} from 'sanity'
import {describe, expect, it} from 'vitest'

import {findCardReference, findEmptyReference} from './references'

const schema = createSchema({
  name: 'test',
  types: [
    {
      name: 'product',
      title: 'Product',
      type: 'document',
      fields: [{name: 'title', type: 'string'}],
    },
    {
      name: 'project',
      title: 'Project',
      type: 'document',
      fields: [{name: 'title', type: 'string'}],
    },
    {
      name: 'collection',
      type: 'document',
      fields: [
        {name: 'one', type: 'array', of: [{type: 'reference', to: [{type: 'product'}]}]},
        {
          name: 'two',
          type: 'array',
          of: [
            {
              type: 'reference',
              title: 'Product or project',
              to: [{type: 'product'}, {type: 'project'}],
            },
          ],
        },
      ],
    },
  ],
})

/** The item type of the collection's array field `name` */
function itemType(name: string): SchemaType {
  const collection = schema.get('collection')
  const field = isObjectSchemaType(collection)
    ? collection.fields.find((each) => each.name === name)
    : undefined
  if (!field || !isArraySchemaType(field.type)) throw new Error(`No array ${name}`)
  return field.type.of[0]
}

describe('findEmptyReference', () => {
  it('names the one type a reference points to', () => {
    expect(findEmptyReference(itemType('one'), {_type: 'reference'})?.title).toBe('Product')
  })

  it("uses the item type's own title for several types", () => {
    expect(findEmptyReference(itemType('two'), {_type: 'reference'})?.title).toBe(
      'Product or project',
    )
  })

  it('is undefined once a document is chosen, and for other items', () => {
    const value = {_type: 'reference', _ref: 'product-01'}
    expect(findEmptyReference(itemType('one'), value)).toBeUndefined()
    expect(findCardReference(itemType('one'), value)?.id).toBe('product-01')
    const product = schema.get('product')
    if (!product) throw new Error('No product')
    expect(findEmptyReference(product, {_type: 'product'})).toBeUndefined()
  })
})
