import { describe, expect, it, vi } from 'vitest';

import { shouldStepAside } from './update-step-aside';

const NOW = 1_800_000_000_000;
const marker = (changes = {}) =>
  JSON.stringify({ installerPath: 'C:\\pending\\installer.exe', quitAt: NOW - 3000, version: '1.0.0', ...changes });

describe('shouldStepAside', () => {
  it('steps aside while the installer that replaces this version runs', () => {
    const isRunning = vi.fn(() => true);

    expect(shouldStepAside(marker(), '1.0.0', NOW, isRunning)).toBe(true);
    expect(isRunning).toHaveBeenCalledWith('C:\\pending\\installer.exe');
  });

  it.each([
    { name: 'the marker is empty', value: '' },
    { name: 'the marker is not JSON', value: '{"version":' },
    { name: 'the marker is null', value: 'null' },
    { name: 'the time is missing', value: marker({ quitAt: undefined }) },
    { name: 'the marker is 5 minutes old', value: marker({ quitAt: NOW - 5 * 60 * 1000 }) },
    { name: 'the marker is from the future', value: marker({ quitAt: NOW + 1 }) },
    { name: 'another version wrote it', value: marker({ version: '0.9.0' }) },
  ])('starts as usual when $name', ({ value }) => {
    expect(shouldStepAside(value, '1.0.0', NOW, () => true)).toBe(false);
  });

  it('starts as usual when the installer is not running', () => {
    expect(shouldStepAside(marker(), '1.0.0', NOW, () => false)).toBe(false);
    expect(shouldStepAside(marker({ installerPath: 'Z:\\missing\\installer.exe' }), '1.0.0', NOW)).toBe(false);
  });

  it('starts as usual when looking for the installer fails', () => {
    const fail = () => {
      throw new Error('no access');
    };
    expect(shouldStepAside(marker(), '1.0.0', NOW, fail)).toBe(false);
  });
});
