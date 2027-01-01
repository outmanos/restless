import { nativeTheme } from 'electron';

import { getElectronStorage } from './electron-storage';

export interface WindowColors {
  background: string;
  titleBar: string;
  symbol: string;
}

// Used until a theme has saved its own colors. The same as the fallback colors in styles.css.
const DEFAULT_COLORS: Record<'dark' | 'light', WindowColors> = {
  dark: { background: '#18181b', titleBar: '#131316', symbol: '#d4d4d8' },
  light: { background: '#ffffff', titleBar: '#ffffff', symbol: '#27272a' },
};

// Kept apart for light and dark, because Windows can switch between them while Restless is closed.
const getScheme = () => (nativeTheme.shouldUseDarkColors ? 'dark' : 'light');

// Both depend on nativeTheme.themeSource, so set that first
export const saveWindowColors = (colors: WindowColors) =>
  getElectronStorage().setItem(`windowColors-${getScheme()}`, colors);

export const getWindowColors = (): WindowColors => {
  const scheme = getScheme();
  const isColor = (value: unknown) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
  const saved = getElectronStorage().getItem<Partial<WindowColors> | null>(`windowColors-${scheme}`, null);
  return isColor(saved?.background) && isColor(saved?.titleBar) && isColor(saved?.symbol)
    ? (saved as WindowColors)
    : DEFAULT_COLORS[scheme];
};
