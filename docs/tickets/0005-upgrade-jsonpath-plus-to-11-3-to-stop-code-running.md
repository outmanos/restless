---
id: 5
title: Upgrade jsonpath-plus to 11.3 to stop code running from a filter
status: open
area: security
platform: all
opened: 2026-12-31
priority: high
---

A JSONPath filter in the `jsonpath` or `response` template tag can run arbitrary JavaScript on jsonpath-plus 10.4.0, the version locked here. The filter is stored in the request, so an imported or Git-synced collection controls it.

Confirmed on 2026-12-31 with a harmless marker in plain Node: 10.4.0 ran it, 11.3.0 did not, and an ordinary filter still worked on both. Not tried in the app.

Upstream also adds an `overrides` entry, because Spectral's dependencies ask for version 10, and a cast in `code-editor.tsx`, because version 11 returns `unknown`.

Upstream commits (Kong/insomnia), in order: 4688b590e. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

`npm ls jsonpath-plus` shows only 11.3 or later, upstream's regression tests pass, and type-check, lint and the Spectral tests pass.
