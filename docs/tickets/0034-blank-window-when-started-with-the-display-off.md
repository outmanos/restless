---
id: 34
title: Blank window when started with the display off
status: open
area: desktop
platform: windows
opened: 2027-01-01
priority: medium
---

If Restless starts on Windows while the display is switched off and another window covers it, its page is never drawn: an empty dark window with only its minimize, maximize and close buttons. Bringing it to the front does not help, minimizing and restoring does.

- Display off and covered: blank in all 4 runs that count. Display on and covered: drawn normally in all 4. Earlier runs seemed to show that being covered is enough, but the display had switched itself off during them.
- The blank window after the update to 0.2.9 fits this, but nobody knows whether the display was off then.
- The log shows a normal start with no errors. Not checked on 0.2.8.
- Fix being tested: turn off Chromium's `CalculateNativeWinOcclusion` on Windows, in `entry.main.ts`.

## Done when

Restless draws its page when it starts covered with the display off, tested on Windows at least 10 times, and uses hardly any processor time while covered.
