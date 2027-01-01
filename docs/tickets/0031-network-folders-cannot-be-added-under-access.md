---
id: 31
title: Network folders cannot be added under Access
status: done
area: desktop
platform: windows
opened: 2026-12-31
priority: medium
closed: 2027-01-01
---

Preferences → Security → Access refuses a network folder such as `\\server\share` and asks 'Did you mean "/server/share"?', which is wrong.

- `normalizeFolderPath` in `ui/components/settings/folder-path.ts` only knows drive letters and `/`, not network (UNC) paths.
- Found by running the function on Windows. Not tried by hand in the app.
- Not new: the file is the same in 0.2.8.

Fixed: `\\server\share` and folders in it can be added, and files in them can be read. Allowed network folders are no longer looked up for local files, because an unreachable server took 11 seconds to answer.

Tested on Windows in the packaged app with a share on the same PC. Not tested: a second computer, a NAS, or a share that asks for a password.

## Done when

A network folder can be added and gives access to the files in it, with a test for the path.
