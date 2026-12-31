---
'sanity-plugin-editorial-grid': minor
---

Works in Sanity Studio 6.27 and later as well as Studio 7. The `sanity` peer is now `^6.27.0 || ^7.0.0`, React `^19.2.2` and Node.js 22.12 or later, matching what Studio v6 and v7 require. `@sanity/ui` and `@sanity/icons` are regular dependencies instead of peers, on the same 4.x and 5.x ranges the Studio installs, so package managers share the Studio's copies. On Studio 6.27, clicking a reference card opens the item's dialog rather than the document beside the form; 6.28 and later open it beside the form.
