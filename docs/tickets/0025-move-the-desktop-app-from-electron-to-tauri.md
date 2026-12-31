---
id: 25
title: Move the desktop app from Electron to Tauri
status: open
area: desktop
platform: all
opened: 2026-12-31
priority: medium
---

Replace Electron with Tauri 2, so the app no longer ships its own Chromium and Node. The goals are a smaller download, less memory, faster start, and no more Chromium updates to chase. The installed Linux build is 678 MB today.

This is a port, not a package swap. As of 2026-12-31:

- About 50 files import `electron`, 36 of them in `src/main`.
- About 230 IPC handlers sit behind `window.main`, which 156 files use.
- The main process is Node code: `node-libcurl`, gRPC, NeDB, `isomorphic-git`, MCP, importers and linting. Tauri's backend is Rust and has no Node.
- Scripts and plugins each run in a hidden Electron window with a Node bridge. Plugins are npm packages that expect Node.
- The response preview uses Electron's `<webview>`, which Tauri does not have.

## Decide first

- **The Node code.** Keep it as a bundled Node process (a Tauri sidecar) and port parts to Rust over time, or rewrite it all. The sidecar is much less work and keeps plugins and `rl` sharing code, but saves less space. Suggested: start with the sidecar.
- **Plugins and scripts.** They must keep working, or this breaks people's setups. Decide where they run. See ticket 21 on the QuickJS sandbox.
- **Web engine differences.** Tauri uses WebView2 on Windows, WKWebView on macOS and WebKitGTK on Linux, so the interface has to be tested on three engines. Linux is the main worry: check CodeMirror, large responses, drag and drop, and speed.

## Steps

1. Prototype on Linux: open the current interface in Tauri, talk to a Node sidecar, send one request and show the response. Measure size, memory and start time against Electron. Stop here if the gain is small or WebKitGTK is not good enough.
2. Put everything `window.main` offers behind one interface with no Electron types in it. This is useful even if we stop, and can land in `develop` in parts.
3. Move the main process code into the sidecar, one area at a time, with both shells building.
4. Replace the Electron-only parts: windows and title bar, menus, dialogs, clipboard, `safeStorage` (affects ticket 22), the `restless://` scheme, OAuth sign-in windows, cookies and sessions, the response preview.
5. Port the app tests. Playwright drives them through Electron, so 80 or so test files need another way to drive the app. Check what Tauri offers on macOS before relying on it.
6. Replace electron-builder and the updater. Installed Electron versions must be able to update to the Tauri one, and data must stay where it is.
7. Remove Electron.

## Costs to accept

Upstream stays on Electron, so changes to its main process stop applying cleanly and need porting by hand. Do the large upstream picks first.

## Done when

The app builds and updates itself on Linux, Windows and macOS without Electron, existing data and plugins work unchanged, the app tests pass on all three, and size, memory and start time are better than the last Electron release, with the numbers recorded here.
