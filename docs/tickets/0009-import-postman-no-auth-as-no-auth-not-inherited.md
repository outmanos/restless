---
id: 9
title: Import Postman No Auth as no auth, not inherited
status: done
area: collections
platform: all
opened: 2026-12-31
priority: high
closed: 2026-12-31
---

A Postman request set to No Auth is imported with empty authentication, which inherits from the folder. The request can then send credentials it was meant not to send. The fix is one case in `postman.ts` and applies cleanly. Check the Bruno importer for the same mistake.

Upstream commits (Kong/insomnia), in order: e5890cc20. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Upstream's importer test passes, and an imported No Auth request inside a folder with auth sends no credentials.

## Done

Upstream's test passes. The Bruno importer already did this right. Not tried: sending an imported request inside a folder with auth.
