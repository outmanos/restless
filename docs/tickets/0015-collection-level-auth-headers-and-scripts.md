---
id: 15
title: Collection-level auth, headers and scripts
status: open
area: collections
platform: all
opened: 2026-12-31
priority: high
---

This is the roadmap 0.4.0 P0 item on inherited auth and settings. Upstream built the collection part in five commits, followed by an import fix and importing a Postman collection as a collection instead of a folder. Take them in order.

It adds fields to the `collection.insomnia.rest/5.0` format, so our files stay compatible with Insomnia only if we use the same fields. The interface commit has the most conflicts (6 files).

Upstream commits (Kong/insomnia), in order: 91a7abc51, e82c5d34d, ddf686055, a38d7c32b, 941d36a5e, e072e3806, 0560378d5. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Auth, headers and scripts set on a collection reach its requests in the app and in `rl`, survive export, import and Git sync, and upstream's tests pass.
