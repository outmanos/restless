---
id: 34
title: Blank window when started with the display off
status: done
area: desktop
platform: windows
opened: 2027-01-01
priority: later
closed: 2027-01-01
---

If Restless starts on Windows while the display is switched off and another window covers it, its page is not drawn. It is drawn within seconds once the display wakes (4 of 4), so a person would not see it. Display on and covered: always drawn.

The blank window seen after the update to 0.2.9 was the same: Windows' System log (Kernel-Power, event 566) shows the display off from 23:01 to 23:46 on 2026-12-31, and the window was blank at about 23:42. No blank window is known with the display on.

## Tried, not used

Turning off Chromium's `CalculateNativeWinOcclusion` on Windows at startup (`app.commandLine.appendSwitch('disable-features', ...)` in `entry.main.ts`) works: drawn 12 of 12 times instead of 0 of 6. It also keeps the app drawing while it is covered, for every user, to cure something nobody sees. Use it if the blank window turns up with the display on.

## Done when

Every blank window seen is explained. Open a new ticket if one turns up with the display on.
