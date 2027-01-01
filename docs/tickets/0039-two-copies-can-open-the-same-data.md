---
id: 39
title: Two copies can open the same data
status: done
area: desktop
platform: all
opened: 2027-01-01
priority: high
closed: 2027-01-01
---

In 0.2.9 a second copy opens the data files before it asks for the single-instance lock, so it also does so when it is then turned away. Started at almost the same moment, both copies can keep running.

- Seen on Windows: two starts 30 ms apart left both copies running, with 39 "ENOENT ... rename insomnia.*.db~" errors. One of six tries went wrong. No records were lost, but both copies rewrite the same files.
- Not new: the order is the same in 0.2.9.

- Seen on Linux too: at 30 ms the second copy failed while opening the data and kept running without a window.

Fixed on develop: the lock is asked for first, before logs and data. Links that arrive during startup wait until the window can open them. The lock is kept until the process has ended, because Chromium still has files open until then. Only the Linux updater gives it up earlier, because it starts the new version before the old one is gone. Linux and Windows pass: pairs 0-800 ms apart always leave one copy, and closing and reopening worked 20 of 20 times on Linux and 40 of 40 on Windows.

## Done when

The second copy exits before it opens any data, whatever the gap between the two starts. A link or folder it was opened with still reaches the first copy, also while that one is starting. An app test covers it.
