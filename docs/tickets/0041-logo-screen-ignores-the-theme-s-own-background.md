---
id: 41
title: Logo screen ignores the theme's own background
status: open
area: theme
platform: all
opened: 2027-01-01
priority: later
---

The window now starts in the saved theme's background (ticket 38), but the logo screen after it is drawn before our script runs. It uses the default dark or white background for 0.1 to 0.8 seconds, then changes to the theme's own.

Seen with gruvbox-dark, solarized-light, one-light and the default dark theme, on Windows and Linux. The steps are small: light stays light, dark stays dark.

## Done when

The background does not change between the window's first frame and the loaded app, in a built-in theme and one from a plugin.
