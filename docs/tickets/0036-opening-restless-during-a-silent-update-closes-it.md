---
id: 36
title: Opening Restless during a silent update closes it again
status: open
area: updates
platform: windows
opened: 2027-01-01
priority: medium
---

When an update waits and the user closes Restless, Windows installs it silently in about 15 seconds. Opening Restless in that time starts the old version, and the installer closes it about 4 seconds later. Nothing reopens by itself, so the app seems to vanish.

- Seen once on Windows, 2 seconds after closing with X. The update was installed and no stored data was lost. Text typed in those seconds could be lost, not tested.
- From the code, quitting with Ctrl+Q has the same gap. Since ticket 32 closing with X installs too, so more people can meet it.

Fixed on develop, for updates that start from a version with this change: the old version closes at once and leaves a request, and the installer opens the new version when it is done (`main/update-step-aside.ts`, `scripts/nsisInstall.nsh`). In 18 real silent updates on Windows it opened once, 12 to 16 seconds later, and never by itself. The final installer passed four more runs, among them nine tries to open it during one install. Still to check: the Restart button, and an install for all users.

Known limits:

- For about 5 seconds the program files are being replaced. Opened then, Restless does not start and does not come back by itself.
- If another account approves the administrator prompt, the request is not found and nothing opens by itself.

## Done when

Opening Restless during the install does not end in a vanished window: it waits for the install, or the new version opens afterwards.
