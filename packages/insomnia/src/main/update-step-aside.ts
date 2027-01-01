import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { app } from 'electron';

// Quitting with a downloaded update installs it silently. The installer closes Restless if it is opened again
// meanwhile, and would not open the new version. So the old version steps aside and leaves a request, which
// scripts/nsisInstall.nsh reads once the new version is in place.
//
// Any problem here must end in starting as usual.

const MARKER_FILE = 'silent-install.json';
// Also named in scripts/nsisInstall.nsh.
const REQUEST_FILE = 'reopen-requested';
const MAX_MARKER_AGE_MS = 5 * 60 * 1000;

// The folder electron-updater keeps its downloads in.
const getUpdaterFolder = () =>
  path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'restless-updater');

// Windows refuses to open a running program for writing.
const isProgramRunning = (programPath: string) => {
  try {
    fs.closeSync(fs.openSync(programPath, 'r+'));
    return false;
  } catch (error) {
    return error.code === 'EBUSY';
  }
};

export const shouldStepAside = (marker: string, version: string, now: number, isRunning = isProgramRunning) => {
  try {
    const { installerPath, quitAt, version: oldVersion } = JSON.parse(marker);
    const age = now - quitAt;
    // The new version can already start while the installer finishes. Nobody would reopen it, so it must stay.
    return oldVersion === version && age >= 0 && age < MAX_MARKER_AGE_MS && isRunning(installerPath);
  } catch {
    return false;
  }
};

export const markSilentInstall = (installerPath: string) => {
  try {
    const folder = getUpdaterFolder();
    // Left behind by an install that failed. It would open Restless after this one.
    fs.rmSync(path.join(folder, REQUEST_FILE), { force: true });
    fs.writeFileSync(
      path.join(folder, MARKER_FILE),
      JSON.stringify({ installerPath, quitAt: Date.now(), version: app.getVersion() }),
    );
  } catch (error) {
    console.warn('[updater] Failed to note the silent install:', error.message);
  }
};

export const stepAsideForSilentInstall = () => {
  if (process.platform !== 'win32' || !app.isPackaged) {
    return false;
  }
  try {
    const folder = getUpdaterFolder();
    if (!shouldStepAside(fs.readFileSync(path.join(folder, MARKER_FILE), 'utf8'), app.getVersion(), Date.now())) {
      return false;
    }
    fs.writeFileSync(path.join(folder, REQUEST_FILE), '');
    return true;
  } catch {
    return false;
  }
};
