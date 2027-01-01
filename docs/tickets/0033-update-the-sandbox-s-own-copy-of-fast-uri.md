---
id: 33
title: Update the sandbox's own copy of fast-uri
status: done
area: security
platform: all
opened: 2026-12-31
priority: high
closed: 2027-01-01
---

The template-tag sandbox bundles its own ajv 8.18.0 with fast-uri 3.1.3, from `packages/insomnia/src/templating/sandbox/vendored/pkg`. GitHub lists 12 warnings for that copy, 7 of them high, all fixed in fast-uri 3.1.9. `npm audit` at the root does not see it, because it is not a workspace. The app's main copy is already 3.1.9.

- It ships in the app. It is the same in 0.2.8 and 0.2.9.
- The warnings are about web addresses being read as a different host. From the code, ajv uses fast-uri only to resolve `$id` and `$ref` names inside a schema, so the practical risk looks low. Not tested.
- Upgrade with `npm run sandbox:vendored:upgrade -w restless -- ajv@<version>`, never by hand. Its ajv must not be newer than the app's own. Check that fast-uri really moved.

## Done when

`npm audit` in `vendored/pkg` lists nothing, the bundle is regenerated, and the vendored regression tests, unit tests and app build pass.

## Result

ajv is 8.20.0 and fast-uri 3.1.9, the same versions as in the app. The upgrade script alone left fast-uri at 3.1.3, so `npm update fast-uri` in `vendored/pkg` and `npm run sandbox:vendored:generate -w restless` were needed after it. `npm audit` there lists nothing.
