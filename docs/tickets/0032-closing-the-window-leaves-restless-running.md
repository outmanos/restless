---
id: 32
title: Closing the window leaves Restless running
status: done
area: desktop
platform: all
opened: 2026-12-31
priority: high
closed: 2027-01-01
---

Closing the main window with X does not end the app. Seen on Windows (0.2.8 and 0.2.9) and Linux (0.2.9): the process is still there more than 10 seconds later. Starting Restless again shows the window as normal, so it is easy to miss.

- The hidden plugin window stays open, so `window-all-closed` never fires and `app.quit()` in `entry.main.ts` never runs. The handlers that close gRPC, WebSocket and other connections wait for the same event.
- A downloaded update does not install after closing with X. Tested on Windows with the real update from 0.2.8 to 0.2.9: 0.2.8 was still running a minute later, and opening it again showed 0.2.8. A real quit (Ctrl+Q) then installed the update, so it is delayed, not lost.
- Suggestion: when the last main window closes and it is not a Mac, call `destroyPluginWindow()`. "New Window" can open more than one, so check for others first.

## Done when

On Windows and Linux, closing the last window ends the process, closing one of two windows does not, and a downloaded update installs after closing with X. On a Mac the app stays open as before.

## Result

Closing the last window now closes the hidden ones too, half a second later so that a last edit is still saved. Covered by `close-window.test.ts`.

- Linux: ends in about 0.6 seconds, and opens again when started right after.
- Windows: ends in under a second, also with a request running or a sign-in window open. Started again 55 times within 2 seconds, it always opened. A waiting update installed after X in 2 of 2 tries, with no data lost.
- Follow-ups: tickets 36 and 37.
