---
id: 31
title: Network folders cannot be added under Access
status: open
area: desktop
platform: windows
opened: 2026-12-31
priority: medium
---

Preferences → Security → Access refuses a network folder such as `\\server\share` and asks 'Did you mean "/server/share"?', which is wrong.

- `normalizeFolderPath` in `ui/components/settings/folder-path.ts` only knows drive letters and `/`, not network (UNC) paths.
- Found by running the function on Windows. Not tried by hand in the app.
- Not new: the file is the same in 0.2.8.

## Done when

A network folder can be added and gives access to the files in it, with a test for the path.
