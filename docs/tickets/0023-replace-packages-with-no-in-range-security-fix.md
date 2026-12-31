---
id: 23
title: Replace packages with no in-range security fix
status: open
area: security
platform: all
opened: 2026-12-31
priority: high
---

`npm audit --omit=dev` listed 23 packages after ticket 6. Only 12 have a flaw of their own, the other 11 depend on them. `isomorphic-git` is done (see below), which leaves 22: 1 critical, 12 high, 8 moderate, 1 low.

Each replacement below was tried on 2026-12-31 in a throwaway copy, with an audit and a short check that it loads and behaves the same. None has been through the app's own tests yet. "Risk" is the risk of making the change.

| Package | What it does here | Best option | Risk |
|---|---|---|---|
| decompress (critical, no fix, last release 2020) | Reads Postman export zips, in memory only | Replace with `fflate`: no dependencies, about 10 lines to change. Add a size limit against zip bombs | Low |
| @tailwindcss/typography, postcss-selector-parser | Nothing. No `prose` class is used anywhere | Remove | Very low |
| zod 3 (high) | Checks stored data and MCP | Upgrade to 4.6.7. The models already import `zod/v4`, so this is not the migration this ticket used to claim. Only `main/mcp/types.ts` imports plain `zod`, for a type | Low |
| semver | Compares versions in the updater | Override to 7.8.6 | Low |
| mocha, diff | Runs the unit tests people write in the app. Git diffs use only `diffLines`, which is not affected | mocha 12, diff 9 | Medium: people's test suites run on it |
| minimatch, glob | Finds route files at build time, mocha's own command line, libcurl's install | Override to minimatch 11 and glob 15 | Low |
| tar (high) | Unpacks libcurl and Node headers at install time, not in the app | Override to 8.2.3. Packing and unpacking work, a full libcurl rebuild was not tried | Low to medium |
| jshint, with old htmlparser2 and minimatch | Checks scripts in the editor. The flawed parts belong to its command line, which we never load | Override those two now. Later replace jshint, last released in 2022, with a maintained parser such as acorn | Low now, medium later |
| parse5, css-what | Used by cheerio | Override to parse5 8 and css-what 8. 15 comparisons gave the same results as today | Low |
| domutils (high), with cheerio, cheerio-select, css-select, htmlparser2 | Used by cheerio, which scripts can load with `require('cheerio')` | Wait for a cheerio release. Do not force domutils 4: the audit goes clean but every selector breaks | High |

With all of it done, only the domutils group of 5 would be left. It can freeze or crash a script that parses a hostile page, not write files or run code. No other library offers cheerio's interface, and people's scripts depend on it.

Development tools add 17 more. Updating vitest to 5 clears both critical ones, and oidc-provider 9 clears two low ones. They run on developers' machines only.

## Replacing Git with the system's own

Considered for `isomorphic-git`, and not advised now. Projects that are not in a folder keep their files in the database, and the library reads them through our own file layer, which the `git` program cannot do. It would also make Git a requirement on Windows. Ticket 18 can still use the system's Git for sign-in, and ticket 25 (Tauri) would reopen the choice with a Rust library.

## Done: isomorphic-git 1.25.7 to 1.47.3

The old version let a hostile repository write into `.git` when cloned, on every system. That can plant a hook, which `git` runs later. Our own guard only stopped writes outside the folder. The new version refuses those names. `git-vcs-remote.test.ts` covers this, and clone, pull, merge, conflict and push, against a real Git server.

## Order

1. decompress, typography, zod, semver.
2. The overrides for minimatch, glob, parse5, css-what, jshint and tar, with a clean install and libcurl rebuild on all three systems.
3. mocha 12, then vitest 5.
4. cheerio, once it supports domutils 4.

## Done when

`npm audit --omit=dev` lists nothing high or critical except what has a reason here, and lint, type-check, tests and the app build pass.
