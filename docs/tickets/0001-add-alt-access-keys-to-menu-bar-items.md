---
id: 1
title: Add Alt access keys to menu bar items
status: open
area: menu
platform: windows
opened: 2026-12-11
priority: high
unconfirmed:
  - windows: verify Alt+letter opens each top-level menu in the packaged build.
---

The menu bar should behave like a native Windows menu bar. Alt should focus it and each top-level menu should expose a stable access key, for example Alt+F opens File and Alt+E opens Edit.

A candidate implementation exists on develop in commits dadeff336 and 7a686be87. Keep this ticket open until every menu is checked and the access keys remain clear when labels change.

Checked on Windows with the installed 0.2.9 and real key presses: Alt focuses File, and Alt+F, E, V and H open the right menus. Still open: the access letters are not underlined or shown anywhere.

## Done when

Alt focuses the menu bar, every top-level menu opens with its displayed Alt access key, and opening one menu by mouse or keyboard behaves consistently.
