---
id: 19
title: MCP: calls view, headers and copy as cURL
status: open
area: requests
platform: all
opened: 2026-12-31
priority: medium
---

Pairs each MCP request with its response, shows the HTTP headers, copies a call as cURL and imports `mcp.json`. Applies cleanly even though it touches 16 files.

Upstream commits (Kong/insomnia), in order: d1bbd9e6c. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Against a local MCP server, a call and its error show as pairs, and the copied cURL command works.
