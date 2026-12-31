---
id: 14
title: Say why code generation failed
status: open
area: requests
platform: all
opened: 2026-12-31
priority: medium
---

When a request is not valid, for example with an empty URL, Generate Code shows an empty editor and no reason. Upstream names the wrong field. Two files conflict.

Upstream commits (Kong/insomnia), in order: 249d60d0a. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Generate Code on a request with no URL says the URL is the problem.
