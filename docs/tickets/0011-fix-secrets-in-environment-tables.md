---
id: 11
title: Fix secrets in environment tables
status: open
area: editor
platform: all
opened: 2026-12-31
priority: medium
---

Three upstream fixes: switching a JSON row to a secret can throw halfway because the value and the type are saved separately, a duplicated or moved environment carries secrets that cannot be decrypted, and autocomplete offers vault entries where they do not work. The last two apply cleanly.

The first one changes how rows are saved, so look at it together with the open bug in `docs/wiki/Bugs.md` about environment tables losing a value.

Upstream commits (Kong/insomnia), in order: 8891ce267, 542f46af0, 1d574a1e5. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

A JSON row can become a secret and go back, a duplicated environment has no dead secrets, and upstream's tests pass.
