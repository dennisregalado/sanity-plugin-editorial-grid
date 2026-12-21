---
'sanity-plugin-editorial-grid': patch
---

Empty references can be filled in again. A reference item with no document (a new one from "Add item", or one saved empty) opens the Studio's own reference picker in a popover on its card: the same search, "Create" button, types and filters as the Studio's arrays. It opens straight away for a new reference, and on click, Enter or Edit for an empty card, which now reads like the Studio's empty reference (the type it points to, and "Choose…"). Picking a document sets the reference and the card becomes a reference card; closing the picker keeps the empty card with its validation. Read-only fields show no picker, and objects in mixed arrays still open their dialog.
