---
id: 24
title: Update packages and clear security warnings
status: continuous
area: security
platform: all
opened: 2026-12-31
priority: high
when: before every big merge, and before each release
last: 2027-01-01
---

The JavaScript ecosystem has new security warnings every week, and the app ships hundreds of packages. On 2026-12-31, 38 of them had known vulnerabilities, two of them critical and fixable without a major upgrade.

## Each time

1. Run `npm audit --omit=dev` at the repository root, and `npm outdated`. Running it on a copy of the root files alone misses the workspaces and undercounts. Run `npm audit` in `packages/insomnia/src/templating/sandbox/vendored/pkg` too: the sandbox has its own copies, which the root audit does not see (ticket 33).
2. Update by name: `npm update <package> ...`. Do not use `npm audit fix`: on 2026-12-31 it downgraded electron-updater to a version that leaks credentials.
3. Read the lockfile difference. Nothing should go down a version, and nothing unknown should appear.
4. Do not take a release that is only a few days old unless it fixes a security problem. Hijacked packages are usually found within days.
5. Before adding a package to `allowScripts`, read its install script.
6. Move the React Router packages together, at the same version. After an Electron or node-libcurl update, check that the app starts and sends a request.
7. Put major upgrades, and packages with no fix, in a ticket of their own. Ticket 23 has the current ones.
8. Look for newer security commits upstream, starting from the last review in `docs/upstream/`.
9. Run `npm ci`, lint, type-check, all tests, `npm run app-build` and the `rl` build.
10. Record it with `tools/tickets.py ran 24 "..."`: what was updated and what is left.

## Runs

- 2027-01-01: Before 0.2.10: updated the script sandbox's own ajv and fast-uri, its audit now lists nothing. The root audit is unchanged, the same 16 as for 0.2.9 (1 low, 4 moderate, 11 high), all in ticket 23. No newer upstream commits.
- 2026-12-31: Before 0.2.9: replaced decompress and the Tailwind typography plugin, updated isomorphic-git, zod and semver. 16 vulnerabilities (1 low, 4 moderate, 11 high) left in what we ship; the rest and the order to do them are in ticket 23. No newer upstream commits.
- 2026-12-31: 38 affected packages down to 23. Updated cross-spawn, vite, dompurify, node-forge, ws, js-yaml, React Router and others within range, and jsonpath-plus to 11. The rest are in ticket 23.
