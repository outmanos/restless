---
id: 27
title: Small display flaws seen in 0.2.9
status: open
area: desktop
platform: all
opened: 2026-12-31
priority: later
---

Seen while using the installed 0.2.9 on Linux. No data is lost in any of them.

- **Git menu, "Commit" greyed out.** After a commit and a pull, the first time the menu is opened following a new change, "Commit" is still disabled, and it stays so while the menu is open. Closing and opening it again fixes it. Same in 0.2.8.
- **Tab keeps the old name.** When a pull renames the open request, the sidebar and the path above the request change, but the tab does not. The tab code has not changed since 0.2.8.
- **Theme previews.** With a dark theme on, the previews of Designer Light, Simple Light and Purple are dark. They are right with a light theme on, and the themes themselves work. Same in 0.2.8.
- **Notification time.** Shown as "18:41:14 PM": a 24-hour time with PM.

## Done when

"Commit" is right the first time the menu opens, a tab follows its request's name after a pull, each preview shows its own theme's colours, and the time has one format.
