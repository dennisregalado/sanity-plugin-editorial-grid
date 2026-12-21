# sanity-plugin-editorial-grid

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
