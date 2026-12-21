import type {SanityClient, SanityDocument} from 'sanity'

import type {GridBreakpoint} from './layout'

/**
 * Placeholder slots for items that don't live in the array: products from Shopify, for example.
 * The array then holds only the cards placed between them, each with its position in the grid (the
 * `positionField`), and the Studio shows the slots around them.
 *
 * @public
 */
export interface EditorialGridSlots {
  /** How many slots to show when `query` gives none. Default 12. */
  count?: number
  /** Name for a slot, e.g. `Product`. Default `Item`. */
  title?: string
  /**
   * A GROQ query for the documents to preview in the slots, in order: what visitors will see there
   * (e.g. the collection's products). It returns documents (`{_id, _type}`) or ids.
   */
  query?: string
  /**
   * Parameters for `query` or `load`, from the document being edited. The slots reload when these
   * change.
   */
  params?: (document: SanityDocument | undefined) => Record<string, unknown>
  /**
   * Loads the documents to preview in the slots, in order, from anywhere: for example a
   * collection's products in the order Shopify sorts them. Returns documents (`{_id, _type}`) or
   * ids; ids are looked up in the dataset for their type. Used in place of `query`, and called
   * again when `params` change.
   */
  load?: (
    context: EditorialGridSlotsLoadContext,
  ) => Promise<ReadonlyArray<string | SlotDocumentRef>>
}

/**
 * A document for a slot, as `slots.load` returns it.
 *
 * @public
 */
export interface SlotDocumentRef {
  _id: string
  _type?: string
}

/**
 * What `slots.load` is called with.
 *
 * @public
 */
export interface EditorialGridSlotsLoadContext {
  /** The result of `slots.params` (empty without it) */
  params: Record<string, unknown>
  /** The document being edited, when the slots loaded */
  document: SanityDocument | undefined
  /** A client for the Studio's project and dataset */
  client: SanityClient
}

/**
 * The grid's settings, in an array field's `options.editorialGrid`.
 *
 * @public
 */
export interface EditorialGridOptions {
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
   * them. See {@link EditorialGridSlots}.
   */
  slots?: EditorialGridSlots | boolean
  /** With `slots`: the field on each item that stores its position. Default `position`. */
  positionField?: string
  /**
   * Show each card's title all the time, not only on hover. Long titles are cut short with an
   * ellipsis to fit the card. Default `false`.
   */
  showTitles?: boolean
  /**
   * Show the item type's icon (the one in the add menu) next to each card's title, to tell types
   * apart at a glance. Default `false`.
   */
  showIcons?: boolean
}

declare module 'sanity' {
  export interface ArrayOptions<V = unknown> {
    /** Edit the array as a visual grid (sanity-plugin-editorial-grid) */
    editorialGrid?: boolean | EditorialGridOptions
  }
}
