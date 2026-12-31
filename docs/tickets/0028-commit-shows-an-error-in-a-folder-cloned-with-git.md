---
id: 28
title: Commit shows an error in a folder cloned with git
status: done
area: desktop
platform: all
opened: 2026-12-31
priority: medium
closed: 2026-12-31
---

A small repository cloned with normal `git` and opened with "Open local folder" shows an error on commit, and the dialog stays open, although the commit is made.

- Windows: `EPERM: operation not permitted, open '...\.git\objects\pack\pack-....pack'`. On Linux the same fetch fails with `EACCES`.
- `git` makes pack files read-only. `GitVCS.log()` fetches with `depth: 35`, the server returns the same pack, and isomorphic-git writes over the existing file.
- It needs the server to return an identical pack, so it mostly affects small repositories. Committing in a repository that Restless cloned itself works.
- Not new: the fetch fails the same way with isomorphic-git 1.25.7 (Restless 0.2.8) and 1.47.3.

## Done when

Committing in such a folder closes the dialog without an error, and a test in `git-vcs-remote.test.ts` covers a clone made by `git` with a kept pack (`-c fetch.unpackLimit=1`).

## Result

Fixed in 0.2.9. The file client keeps a read-only pack or index that already exists under the same name. The same error also stopped every push from such a folder, because `canPush()` calls `log()`.
