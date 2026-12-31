---
id: 12
title: Environment picker: keep the scroll position and add a filter
status: open
area: editor
platform: all
opened: 2026-12-31
priority: medium
---

Choosing an environment rebuilds the list and loses the scroll position, long names are cut without an ellipsis, and project environments cannot be filtered by name. The first commit applies cleanly, the second has one conflict.

Upstream commits (Kong/insomnia), in order: 97cb268e4, 0830cb73b. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Choosing from a list of 40 environments keeps the scroll position, the full name shows on hover, and typing narrows the project environments.
