import {BulbOutlineIcon} from '@sanity/icons/BulbOutline'
import {CaseIcon} from '@sanity/icons/Case'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {ImageIcon} from '@sanity/icons/Image'
import {PackageIcon} from '@sanity/icons/Package'
import {TagIcon} from '@sanity/icons/Tag'
import {defineArrayMember, defineField, defineType} from 'sanity'

/** The fake lake, which also stands in for Shopify (see `dev/start.mjs`) */
const FAKE_LAKE_PORT = Number(process.env.SANITY_STUDIO_FAKE_LAKE_PORT || 3334)
import {gridItemFields} from '../src'

/**
 * Stand-in artwork: the fake Content Lake can't serve images, so documents name a palette and
 * their previews draw it. Real projects use image fields, which the grid crops to each card.
 */
const PALETTES: Record<string, [string, string, string]> = {
  sand: ['#f3e3c7', '#d9b48f', '#8a5a3c'],
  ocean: ['#cfe8f3', '#5aa0c8', '#1d4e6e'],
  forest: ['#d7ead2', '#6f9e6a', '#2c4a2a'],
  dusk: ['#f2d4e0', '#b07aa1', '#3d2a4d'],
  clay: ['#f6d8c8', '#d27a5a', '#6b2f1f'],
  mint: ['#dff5ec', '#7cc9a8', '#24614a'],
  berry: ['#f7d1d8', '#d0566f', '#5c1a2a'],
  ink: ['#d9dde6', '#5b6478', '#1b1f2a'],
  sun: ['#fff1c4', '#f2b84b', '#8a5410'],
}

function Art({palette = 'sand', product = false}: {palette?: string; product?: boolean}) {
  const [light, mid, dark] = PALETTES[palette] ?? PALETTES.sand
  const background = product
    ? `radial-gradient(ellipse 18% 30% at 50% 58%, ${dark} 0 98%, transparent 100%),
       radial-gradient(ellipse 9% 6% at 50% 26%, ${mid} 0 98%, transparent 100%),
       linear-gradient(180deg, ${light}, ${light})`
    : `radial-gradient(circle at 70% 30%, ${light} 0 22%, transparent 23%),
       linear-gradient(160deg, ${mid}, ${dark})`
  return <div style={{position: 'absolute', inset: 0, background}} />
}

const palette = defineField({
  name: 'palette',
  title: 'Artwork',
  type: 'string',
  options: {list: Object.keys(PALETTES)},
})

// —— Baggy: projects in a collection's grid, 2 columns and 4 from 800px, 2:3 cards ——

const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: CaseIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'client', type: 'string'}),
    palette,
  ],
  preview: {
    select: {title: 'title', subtitle: 'client', palette: 'palette'},
    prepare: ({title, subtitle, palette}) => ({title, subtitle, media: <Art palette={palette} />}),
  },
})

const projectCard = defineType({
  name: 'projectCard',
  title: 'Project',
  type: 'object',
  icon: CaseIcon,
  fields: [
    defineField({
      name: 'project',
      type: 'reference',
      to: [{type: 'project'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'note',
      type: 'string',
      description: 'Replaces “Learn more” on the card',
      // Each level once, for the "Every card state" document
      validation: (rule) => [
        rule.max(40).warning('Keep the note under 40 characters, or it wraps on the card'),
        rule
          .custom((note) => (note === 'TODO' ? 'Replace the TODO before publishing' : true))
          .error(),
        rule
          .custom((note) => (note === 'Note' ? 'A one-word note reads like a label' : true))
          .info(),
      ],
    }),
    ...gridItemFields(),
  ],
  preview: {
    select: {title: 'project.title', subtitle: 'project.client', palette: 'project.palette'},
    prepare: ({title, subtitle, palette}) => ({title, subtitle, media: <Art palette={palette} />}),
  },
})

const textCard = defineType({
  name: 'textCard',
  title: 'Text',
  type: 'object',
  icon: DocumentTextIcon,
  fields: [
    defineField({name: 'heading', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'body', type: 'text', rows: 3}),
    ...gridItemFields(),
  ],
  preview: {select: {title: 'heading', subtitle: 'body'}},
})

const workCollection = defineType({
  name: 'workCollection',
  title: 'Work collection (Baggy)',
  type: 'document',
  icon: CaseIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'locked', title: 'Locked', type: 'boolean'}),
    defineField({
      name: 'grid',
      title: 'Grid',
      type: 'array',
      readOnly: ({document}) => document?.locked === true,
      of: [defineArrayMember({type: 'projectCard'}), defineArrayMember({type: 'textCard'})],
      options: {
        editorialGrid: {
          breakpoints: [
            {name: 'mobile', title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 2 / 3, gap: 10},
            {
              name: 'desktop',
              title: 'Desktop',
              minWidth: 800,
              columns: 4,
              aspectRatio: 2 / 3,
              gap: 16,
            },
          ],
          sizes: ['1x1', '2x1', '2x2', '4x1', '4x2'],
          showTitles: true,
          showIcons: true,
        },
      },
    }),
  ],
})

// —— Vacation: products and ads in one list, 2 / 3 / 4 columns, square cards ——

const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  icon: PackageIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'price', type: 'string'}),
    palette,
  ],
  preview: {
    select: {title: 'title', subtitle: 'price', palette: 'palette'},
    prepare: ({title, subtitle, palette}) => ({
      title,
      subtitle,
      media: <Art palette={palette} product />,
    }),
  },
})

const productCard = defineType({
  name: 'productCard',
  title: 'Product',
  type: 'object',
  icon: PackageIcon,
  fields: [
    defineField({name: 'product', type: 'reference', to: [{type: 'product'}]}),
    ...gridItemFields(),
  ],
  preview: {
    select: {title: 'product.title', subtitle: 'product.price', palette: 'product.palette'},
    prepare: ({title, subtitle, palette}) => ({
      title,
      subtitle,
      media: <Art palette={palette} product />,
    }),
  },
})

const adCard = defineType({
  name: 'adCard',
  title: 'Advertisement',
  type: 'object',
  icon: BulbOutlineIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'cta', title: 'Button label', type: 'string'}),
    palette,
    ...gridItemFields(),
  ],
  preview: {
    select: {title: 'title', subtitle: 'cta', palette: 'palette'},
    prepare: ({title, subtitle, palette}) => ({
      title,
      subtitle,
      media: palette ? <Art palette={palette} /> : undefined,
    }),
  },
})

const shopCollection = defineType({
  name: 'shopCollection',
  title: 'Shop collection (Vacation)',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({
      name: 'grid',
      title: 'Products',
      type: 'array',
      of: [defineArrayMember({type: 'productCard'}), defineArrayMember({type: 'adCard'})],
      options: {
        editorialGrid: {
          breakpoints: [
            {title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 1, gap: 14},
            {title: 'Tablet', minWidth: 1000, columns: 3, aspectRatio: 1, gap: 40},
            {title: 'Desktop', minWidth: 1350, columns: 4, aspectRatio: 1, gap: 40},
          ],
          sizes: ['1x1', '2x1', '2x2'],
        },
      },
    }),
  ],
})

// —— Topicals: products come from Shopify; ads sit between them, 2 / 4 columns, 348:470 cards ——

const advertisement = defineType({
  name: 'advertisement',
  title: 'Advertisement',
  type: 'object',
  icon: ImageIcon,
  fields: [
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'tag', type: 'string'}),
    palette,
    ...gridItemFields({position: true}),
  ],
  preview: {
    select: {title: 'title', subtitle: 'tag', palette: 'palette'},
    prepare: ({title, subtitle, palette}) => ({title, subtitle, media: <Art palette={palette} />}),
  },
})

const storefrontCollection = defineType({
  name: 'storefrontCollection',
  title: 'Storefront collection (Topicals)',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({
      name: 'items',
      title: 'Product grid',
      type: 'array',
      of: [defineArrayMember({type: 'advertisement'})],
      options: {
        editorialGrid: {
          breakpoints: [
            {title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 348 / 470, gap: 10},
            {title: 'Desktop', minWidth: 1024, columns: 4, aspectRatio: 348 / 470, gap: 10},
          ],
          sizes: ['1x1', '2x1', '2x2'],
          showTitles: true,
          showIcons: true,
          slots: {
            title: 'Product',
            // Like a Shopify collection: the order lives in the shop, so it's fetched from its
            // API. The fake lake stands in for it.
            params: (document) => ({collection: document?._id.replace(/^drafts\./, '')}),
            load: async ({params}) => {
              const response = await fetch(
                `https://localhost:${FAKE_LAKE_PORT}/__fake/shopify/collection?id=${String(params.collection)}`,
              )
              const collection: {products: {nodes: {id: string}[]}} = await response.json()
              // Products are in the dataset as `product-07` (Sanity Connect uses
              // `shopifyProduct-<id>`): ids alone are enough, the plugin looks up their types
              return collection.products.nodes.map(
                (node) => `product-${node.id.split('/').pop()!.padStart(2, '0')}`,
              )
            },
          },
        },
      },
    }),
  ],
})

// —— Bare references: the item is the reference, edited in place (vacation.inc's collection grid) ——

const referenceCollection = defineType({
  name: 'referenceCollection',
  title: 'Reference collection',
  type: 'document',
  icon: TagIcon,
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'locked', title: 'Locked', type: 'boolean'}),
    defineField({
      name: 'products',
      title: 'Products (references)',
      type: 'array',
      readOnly: ({document}) => document?.locked === true,
      of: [defineArrayMember({type: 'reference', to: [{type: 'product'}]})],
      // Collapses on mobile (2 columns): the empty card starts out of sight
      options: {collapseItemsAfter: 2, editorialGrid: {sizes: ['1x1']}},
    }),
    defineField({
      name: 'mixed',
      title: 'Products and ads',
      type: 'array',
      of: [
        // Two document types, like vacation's products and placeholders
        defineArrayMember({
          type: 'reference',
          title: 'Product or project',
          to: [{type: 'product'}, {type: 'project'}],
        }),
        defineArrayMember({type: 'adCard'}),
      ],
      options: {editorialGrid: {sizes: ['1x1', '2x1']}},
    }),
  ],
})

export const schemaTypes = [
  project,
  projectCard,
  textCard,
  workCollection,
  product,
  productCard,
  adCard,
  shopCollection,
  advertisement,
  storefrontCollection,
  referenceCollection,
]
