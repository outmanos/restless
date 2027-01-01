---
id: 2
title: Suppress the update prompt when Restless was not running
status: done
area: updates
platform: all
opened: 2026-12-11
priority: high
closed: 2026-12-31
---

After an update was downloaded while Restless was not running, the next launch could show a prompt saying a new version was downloaded and asking the user to restart. That is misleading because no running instance needed restarting.

A candidate fix exists on develop in commit dadeff336. Keep this ticket open until the packaged build is verified.

## Done when

An update downloaded outside a running Restless session does not produce a Restart prompt. A genuinely running instance still gets the expected restart path.

## Result

Checked on Windows with 0.2.9 and a local test feed: no prompt on any start, also with an update already downloaded, and none while minimized or in the background. One prompt with the window in front.
