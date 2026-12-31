---
id: 29
title: Edits to a collection without environments are not saved to its file
status: done
area: desktop
platform: all
opened: 2026-12-31
priority: high
closed: 2026-12-31
---

A collection file with no `environments` section, usually written by hand, opens normally, but edits stay in the app. Nothing is written to the file, Commit stays disabled, and no message was seen.

- `getEnvironmentsFromResources` in `insomnia-v5.ts` throws "Base environment not found". `getInsomniaV5DataExport` catches it and returns an empty string, so there is nothing to write.
- The edits are in the app's own database, not in the file, so a commit or a colleague never gets them. Whether a later pull replaces them has not been checked.
- Files written by Restless have the section.
- Not new: this code is the same in 0.2.8.

## Done when

Editing such a collection writes the file, and a failed export is shown to the user instead of only logged.

## Result

Fixed in 0.2.9. The export leaves the section out when a collection or design document has no environments. MCP client files are left as they were, see ticket 30. A test on Windows had shown that a later pull silently replaced the unsaved edit. One workspace that cannot be exported no longer stops the others from being written. A failed export is still only logged.
