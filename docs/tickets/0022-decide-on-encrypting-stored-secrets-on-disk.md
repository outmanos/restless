---
id: 22
title: Decide on encrypting stored secrets on disk
status: open
area: security
platform: all
opened: 2026-12-31
priority: later
---

Upstream now encrypts sensitive fields in its local database, with a key kept by the system and a way to export it for the CLI. It needs no account. It also means data that cannot be opened without the key, and roadmap 0.3.0 moves collections out of that database into files.

This is the owner's decision. Read upstream's design document (a898cc85d) first.

Upstream commits (Kong/insomnia), in order: a898cc85d, cd5c911d4, 58a7bd613, 575306477, 1e21b630f, d87cd2fa4, cf523085e, bdfb1b096, 16c3c208a, 0397828fb, cac349834. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

The decision and the reason are in `docs/wiki/Decisions.md`.
