---
id: 18
title: Git: new folders and system credentials
status: open
area: sync
platform: all
opened: 2026-12-31
priority: medium
unconfirmed:
  - windows: sign in through Git Credential Manager
---

Two useful upstream series: making a folder while adding a collection to a repository, and signing in through the system's Git credential helper with clear errors. The second fits our no-vendor-service rule well. Take only the parts that do not depend on Kong's sign-in.

Do the `.git` folder guard first; the folder work builds on it.

Upstream commits (Kong/insomnia), in order: 48ca47a63, 85dee81fc, 1d7abccfe, 838fddb62, 3f1534699, 1a93d325a. Review: [2026-12-31](../upstream/2026-12-31.md).

Checked on Windows with 0.2.9: pulling with a login saved in Git Credential Manager works. Without one, opening the project was enough to open a sign-in window. `native.ts` runs `git credential fill` with nothing to stop prompts. For background calls, `GCM_INTERACTIVE=never` and `GIT_TERMINAL_PROMPT=0` should do that.

## Done when

A collection can be saved in a new folder, a private repository can be pulled with the system credential helper, and a background fetch never opens a sign-in window.
