---
id: 17
title: OpenAPI 3.2, webhooks and a maintained parser
status: open
area: collections
platform: all
opened: 2026-12-31
priority: medium
---

Upstream replaced swagger-parser with `@scalar/openapi-parser`, then added OpenAPI 3.2 methods, webhooks and server-sent events to the importer and the design view, updated Spectral, and added View Spec to a request's menu.

The new parser downloads public remote `$ref`s. That is a network call the user did not ask for, so it must be off or ask first.

Upstream commits (Kong/insomnia), in order: 63039c702, 45d195232, 714c0499a, 43a6bf551, 461376856. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

OpenAPI 3.2 and webhook-only files import, and opening a spec makes no network call unless the user allows it.
