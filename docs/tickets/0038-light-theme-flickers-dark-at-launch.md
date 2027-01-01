---
id: 38
title: Light theme flickers dark at launch
status: done
area: theme
platform: windows
opened: 2027-01-01
priority: later
closed: 2027-01-01
---

With a light theme saved, the window on Windows starts white for about 0.1 seconds, turns dark for about 0.14 seconds, then shows the light page. Seen in one filmed start of 0.2.9.

`createWindow` in `main/window-utils.ts` always uses a dark `backgroundColor` and dark title bar colors, whatever theme is saved. Dark themes show no white in 20 filmed starts.

Fixed: each start uses the background, title bar and button colors the theme saved last time, kept apart for light and dark, or safe defaults. Filmed on Windows (10 starts) and Linux (6 starts): light and dark themes start in their own colors, where 0.2.9 showed a dark window first with a light theme. Not tested: following a light system on Windows. The logo screen is ticket 41.

## Done when

The window starts in the saved theme's own colors, for a light and a dark theme, filmed on Windows and Linux.
