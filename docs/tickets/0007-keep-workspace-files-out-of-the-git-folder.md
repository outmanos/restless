---
id: 7
title: Keep workspace files out of the .git folder
status: done
area: security
platform: all
opened: 2026-12-31
priority: high
unconfirmed:
  - windows: a workspace cannot be saved in .git. or .git::$INDEX_ALLOCATION
closed: 2026-12-31
---

Nothing here stops a collection in a Git project from being saved inside `.git`, for example in `.git/hooks`. The folder picker lists `.git` too, and walks its object store, which is slow in a big repository.

Upstream adds `isSafeRepoFolderPath`, checks it at every place a workspace file is written, and hides `.git` from the picker. It also covers Windows spellings of the name, such as a trailing dot. One conflict here, in the new workspace route.

Upstream commits (Kong/insomnia), in order: 5b3135559. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

Upstream's `repo-folder-path` and `repo-file-watcher` tests pass, and `.git` is not offered as a folder.

## Done

Upstream's guard is in. The Git migration also writes workspace files and upstream had missed it, so it has the same guard and a test, which fails without it.

A Windows check of 0.2.9 showed that `GIT~1`, the short name Windows gives `.git`, still got past the guard. It is refused now too.
