---
'sanity-plugin-editorial-grid': patch
---

Make card states read like the rest of the Studio. A card with an error or warning (validation, an unknown size, an item type the list doesn't allow) now draws its content inside a red or amber frame, so the problem shows even over full-bleed media. The validation marker lists every message in its tooltip, info notes included. Items of a type the list doesn't allow say so and can be removed. Other editors' avatars show on the cards they're editing. The size picker keeps one size: a size the grid doesn't allow turns red instead of swapping in different text.

Fix cards and slots being announced by screen readers as one disabled button: the drag library's attributes now stay on the drag handle.
