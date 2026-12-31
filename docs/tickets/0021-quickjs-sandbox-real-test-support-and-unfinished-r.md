---
id: 21
title: QuickJS sandbox: real test support and unfinished requests
status: parked
area: plugins
platform: all
opened: 2026-12-31
priority: later
---

Fixes for the QuickJS script sandbox, which is switched off here (`QUICKJS_SANDBOX_ENABLED = false`). They matter when the roadmap 0.5.0 sandbox choice starts. The second commit includes a more general version of the first.

Upstream commits (Kong/insomnia), in order: 8ee299fdf, d3cb7a69f. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Taken when the sandbox is switched on, with upstream's tests passing.
