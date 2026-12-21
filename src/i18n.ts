import {defineLocaleResourceBundle} from 'sanity/i18n'

/**
 * The locale namespace for this plugin's strings.
 *
 * @public
 */
export const editorialGridLocaleNamespace = 'editorial-grid' as const

/**
 * English strings. Translate them with a bundle for another locale in the same namespace, added to
 * your Studio's `i18n.bundles`.
 *
 * @internal
 */
export const editorialGridUsEnglishLocaleBundle = defineLocaleResourceBundle({
  locale: 'en-US',
  namespace: editorialGridLocaleNamespace,
  // Inline (not lazy-loaded) so the input never suspends while strings load
  resources: {
    /** Button that adds a card at the end of the grid */
    'add-item': 'Add item',
    /** Menu items that add a card next to this one */
    'add-item-before': 'Add item before',
    'add-item-after': 'Add item after',
    /** Label of the breakpoint switch */
    'breakpoints': 'Breakpoint',
    /** A breakpoint's tab: its title, or this when it has none */
    'breakpoint.untitled': 'From {{minWidth}}px',
    /** A breakpoint's details, in its tab's tooltip */
    'breakpoint.columns_one': '{{count}} column',
    'breakpoint.columns_other': '{{count}} columns',
    'breakpoint.from': 'from {{minWidth}}px',
    /** Tooltip and label for the drag handle */
    'drag-to-reorder': 'Drag to move',
    /** Card menu actions */
    'duplicate': 'Duplicate',
    'edit': 'Edit',
    /** The label of a card that opens the document it references beside the form */
    'reference.open': 'Open the referenced document',
    /** An empty reference card's prompt, under the type it can point to */
    'reference.choose': 'Choose…',
    /** The label of an empty reference card, which opens the Studio's reference search */
    'reference.choose-label': 'Choose a document: {{type}}',
    'actions': 'Actions',
    'remove': 'Remove',
    /** Size picker */
    'size': 'Size',
    'size.label': '{{columns}} × {{rows}}',
    'size.describe': '{{columns}} columns wide, {{rows}} rows tall',
    'size.not-allowed': 'Not available in this grid',
    'size.unknown': 'Size “{{value}}” isn’t one of this grid’s sizes',
    'size.no-field':
      'Cards of this type can’t be resized: add a “{{field}}” field (type gridSpan) to them',
    'size.clamped': 'Shown {{columns}} wide: this breakpoint has {{columns}} columns',
    /** The grid's empty cells */
    'hole_one': '{{count}} empty cell',
    'hole_other': '{{count}} empty cells',
    'hole.description':
      'No card fits here: the next card is too wide for the space left in the row.',
    /** Shown when the grid has no cards */
    'no-items': 'No items',
    /** Placeholder slots (e.g. products) */
    'slot.default-title': 'Item',
    'slot.title': '{{title}} {{number}}',
    'slot.description': 'Comes from your shop: drag cards between these to place them.',
    /** Fallback title for cards without one */
    'untitled': 'Untitled',
    /** A card whose type can't be shown */
    'invalid-item': 'This item can’t be shown in the grid',
    /** A card whose type isn't one of the array's types (as the Studio's own array input says) */
    'invalid-type.title': 'Invalid item type: “{{type}}”',
    'invalid-type.description':
      'This list doesn’t allow items of this type. Remove it, or add the type to the list’s schema.',
    /** Shown on a read-only card's size, instead of the size picker */
    'size.read-only': 'Read-only',
    /** Label for the icon on cards with validation errors or warnings */
    'validation.errors_one': '{{count}} error',
    'validation.errors_other': '{{count}} errors',
    'validation.warnings_one': '{{count}} warning',
    'validation.warnings_other': '{{count}} warnings',
    'validation.info_one': '{{count}} note',
    'validation.info_other': '{{count}} notes',
    /** Toast when the schema's initial value for a new card can't be resolved */
    'initial-value-error.title': 'Could not resolve initial value',
  },
})
