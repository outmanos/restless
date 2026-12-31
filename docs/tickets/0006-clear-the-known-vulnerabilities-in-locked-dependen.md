---
id: 6
title: Clear the known vulnerabilities in locked dependencies
status: open
area: security
platform: all
opened: 2026-12-31
priority: high
---

`npm audit --omit=dev` on 2026-12-31 lists 6 packages: cross-spawn (critical, Windows command injection), tar and zod (high), glob, minimatch and semver (moderate). Whether each one is reachable in the app was not checked.

Upstream's lockfile changes do not apply here, so update our own lockfile. Upstream moved cross-spawn to 7.1.0, which the audit still lists as affected, so taking its change is not enough. The first fixed releases of cross-spawn, tar and zod are newer majors than some dependents ask for, so expect overrides and testing. Upstream also moved hono to 4.13.28 (4.13.13 here) and upgrades `libssl3t64` in the CLI Docker image, which ours does not.

Upstream commits (Kong/insomnia), in order: a63707632, 6148595a6, c0687e931, e30387ebe, da093883c. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

`npm audit --omit=dev` reports nothing high or critical, or each one left has a written reason, and the build and tests pass.
