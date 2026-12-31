# sanity-plugin-editorial-grid

A visual grid input for Sanity array fields. Editors see cards laid out the way the site lays them
out: they span columns and rows (1×1, 2×1, 2×2, 4×2 …), follow the site's breakpoints, and can be
resized, reordered and added in place. Built for project grids, product listings with editorial
cards between the products, and other card layouts kept in a single document.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/grid.dark.png">
  <img alt="A grid of project cards in Sanity Studio: a 4×2 card across the top, 1×1 and 2×1 cards below, with a breakpoint switch above the grid and a card toolbar showing its drag handle, its size and an actions menu" src="docs/grid.light.png" width="600">
</picture>

- **What you see is what the site shows.** Cards span the columns and rows they span on the
  site, rows are as tall as a 1×1 card at the site's aspect ratio, and media is cropped to each
  card's shape.
- **The site's breakpoints.** Pass the breakpoints the site uses (columns, aspect ratio, gap from
  each width up) and switch between them above the grid. The Studio starts at the widest
  breakpoint that fits the pane and remembers the one you pick. A card wider than a breakpoint's
  columns is clamped to them there, as on the site. Breakpoints only change how the grid is drawn:
  each card stores one size. For content that differs per breakpoint, use one array per layout,
  each with its one breakpoint (a grid with one breakpoint shows no switch).
- **Resize on the card.** Each card's toolbar shows its size; click it for a picker like a table
  picker, limited to the sizes you allow. Arrow keys and Enter work too.
- **Drag to reorder**, with the grid reflowing as you drag (pointer and keyboard).
- **Empty cells are flagged.** Holes that CSS grid's auto-placement leaves behind (a 2×2 card
  after a lone 1×1 in a 4-column row) show in the grid and in a count above it, per breakpoint.
- **Slots for items from elsewhere.** Products from Shopify, for example: the grid shows them
  as fixed cards, in the shop's order (from a fetch or a GROQ query), and the array holds only the
  cards placed between them, each with its position.
- Items are edited in the Studio's own dialogs, with the schema's previews, initial values and
  validation. Several item types get a type menu on "Add item", and the card menu has Edit,
  Duplicate, Add item before / after and Remove.
- **Problems read at a glance.** A card with an error or warning (its own validation, an unknown
  size, an item type the list doesn't allow) draws its content inside a red or amber frame, and its
  marker lists every message, like the Studio's own fields. Other editors' avatars show on the
  cards they're editing.
- **References work like the Studio's own.** A card that stands for a document (a reference item,
  or an object with a reference field, like `product`) shows the document's published and draft
  status beside its title, with the Studio's version list when you hover either. Clicking it opens
  the document beside the form and frames the card in blue. An object's own fields are under Edit
  in the card menu; a reference item's menu has the Studio's "Open in new tab" instead.
  An empty reference opens the Studio's reference picker on the card (its search, "Create",
  types and filters), straight away when it's added, and again on click or Edit until a document
  is chosen.
- **Long grids collapse** after their first rows, with a "Show all N items" toggle, following the
  same settings as the Studio's own arrays: the field's `options.collapseItemsAfter` (`false`
  never collapses) or the Studio's `form.arrays.collapseItems` (8 items by default). The cut is
  always between rows, never through a card, and the grid opens while a card is dragged.
- Product slots show a loading skeleton until their products arrive.
- The toolbar shows on hover and keyboard focus, and always on touch screens.
- Edits are targeted patches (`insert` / `unset` / `set` by `_key`), like the Studio's own array
  input, so concurrent edits by other people are kept.
- Respects read-only fields and documents, `sortable: false` and `disableActions`.
- Framework-agnostic helpers for the site (`sanity-plugin-editorial-grid/layout`): the same
  breakpoints give you the CSS, each card's style, `<img sizes>` and the merged product list.
- Translatable, with an English locale bundle.

## Installation

```sh
npm install sanity-plugin-editorial-grid
```

### Compatibility

| sanity-plugin-editorial-grid | Sanity Studio     | React    | Node.js | @sanity/ui | @sanity/icons |
| ---------------------------- | ----------------- | -------- | ------- | ---------- | ------------- |
| 0.4 and later                | ≥ 6.27 (6.x), 7.x | ≥ 19.2.2 | ≥ 22.12 | 4.x        | 5.x           |
| 0.1 to 0.3                   | 7.x               | ≥ 19.3.1 | ≥ 22.21 | 4.x        | 5.x           |

`sanity` already installs `@sanity/ui` and `@sanity/icons`, and the plugin's ranges match the Studio's, so it shares the Studio's own copies.

On Studio 6.27, clicking a reference card opens the item's dialog rather than the document beside the form: the Studio API for opening it beside the form is available from 6.28.

## Usage

Add the plugin in `sanity.config.ts`:

```ts
import {defineConfig} from 'sanity'
import {editorialGrid} from 'sanity-plugin-editorial-grid'

export default defineConfig({
  // ...
  plugins: [editorialGrid()],
})
```

Give each card type a size field with `gridItemFields()`, and turn the grid on for an array with
`options.editorialGrid`:

```ts
import {defineArrayMember, defineField, defineType} from 'sanity'
import {gridItemFields} from 'sanity-plugin-editorial-grid'

export const projectCard = defineType({
  name: 'projectCard',
  title: 'Project',
  type: 'object',
  fields: [
    defineField({name: 'project', type: 'reference', to: [{type: 'project'}]}),
    ...gridItemFields(), // `span`: the card's size, e.g. "2x1"
  ],
  preview: {select: {title: 'project.title', media: 'project.image'}},
})

export const workPage = defineType({
  name: 'workPage',
  type: 'document',
  fields: [
    defineField({
      name: 'grid',
      type: 'array',
      of: [defineArrayMember({type: 'projectCard'}), defineArrayMember({type: 'textCard'})],
      options: {
        editorialGrid: {
          breakpoints: [
            {title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 2 / 3, gap: 10},
            {title: 'Desktop', minWidth: 800, columns: 4, aspectRatio: 2 / 3, gap: 16},
          ],
          sizes: ['1x1', '2x1', '2x2', '4x1', '4x2'],
        },
      },
    }),
  ],
})
```

`editorialGrid: true` uses the defaults: 2 columns, and 4 from 800px, with square cards.

The size field is a `gridSpan` (a string the plugin registers). `gridItemFields()` hides it in the
item's dialog, since the size is set on the card; pass `{showSize: true}` to show it there too, with
the same picker. You can also add it by hand:

```ts
defineField({name: 'span', title: 'Size', type: 'gridSpan', hidden: true})
```

Cards are previewed with the item type's own `preview`, in the Studio's media layout: give cards
an image (`media`) to see them as the site shows them. Cards without one show their title and
subtitle.

### Options

Set these in the array field's `options.editorialGrid`:

| Option          | Type                            | Default                    | Description                                                                                         |
| --------------- | ------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| `breakpoints`   | `GridBreakpoint[]`              | 2 columns; 4 from 800px    | The site's breakpoints (below).                                                                     |
| `sizes`         | `string[]`                      | Up to max columns × 2 rows | The sizes editors can pick, as `"columns x rows"`.                                                  |
| `defaultSize`   | `string`                        | `'1x1'`                    | The size of a card without one. New cards store it.                                                 |
| `spanField`     | `string`                        | `'span'`                   | The field holding each card's size.                                                                 |
| `dense`         | `boolean`                       | `false`                    | Like `grid-auto-flow: row dense`: later, smaller cards fill holes. Use it if the site does.         |
| `slots`         | `boolean \| EditorialGridSlots` | —                          | Show placeholder slots for items from elsewhere and place the cards between them ([Slots](#slots)). |
| `positionField` | `string`                        | `'position'`               | With `slots`: the field holding each card's position.                                               |
| `showTitles`    | `boolean`                       | `false`                    | Show each card's title all the time, not only on hover. Long titles end in an ellipsis to fit.      |
| `showIcons`     | `boolean`                       | `false`                    | Show the item type's icon (the one in the add menu) beside each title, to tell types apart.         |

A breakpoint (`GridBreakpoint`):

| Field         | Type     | Description                                                                                      |
| ------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `minWidth`    | `number` | The viewport width (px) it starts at. The first starts at `0`.                                   |
| `columns`     | `number` | Number of columns.                                                                               |
| `aspectRatio` | `number` | Width ÷ height of a 1×1 card, e.g. `2 / 3`. Rows are that tall. Leave it out for content height. |
| `gap`         | `number` | Gap between cards (px). The Studio always draws an 8px gap; the site uses this one.              |
| `title`       | `string` | Its tab in the Studio, e.g. `Mobile`.                                                            |
| `name`        | `string` | A short id.                                                                                      |

Sanity's own array options apply too: `sortable: false` hides the drag handles, and
`disableActions: ['add']` / `['remove']` hide adding (and duplicating) and removing.

### Resizing

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/size-picker.dark.png">
  <img alt="The size picker open on a card: a 4 by 2 grid of cells with 2 × 2 highlighted, and the 3-column cells drawn dashed because that size isn't allowed" src="docs/size-picker.light.png" width="300">
</picture>

The picker is as wide as the widest breakpoint's columns. Sizes not in `sizes` are drawn dashed
and can't be picked. At a breakpoint narrower than a card, the card is drawn clamped (a 4×2 card
is 2×2 on a 2-column breakpoint) and its size button says so.

A stored size that isn't one of `sizes` is drawn as stored, with a warning on the card, until
someone picks an allowed size. A value that isn't a size at all (such as `"Large"` from an older
schema) is drawn at the default size with the same warning, and fails the `gridSpan` field's
validation.

### Slots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/slots.dark.png">
  <img alt="A product grid in Sanity Studio: products in the shop's order, drawn like cards, with a 2×2 and a 2×1 editorial card placed between them" src="docs/slots.light.png" width="600">
</picture>

For grids whose main items don't live in the document (products from Shopify, posts from a
query), the array holds only the cards placed between them. The grid shows the other items as
slots, drawn like cards with their own previews, so editors see exactly what sits between their
cards. Turn on `slots`, tell it where the items come from, and add the `position` field to the
card types:

```ts
export const advertisement = defineType({
  name: 'advertisement',
  type: 'object',
  fields: [
    defineField({name: 'title', type: 'string'}),
    defineField({name: 'image', type: 'image'}),
    ...gridItemFields({position: true}), // `span`, and a hidden `position`
  ],
})

export const collection = defineType({
  name: 'collection',
  type: 'document',
  fields: [
    defineField({
      name: 'items',
      type: 'array',
      of: [defineArrayMember({type: 'advertisement'})],
      options: {
        editorialGrid: {
          breakpoints: [
            {title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 348 / 470},
            {title: 'Desktop', minWidth: 1024, columns: 4, aspectRatio: 348 / 470},
          ],
          sizes: ['1x1', '2x1', '2x2'],
          slots: {
            title: 'Product',
            params: (document) => ({handle: document?.store?.slug?.current}),
            // The products in the order the shop sorts them, which isn't stored in the dataset
            load: async ({params}) => {
              const response = await fetch(`/api/collections/${params.handle}`)
              const collection = await response.json()
              // Sanity Connect's ids for the products: their types are looked up
              return collection.products.nodes.map(
                (product) => `shopifyProduct-${product.id.split('/').pop()}`,
              )
            },
          },
        },
      },
    }),
  ],
})
```

| `slots` field | Type                                      | Description                                                                                               |
| ------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `load`        | `({params, document, client}) => Promise` | Fetches the slots' documents, in order, from anywhere (a storefront API). Returns documents or ids.       |
| `query`       | `string`                                  | Or GROQ for them, when the order lives in the dataset: `*[_type == "post"] \| order(date desc) [0...12]`. |
| `params`      | `(document) => object`                    | Parameters for `load` or `query`, from the document being edited. The slots reload when they change.      |
| `count`       | `number`                                  | How many slots to show without `load` or `query` (numbered placeholders). Default 12.                     |
| `title`       | `string`                                  | A slot's name, e.g. `Product`. Default `Item`.                                                            |

Ids without a `_type` (`load` often has only ids) are looked up in the dataset, so each slot gets
its document type's own preview.

Slots can't be moved or edited: hovering one shows a lock where a card has its drag handle.
Cards are dragged between them. A card's `position` is its
0-based index in the merged grid: a card at position 2 is the third thing a visitor sees. Moving,
adding and removing cards keep the positions of the cards after them in step, and the array stays
in grid order.

### How the data is stored

```json
{
  "grid": [
    {"_key": "a1", "_type": "projectCard", "project": {"_ref": "…"}, "span": "4x2"},
    {"_key": "b2", "_type": "textCard", "heading": "…", "span": "2x1"},
    {"_key": "c3", "_type": "projectCard", "project": {"_ref": "…"}, "span": "1x1"}
  ],
  "items": [{"_key": "d4", "_type": "advertisement", "title": "…", "span": "2x2", "position": 2}]
}
```

The size is the widest-breakpoint size; the site clamps it at narrower ones, the same way the
Studio does. No per-breakpoint sizes are stored.

## On the site

`sanity-plugin-editorial-grid/layout` has no dependencies (no React, no Sanity), so it runs in any
frontend and on the edge. Share the breakpoints between the schema and the site:

```ts
// grid.ts, imported by the schema and the site
import type {GridBreakpoint} from 'sanity-plugin-editorial-grid/layout'

export const WORK_GRID: GridBreakpoint[] = [
  {title: 'Mobile', minWidth: 0, columns: 2, aspectRatio: 2 / 3, gap: 10},
  {title: 'Desktop', minWidth: 800, columns: 4, aspectRatio: 2 / 3, gap: 16},
]
```

| Helper                                    | Returns                                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `gridCss(breakpoints, options?)`          | A stylesheet for the grid and its cards: columns, gaps, spans and (with `aspectRatio`) row heights. |
| `gridItemStyle(span, breakpoints)`        | A card's custom properties for `gridCss` (its clamped span at each breakpoint).                     |
| `styleString(style)`                      | A style object as a `style` attribute string.                                                       |
| `resolveSpans(span, breakpoints)`         | A card's clamped span at each breakpoint, for your own classes (Tailwind).                          |
| `imageSizes(span, breakpoints, options?)` | An `<img sizes>` value: the card's width at each breakpoint.                                        |
| `interleave(items, cards, options?)`      | Products and cards merged by the cards' `position`.                                                 |
| `placeItems(spans, columns, options?)`    | Where CSS grid puts each card, and the holes it leaves (what the Studio flags).                     |
| `parseSpan`, `formatSpan`, `clampSpan`    | Read, write and clamp `"2x1"` sizes.                                                                |

`gridCss` options: `selector` (default `[data-editorial-grid]`), `container: true` for `@container`
queries in place of `@media` (the grid's parent needs `container-type: inline-size`), and
`dense`.

### React

```tsx
import {gridCss, gridItemStyle, imageSizes} from 'sanity-plugin-editorial-grid/layout'

import {WORK_GRID} from './grid'

const css = gridCss(WORK_GRID)

export function WorkGrid({cards}: {cards: Card[]}) {
  return (
    <>
      <style>{css}</style>
      <ul data-editorial-grid>
        {cards.map((card) => (
          <li key={card._key} style={gridItemStyle(card.span, WORK_GRID)}>
            <img
              src={card.image.url}
              sizes={imageSizes(card.span, WORK_GRID, {inset: 32})}
              alt=""
              style={{width: '100%', height: '100%', objectFit: 'cover'}}
            />
          </li>
        ))}
      </ul>
    </>
  )
}
```

Products with cards between them (slots):

```tsx
import {interleave} from 'sanity-plugin-editorial-grid/layout'

const entries = interleave(products, collection.items) // [product, product, ad, product, …]
```

### Svelte

```svelte
<script lang="ts">
  import {gridCss, gridItemStyle, styleString} from 'sanity-plugin-editorial-grid/layout'

  import {WORK_GRID} from './grid'

  let {cards} = $props()
</script>

<svelte:head>
  {@html `<style>${gridCss(WORK_GRID)}</style>`}
</svelte:head>

<ul data-editorial-grid>
  {#each cards as card (card._key)}
    <li style={styleString(gridItemStyle(card.span, WORK_GRID))}>…</li>
  {/each}
</ul>
```

### Tailwind

Tailwind needs class names it can see in your source, so map spans to classes rather than build
them:

```ts
import {resolveSpans} from 'sanity-plugin-editorial-grid/layout'

const COLS: Record<number, string> = {1: 'col-span-1', 2: 'col-span-2', 4: 'col-span-4'}
const LG_COLS: Record<number, string> = {1: 'lg:col-span-1', 2: 'lg:col-span-2', 4: 'lg:col-span-4'}
const ROWS: Record<number, string> = {1: 'row-span-1', 2: 'row-span-2'}

export function spanClasses(span: string | undefined) {
  const [mobile, desktop] = resolveSpans(span, WORK_GRID)
  return [COLS[mobile.columns], ROWS[mobile.rows], LG_COLS[desktop.columns]].join(' ')
}
```

## Translations

The plugin's strings are in the `editorial-grid` locale namespace (exported as
`editorialGridLocaleNamespace`). To translate or reword them, add a bundle for your locale:

```ts
import {defineConfig, defineLocaleResourceBundle} from 'sanity'
import {editorialGrid, editorialGridLocaleNamespace} from 'sanity-plugin-editorial-grid'

export default defineConfig({
  // ...
  plugins: [editorialGrid()],
  i18n: {
    bundles: [
      defineLocaleResourceBundle({
        locale: 'nb-NO',
        namespace: editorialGridLocaleNamespace,
        resources: {
          'add-item': 'Legg til',
          // ...see src/i18n.ts for every key
        },
      }),
    ],
  },
})
```

## Develop & test

This plugin uses [@sanity/plugin-kit](https://github.com/sanity-io/plugins/tree/main/packages/@sanity/plugin-kit)
and [@sanity/pkg-utils](https://github.com/sanity-io/pkg-utils) for building, oxlint for linting and
oxfmt for formatting.

```sh
npm run dev        # test Studio on http://localhost:3333 (offline, no Sanity project needed)
npm test           # unit tests (vitest)
npm run test:e2e   # end-to-end tests in the test Studio (needs `npm run dev` running)
npm run lint       # oxlint (with type checking)
npm run format     # oxfmt
npm run build      # verify the package and build dist/
```

The test Studio in `dev/` uses the plugin straight from `src/`. It talks to an in-memory stand-in
for the Content Lake (`dev/fake-lake`), so it runs without a project, login or network. Its
schema has three grids: a portfolio of project and text cards (2 / 4 columns, portrait), a shop
listing with products and ads in one array (2 / 3 / 4 columns), and a storefront with Shopify-style
product slots and positioned ads (2 / 4 columns). Fixtures cover legacy sizes, holes and a
read-only grid. `npm run screenshots <dir>` captures every scenario in light and dark mode, for
reviewing visual changes.

To try the plugin in another Studio, see
[Testing a plugin in Sanity Studio](https://github.com/sanity-io/plugins/tree/main/packages/@sanity/plugin-kit#testing-a-plugin-in-sanity-studio)
(`npm run link-watch`).

## Release

Releases are published to npm from GitHub Actions ([`publish.yml`](.github/workflows/publish.yml))
with npm provenance; don't run `npm publish` locally.

1. Describe user-facing changes in a changeset: `npm run changeset`, and commit the file with your
   PR.
2. To release, run `npx changeset version` in a PR. It bumps `"version"` in `package.json` and
   writes `CHANGELOG.md`.
3. Merge it to `main`. The publish workflow runs the checks, publishes that version to npm, and
   creates the `v<version>` tag and GitHub release.

## License

[MIT](LICENSE) © Dennis Regalado
