---
id: 13
title: Keep open tabs right after moving a request or collection
status: open
area: desktop
platform: all
opened: 2026-12-31
priority: medium
---

An open tab keeps the address it was opened with. After a request, folder or collection is dragged elsewhere, the tab shows it under the old place. Our `tab-list.tsx` has the same narrow check upstream replaced. Three files conflict.

Upstream commits (Kong/insomnia), in order: 383c2a129, 09ce9ca03. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

After dragging a request, a folder and a collection to another project, their tabs and an open folder runner show the new place, also after a restart.
