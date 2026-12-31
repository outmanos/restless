---
id: 23
title: Replace packages with no in-range security fix
status: open
area: security
platform: all
opened: 2026-12-31
priority: high
---

`npm audit --omit=dev` still lists 23 packages after ticket 6 (1 critical, 13 high, 8 moderate, 1 low). Each needs a major upgrade or a replacement, or has no fix yet. What is known about each:

- **isomorphic-git 1.25.7 (high).** A hostile repository can write outside its folder on clone. `sync/git/fs-client.ts` already refuses such paths, so this is a second line of defence. Pinned since 2024, and the fix is 1.47.3: upgrade alone and test clone, pull, merge and push. Do this one first.
- **decompress 4.2.1 (critical, no fix).** Can write outside the folder when extracting. We only read a Postman export in memory and never write its files, so that part is not reachable. It looks abandoned, so replace it with a maintained zip reader.
- **zod 3 (high).** Can use too much memory on oversized input. The fix is in version 4, a migration across the data models. Upstream still uses 3 for them.
- **cheerio, jshint, and the css-select, htmlparser2, domutils and parse5 they bring (high).** Slow or crashing on hostile documents. Scripts can load cheerio, and jshint checks script code in the editor.
- **tar 7 (high).** Used only to build and install native modules, not by the app's own code. Version 8 needs an override.
- **mocha, glob, minimatch, diff, semver, postcss-selector-parser and what depends on them (moderate or low, one high through jshint or mocha).** Slow on hostile patterns, which we do not take from outside as far as is known.

"Not reachable" above comes from reading our own calls, not from a security test.

## Done when

`npm audit --omit=dev` lists nothing high or critical, or each one left has a reason here, and lint, type-check, tests and the app build pass.
