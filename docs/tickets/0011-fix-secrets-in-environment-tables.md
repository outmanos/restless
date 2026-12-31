---
id: 11
title: Fix secrets in environment tables
status: done
area: editor
platform: all
opened: 2026-12-31
priority: medium
closed: 2026-12-31
---

Three upstream fixes: switching a JSON row to a secret can throw halfway because the value and the type are saved separately, a duplicated or moved environment carries secrets that cannot be decrypted, and autocomplete offers vault entries where they do not work. The last two apply cleanly.

The first one changes how rows are saved, so look at it together with the open bug in `docs/wiki/Bugs.md` about environment tables losing a value.

Upstream commits (Kong/insomnia), in order: 8891ce267, 542f46af0, 1d574a1e5. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

A JSON row can become a secret and go back, a duplicated environment has no dead secrets, and upstream's tests pass.

## Done

The three upstream fixes are in, and the lost value is fixed with them. Its cause: the table built every edit on the rows as last stored, so an edit made while the previous save was still under way erased that one. It now keeps its own copy of the rows.

Found and fixed on the way, each with a test that failed first:

- Text typed just before a row became a secret could be stored as plain text.
- Clicking in and out of a secret that could not be decrypted replaced it with nothing.
- A row deleted while it was being edited could come back.
- Clicking Close right after typing could leave the Manage Environments window open.

Checked in a production build on Linux: `manage environment` failed about half the time and now passes 6 out of 6 without its waits, a JSON row becomes a secret and goes back, and saved secrets still reach requests. That a copied or moved environment drops its secrets is covered by upstream's unit tests only. Secrets stored as plain text by the old bug are not repaired; none were looked for.
