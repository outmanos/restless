---
id: 26
title: Clicks right after a change can be lost
status: open
area: requests
platform: all
opened: 2026-12-31
priority: medium
---

Two old bugs, both in 0.2.8 too, found while repairing the app tests for 0.2.9.

**Skip in the collection runner can be ignored.** Pressing Skip while a request is still being prepared (variables, scripts) marks it "Skipped", but it is then sent anyway and the run waits for it to finish. `cancelRequestById` only knows requests that are already on the wire (`network/cancellation.renderer.ts`, `ui/runner-execution-store.ts`). By the same code, "Cancel all" should have the same gap; that is not tested.

**A Send can do nothing.** Right after a failed send, opening another request and pressing Send at once left the pane empty in 3 of 5 tries. After waiting 0.3 seconds or more it worked in 10 of 10, and a second press always worked. The cause is not known.

The tests `runner.test.ts` (skips the in-flight request) and `template-tags-interactions.test.ts` (`openRequest`) wait around these. Remove the waits when fixing them.

## Done when

Skip and "Cancel all" stop a request at any point, including before it is sent, a Send right after switching requests always sends, and both tests pass without their waits.
