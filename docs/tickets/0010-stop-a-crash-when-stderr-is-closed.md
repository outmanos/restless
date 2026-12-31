---
id: 10
title: Stop a crash when stderr is closed
status: open
area: desktop
platform: all
opened: 2026-12-31
priority: medium
---

`main/log.ts` handles a closed stdout but not a closed stderr, where errors and warnings are written, so the main process can crash when the terminal that started it goes away. Applies cleanly.

Upstream commits (Kong/insomnia), in order: cb79b8d7c. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Upstream's `stdout-epipe` smoke test passes for both streams.
