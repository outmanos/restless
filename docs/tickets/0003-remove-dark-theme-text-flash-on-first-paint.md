---
id: 3
title: Remove dark-theme text flash on first paint
status: open
area: theme
platform: all
opened: 2026-12-11
priority: high
unconfirmed:
  - windows: verify dark-theme first paint after an update.
---

When Restless starts after an update in dark theme, black text appears over the dark background for a split second before the styles apply. The initial paint should use dark-safe fallback colors and then hand off to the stored theme without a flash.

A candidate fix exists on develop in commit dadeff336. Keep this ticket open until the packaged build is verified.

## Done when

The first frame after launch uses readable dark-theme colors and no light or black text flash is visible before the theme settles.
