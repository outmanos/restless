---
id: 35
title: Text typed just before closing is lost
status: open
area: desktop
platform: all
opened: 2027-01-01
priority: later
---

Text typed less than about 0.1 seconds before closing the window or quitting is not saved. The editors wait 100 ms after the last key (`DEBOUNCE_MILLIS`) before they save, and closing does not wait for that.

Measured on Linux with the address bar, also in 0.2.9: nothing saved at 0 and 30 ms, everything at 250 ms and later. Saved files are never damaged.

## Done when

Closing or quitting saves what is still waiting in the editors first, with an app test that types and closes at once.
