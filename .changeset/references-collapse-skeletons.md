---
'sanity-plugin-editorial-grid': minor
---

Cards that stand for a document (a reference item, or an object with a reference field) now work like the Studio's own reference items. They show the document's published and draft status in place of the type icon, with the Studio's version list on hover. Clicking the card opens the document beside the form, and the open card is framed in blue. The card's own fields stay under Edit in its menu.

Long grids collapse after their first rows behind the Studio's own "Show all N items" toggle. They follow the same settings as the Studio's arrays: the field's `options.collapseItemsAfter`, or the Studio's `form.arrays.collapseItems`. The cut always falls between rows, and the grid opens while a card is dragged. Items, the toggle and "Add item" are spaced like the Studio's arrays.

Product slots show a loading skeleton until their products arrive, instead of numbered placeholders.

The status, version list and open-beside-the-form behavior come from Sanity's private internals, loaded lazily. If a future Sanity version removes them, cards fall back to no status and open their own dialog.
