---
id: 6
title: Clear the known vulnerabilities in locked dependencies
status: done
area: security
platform: all
opened: 2026-12-31
priority: high
closed: 2026-12-31
---

`npm audit --omit=dev` on 2026-12-31 lists 38 packages, 3 of them critical: cross-spawn (Windows command injection), vite and decompress. (This ticket first said 6; that count missed the workspaces.) Whether each one is reachable in the app was not checked.

Upstream's lockfile changes do not apply here, so update our own lockfile. Upstream moved cross-spawn to 7.1.0, which the audit still lists as affected, so taking its change is not enough. cross-spawn 7.1.2 has the fix within range; tar and zod need newer majors. Upstream also moved hono to 4.13.28 (4.13.13 here) and upgrades `libssl3t64` in the CLI Docker image, which ours does not.

Upstream commits (Kong/insomnia), in order: a63707632, 6148595a6, c0687e931, e30387ebe, da093883c. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

`npm audit --omit=dev` reports nothing high or critical, or each one left has a written reason, and the build and tests pass.

## Done

Updated by name, within range: cross-spawn, vite, dompurify, node-forge, ws, js-yaml, papaparse, engine.io, React Router and others. 38 packages went down to 23, and the two critical ones with a fix are gone. The reasons for those left are in ticket 23. The Docker image now installs the current `libssl3t64`; it was not built here. From now on this work is ticket 24.
