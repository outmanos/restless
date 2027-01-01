---
id: 34
title: Blank window when started behind another window
status: open
area: desktop
platform: windows
opened: 2027-01-01
priority: high
---

If Restless opens while another window fully covers it, its page is never drawn: an empty dark window with only its minimize, maximize and close buttons. Bringing it to the front does not help, minimizing and restoring does. It can happen when the app starts in the background, such as after the Finish button of an update.

- Windows, started covered: blank 6 of 6 times on 0.2.9 and 4 of 4 on a later build. Not checked on 0.2.8.
- The log shows a normal start with no errors.
- Started with `--disable-features=CalculateNativeWinOcclusion`, 3 of 3 covered starts drew normally. A small sample.
- Another option: create the window with `show: false` and show it on `ready-to-show`.

## Done when

Restless draws its page when it starts covered by another window, tested on Windows at least 10 times.
