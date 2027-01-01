---
id: 37
title: Plugins stop in the older of two windows
status: open
area: plugins
platform: all
opened: 2027-01-01
priority: later
---

With two windows open, plugin calls from the older one are refused ("sender is not the main app window"), because `handleFromMainWindow` in `main/plugin-window.ts` only accepts the newest window. Once the newer one is closed, the older one works again (fixed in ticket 32). Confirmed on Windows, and the code is the same on every system.

## Done when

Plugins work in every open app window, hidden windows and other senders are still refused, and an app test covers two open windows.
