import { beforeEach, describe, expect, it, vi } from 'vitest';

const { nativeTheme, storage } = vi.hoisted(() => ({
  nativeTheme: { shouldUseDarkColors: true },
  storage: new Map<string, unknown>(),
}));
vi.mock('electron', () => ({ nativeTheme }));
vi.mock('./electron-storage', () => ({
  getElectronStorage: () => ({
    getItem: (key: string, defaultValue: unknown) => storage.get(key) ?? defaultValue,
    setItem: (key: string, value: unknown) => storage.set(key, value),
  }),
}));

const useDark = (isDark: boolean) => Object.assign(nativeTheme, { shouldUseDarkColors: isDark });
// The test setup loads Electron's own mock first
vi.resetModules();
const { getWindowColors, saveWindowColors } = await import('./window-colors');

describe('window colors', () => {
  beforeEach(() => storage.clear());

  it('starts light or dark before a theme has saved its colors', () => {
    useDark(true);
    expect(getWindowColors().background).toBe('#18181b');
    useDark(false);
    expect(getWindowColors().background).toBe('#ffffff');
  });

  it('keeps the light and the dark theme apart', () => {
    const dark = { background: '#111111', titleBar: '#222222', symbol: '#eeeeee' };
    const light = { background: '#fafafa', titleBar: '#eaeaeb', symbol: '#444444' };
    useDark(true);
    saveWindowColors(dark);
    useDark(false);
    saveWindowColors(light);

    expect(getWindowColors()).toEqual(light);
    useDark(true);
    expect(getWindowColors()).toEqual(dark);
  });

  it.each([{}, 'dark', { background: 'red', titleBar: '#222222', symbol: '#eeeeee' }])(
    'ignores saved colors it cannot use: %j',
    saved => {
      useDark(true);
      storage.set('windowColors-dark', saved);
      expect(getWindowColors().background).toBe('#18181b');
    },
  );
});
