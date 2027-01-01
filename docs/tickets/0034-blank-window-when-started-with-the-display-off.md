---
id: 34
title: Blank window when started with the display off
status: open
area: desktop
platform: windows
opened: 2027-01-01
priority: later
---

If Restless starts on Windows while the display is switched off and another window covers it, its page is not drawn. It is drawn within seconds once the display wakes (4 of 4), so a person would not see it. Display on and covered: always drawn.

Still unexplained: after one update to 0.2.9 the window stayed empty and dark for about 3 minutes, until it was minimized and restored. Nobody knows whether the display was on then. It did not come back in 16 more starts.

## Tried, not used

Turning off Chromium's `CalculateNativeWinOcclusion` on Windows at startup (`app.commandLine.appendSwitch('disable-features', ...)` in `entry.main.ts`) works: drawn 12 of 12 times instead of 0 of 6. It also keeps the app drawing while it is covered, for every user, to cure something nobody sees. Use it if the blank window turns up with the display on.

## Done when

Someone sees a blank window with the display on and it is fixed, or nobody has reported one after the next two releases.
