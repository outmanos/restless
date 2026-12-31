---
id: 30
title: MCP client files lose data when Restless rewrites them
status: open
area: desktop
platform: all
opened: 2026-12-31
priority: high
---

Importing an MCP client file and exporting it again does not give back everything it had:

- `name` under `mcpRequest` becomes empty.
- `roots` is dropped. `getMcpRequest` in `insomnia-v5.ts` does not read it, nor some other fields such as `sslValidation`.

In a Git project this means a file written by a colleague loses these parts once Restless saves it. Not new: the import code is the same in 0.2.8.

An MCP client file without an `environments` section still cannot be exported at all ("Base environment not found"), so edits to it are not saved. That limit was removed for collections and design documents in ticket 29. It was kept here on purpose, so that these files are not rewritten with the loss above. Remove it once the loss is fixed.

## Done when

An MCP client file keeps every field through an import and an export, with and without environments, and a test covers it.
