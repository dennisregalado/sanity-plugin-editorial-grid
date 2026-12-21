# sanity-plugin-editorial-grid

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
