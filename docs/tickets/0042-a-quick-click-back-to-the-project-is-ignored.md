---
id: 42
title: A quick click back to the project is ignored
status: open
area: desktop
platform: all
opened: 2027-01-01
priority: later
---

On a project's page, click a collection in the sidebar, then the project again before the collection has opened. The collection still opens, and the project is folded or unfolded instead.

`onPress` in `project-navigation-sidebar.tsx` compares with the page that is shown, not the one being opened, so the click counts as one on the current project. It takes about 0.3 seconds on a busy computer, and nothing is lost: a second click works.

The same in 0.2.9. Found because the app test `home-collection.test.ts` failed on a busy computer. The test now waits for the collection.

## Done when

The last click wins, for projects and collections, with an app test.
