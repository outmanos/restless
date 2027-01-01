import { type ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { expect } from '@playwright/test';

import { bundleType, cwd, executablePath, mainPath } from '../../playwright/paths';
import { test } from '../../playwright/test';

const softly = expect.configure({ soft: true });

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

test.describe('starting a second copy', () => {
  test.skip(process.platform !== 'linux', 'Needs no screen on Linux only');

  for (const gap of [0, 30, 100, 800]) {
    test(`${gap} ms later leaves one copy, which gets the link`, async () => {
      const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'restless-single-'));
      const copies: { child: ChildProcess; output: string }[] = [];
      const start = (...args: string[]) => {
        const { PLAYWRIGHT_TEST: _, ELECTRON_RUN_AS_NODE: _node, ...env } = process.env;
        const copy = {
          // Not through Playwright, which runs several copies at once and so switches the check off
          child: spawn(
            executablePath,
            [...(bundleType() === 'package' ? [] : [mainPath]), '--no-sandbox', '--ozone-platform=headless', ...args],
            {
              cwd,
              // Its own group, so that the cleanup also ends what it started
              detached: true,
              env: { ...env, INSOMNIA_DATA_PATH: dataPath, XDG_CONFIG_HOME: dataPath, PLAYWRIGHT: 'true' },
            },
          ),
          output: '',
        };
        const collect = (chunk: Buffer) => (copy.output += chunk);
        copy.child.stdout?.on('data', collect);
        copy.child.stderr?.on('data', collect);
        copies.push(copy);
      };
      const running = () => copies.filter(({ child }) => child.exitCode === null && child.signalCode === null);

      try {
        start('restless://app/alert?title=a');
        await wait(gap);
        start('restless://app/alert?title=b');
        await softly.poll(() => running().length, { timeout: 15_000 }).toBe(1);
        const first = running()[0];
        const second = copies.find(copy => copy !== first);
        await softly.poll(() => first.output, { timeout: 15_000 }).toContain('Open Deep Link URL sent from second');
        softly(second?.output).not.toContain('Running version');
        softly(first.output).not.toContain('ENOENT');
      } finally {
        const ended = running().map(({ child }) => new Promise(resolve => child.once('exit', resolve)));
        running().forEach(({ child }) => child.pid && process.kill(-child.pid, 'SIGKILL'));
        await Promise.all(ended);
        fs.rmSync(dataPath, { recursive: true, force: true, maxRetries: 5 });
      }
    });
  }
});
