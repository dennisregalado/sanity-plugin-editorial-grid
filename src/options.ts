import type {SanityDocument} from 'sanity'

import type {GridBreakpoint} from './layout'

/**
 * Placeholder slots for items that don't live in the array: products from Shopify, for example.
 * The array then holds only the cards placed between them, each with its position in the grid (the
 * `positionField`), and the Studio shows the slots around them.
 *
 * @public
 */
export interface CustomGridSlots {
  /** How many slots to show when `query` gives none. Default 12. */
  count?: number
  /** Name for a slot, e.g. `Product`. Default `Item`. */
  title?: string
  /**
   * A GROQ query for the documents to preview in the slots, in order: what visitors will see there
   * (e.g. the collection's products). It returns documents (`{_id, _type}`) or ids.
   */
  query?: string
  /** Parameters for `query`, from the document being edited */
  params?: (document: SanityDocument | undefined) => Record<string, unknown>
}

/**
 * The grid's settings, in an array field's `options.customGrid`.
 *
 * @public
 */
export interface CustomGridOptions {
  /**
   * The site's breakpoints: columns from each `minWidth` up, and optionally the 1×1 card's
   * `aspectRatio` and the `gap`. The Studio shows the grid at each of them. Default: 2 columns, and
   * 4 from 800px.
   */
  breakpoints?: GridBreakpoint[]
  /**
   * The sizes editors can pick, as `"columns x rows"`: `['1x1', '2x1', '2x2', '4x2']`. Default:
   * every size up to the widest breakpoint's columns, one or two rows tall.
   */
  sizes?: string[]
  /** The size of a card without one. Default `1x1`. */
  defaultSize?: string
  /** The field on each item that stores its size (a `gridSpan` field). Default `span`. */
  spanField?: string
  /** Like `grid-auto-flow: row dense`: later, smaller cards fill holes left by bigger ones */
  dense?: boolean
  /**
   * Show placeholder slots for items that come from elsewhere, and place the array's cards between
   * them. See {@link CustomGridSlots}.
   */
  slots?: CustomGridSlots | boolean
  /** With `slots`: the field on each item that stores its position. Default `position`. */
  positionField?: string
}

declare module 'sanity' {
  export interface ArrayOptions<V = unknown> {
    /** Edit the array as a visual grid (sanity-plugin-custom-grid) */
    customGrid?: boolean | CustomGridOptions
  }
}
