---
id: 8
title: Do not treat other YAML files as collections in Git conflicts
status: done
area: sync
platform: all
opened: 2026-12-31
priority: high
closed: 2026-12-31
---

On pull, a conflict in any `.yaml` file goes to the merge window, so a conflict in a GitHub workflow or a Helm file fails validation and blocks the pull.

Upstream looks at the file's `type` instead, takes the remote version of files that are not collections, and lists them in a notice. It also fixes the fallback merge, which treated files only changed locally as conflicts and could replace or drop them. The main commit applies cleanly; the small layout fix after it needs that one first.

Check the choice to take the remote version against our rule that data stays the user's.

Upstream commits (Kong/insomnia), in order: 8b8c2f53a, 1302394be. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Upstream's `git-vcs` tests pass, and a pull with a conflicting workflow file completes without losing a local-only change.

## Done

Conflicts in other YAML files take the remote version, and a notice lists them; the local version stays in the previous commit. Files only one side changed are no longer touched. Upstream's tests pass. The Git smoke tests pass against the production build on Linux; none of them covers the notice itself.
