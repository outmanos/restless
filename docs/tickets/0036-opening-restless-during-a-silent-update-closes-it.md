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

## Done when

Opening Restless during the install does not end in a vanished window: it waits for the install, or the new version opens afterwards.
