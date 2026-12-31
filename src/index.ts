import '@sanity/ui/styles.css'
import {ThLargeIcon} from '@sanity/icons/ThLarge'
import {defineField, definePlugin, defineType, type FieldDefinition} from 'sanity'

import {FormInput} from './form-input'
import {editorialGridLocaleNamespace, editorialGridUsEnglishLocaleBundle} from './i18n'
import {EditorialGridInput} from './input'
import {isSpanString} from './layout'
import {GridSpanInput} from './span-input'

export {EditorialGridInput, GridSpanInput}
export {editorialGridLocaleNamespace}
export type {
  EditorialGridOptions,
  EditorialGridSlots,
  EditorialGridSlotsLoadContext,
  SlotDocumentRef,
} from './options'
export type {GridBreakpoint, GridSpan} from './layout'

/**
 * Registers the grid input (for array fields with `options.editorialGrid`) and the `gridSpan` field
 * type that stores a card's size.
 *
 * ```ts
 * // sanity.config.ts
 * plugins: [editorialGrid()]
 * ```
 *
 * @public
 */
export const editorialGrid = definePlugin(() => ({
  name: 'sanity-plugin-editorial-grid',
  i18n: {bundles: [editorialGridUsEnglishLocaleBundle]},
  schema: {
    types: [
      defineType({
        name: 'gridSpan',
        title: 'Size',
        type: 'string',
        icon: ThLargeIcon,
        components: {input: GridSpanInput},
        validation: (rule) =>
          rule.custom((value) =>
            value === undefined || isSpanString(value)
              ? true
              : 'Use “columns x rows”, for example “2x1”',
          ),
      }),
    ],
  },
  form: {components: {input: FormInput}},
}))

/**
 * Options for {@link gridItemFields}.
 *
 * @public
 */
export interface GridItemFieldsOptions {
  /** Add the `position` field, for grids with `slots`. Default `false`. */
  position?: boolean
  /** The size field's name. Default `span`. */
  spanField?: string
  /** The position field's name. Default `position`. */
  positionField?: string
  /** The group(s) both fields go in */
  group?: string | string[]
  /**
   * Show the size field in the item's dialog too. Default `false`: the size is set on the card in
   * the grid.
   */
  showSize?: boolean
}

/**
 * The fields a grid card needs: its size, and with slots its position. Both are hidden in the
 * item's dialog: they're set in the grid. Spread them into an item
 * type's `fields`.
 *
 * ```ts
 * fields: [defineField({name: 'title', type: 'string'}), ...gridItemFields()]
 * ```
 *
 * @public
 */
export function gridItemFields(options: GridItemFieldsOptions = {}): FieldDefinition[] {
  const fields: FieldDefinition[] = [
    defineField({
      name: options.spanField ?? 'span',
      title: 'Size',
      type: 'gridSpan',
      hidden: !options.showSize,
      group: options.group,
    }),
  ]
  if (options.position) {
    fields.push(
      defineField({
        name: options.positionField ?? 'position',
        title: 'Position',
        type: 'number',
        readOnly: true,
        hidden: true,
        group: options.group,
      }),
    )
  }
  return fields
}
