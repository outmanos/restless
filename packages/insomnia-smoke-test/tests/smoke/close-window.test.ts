import { type ElectronApplication, expect, type Page } from '@playwright/test';

import { test } from '../../playwright/test';

const softly = expect.configure({ soft: true });

const hasPluginWindow = (app: ElectronApplication) =>
  app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().some(window => window.webContents.getURL().endsWith('plugin-window.html')),
  );

// Closes it the way the X in the corner does. The app may be gone before the answer comes back
const closeWindow = async (app: ElectronApplication, page: Page) => {
  const window = await app.browserWindow(page);
  await window.evaluate(window => window.close()).catch(() => {});
};

test.describe('closing windows', () => {
  test.skip(process.platform === 'darwin', 'On a Mac the app stays open without windows');

  test('closing the last window ends the app, closing one of two does not', async ({ app, page }) => {
    await softly(page.getByTestId('settings-button')).toBeVisible();
    // The hidden plugin window used to keep the app running
    await softly.poll(() => hasPluginWindow(app)).toBe(true);
    let hasEnded = false;
    app.process().once('exit', () => (hasEnded = true));

    await page.getByRole('menubar', { name: 'Application menu' }).getByRole('button', { name: 'File' }).click();
    const [secondPage] = await Promise.all([
      app.waitForEvent('window'),
      page.getByRole('menuitem', { name: 'New Window' }).click(),
    ]);
    await softly(secondPage.getByTestId('settings-button')).toBeVisible();

    await closeWindow(app, secondPage);
    await softly.poll(() => secondPage.isClosed()).toBe(true);
    // Only the app's main window may ask for plugins, so the one left must have become it again
    const plugins = await page.evaluate(() => (window as any).main.plugins.getPlugins().then(() => 'ok', String));
    softly(plugins).toBe('ok');
    softly(hasEnded).toBe(false);

    await closeWindow(app, page);
    await softly.poll(() => hasEnded, { timeout: 15_000 }).toBe(true);
  });
});
