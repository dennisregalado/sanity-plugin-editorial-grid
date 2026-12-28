# sanity-plugin-editorial-grid

## 0.3.2

### Patch Changes

- 02488d3: The breakpoint tabs no longer show the column count and width beside them. An empty grid looks like the Studio's own empty arrays: the same box and words, the field's `placeholder` if it has one, and red when the field has an error.

## 0.3.1

### Patch Changes

- f054fb6: Empty references can be filled in again. A reference item with no document (a new one from "Add item", or one saved empty) opens the Studio's own reference picker in a popover on its card: the same search, "Create" button, types and filters as the Studio's arrays. It opens straight away for a new reference, and on click, Enter or Edit for an empty card, which now reads like the Studio's empty reference (the type it points to, and "Choose…"). Picking a document sets the reference and the card becomes a reference card; closing the picker keeps the empty card with its validation. Read-only fields show no picker, and objects in mixed arrays still open their dialog.
- Cards whose type has no span field (bare references, for example) no longer show a disabled size button: they always fill one cell, so the toolbar shows only the actions menu.
- Hovering a reference card's title shows the document's versions, not only hovering its status dots.
- Card menus follow the Studio's array items: Remove first, then Duplicate (with the Studio's own icon) and Add item before/after, then, after a divider, Edit for objects or the Studio's "Open in new tab" for reference items. A reference item has no Edit, since clicking its card already opens the document beside the form.
- The drag handle's tooltip reads "Drag to re-order", like the Studio's.
- The open reference's blue frame is 2px, down from 4px; error and warning frames stay 4px.

## 0.3.0

### Minor Changes

- 9260f1d: Cards that stand for a document (a reference item, or an object with a reference field) now work like the Studio's own reference items. They show the document's published and draft status in place of the type icon, with the Studio's version list on hover. Clicking the card opens the document beside the form, and the open card is framed in blue. The card's own fields stay under Edit in its menu.

  Long grids collapse after their first rows behind the Studio's own "Show all N items" toggle. They follow the same settings as the Studio's arrays: the field's `options.collapseItemsAfter`, or the Studio's `form.arrays.collapseItems`. The cut always falls between rows, and the grid opens while a card is dragged. Items, the toggle and "Add item" are spaced like the Studio's arrays.

  Product slots show a loading skeleton until their products arrive, instead of numbered placeholders.

  The status, version list and open-beside-the-form behavior come from Sanity's private internals, loaded lazily. If a future Sanity version removes them, cards fall back to no status and open their own dialog.

## 0.2.2

### Patch Changes

- 9710378: A slot's tooltip now shows only when you hover its lock icon, not anywhere on the slot.

## 0.2.1

### Patch Changes

- d9c41b3: Make card states read like the rest of the Studio. A card with an error or warning (validation, an unknown size, an item type the list doesn't allow) now draws its content inside a red or amber frame, so the problem shows even over full-bleed media. The validation marker lists every message in its tooltip, info notes included. Items of a type the list doesn't allow say so and can be removed. Other editors' avatars show on the cards they're editing. The size picker keeps one size: a size the grid doesn't allow turns red instead of swapping in different text.

  Fix cards and slots being announced by screen readers as one disabled button: the drag library's attributes now stay on the drag handle.

## 0.2.0

### Minor Changes

- aadc842: Add `showTitles` and `showIcons` options. `showTitles` shows each card's title all the time instead of only on hover, cut short with an ellipsis to fit the card (and its validation marker). `showIcons` shows the item type's icon beside the title, to tell card types apart at a glance. Both apply to slots too.

## 0.1.0

### Minor Changes

- First release: a visual grid input for Sanity Studio v7 array fields (`options.editorialGrid`), with
  cards that span columns and rows, the site's breakpoints, resizing on the card, drag to reorder,
  empty-cell warnings and slots for items from elsewhere (such as Shopify products). Includes
  `gridItemFields()`, the `gridSpan` type and framework-agnostic site helpers in
  `sanity-plugin-editorial-grid/layout`.
