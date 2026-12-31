import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { type BlockedWrite, fsClient } from '../fs-client';
import { GitVCS } from '../git-vcs';

// setup-vitest.ts replaces clone and push with stubs. These tests need the real ones.
vi.unmock('isomorphic-git');
vi.mock('electron', () => {
  const net = { fetch: (...args: Parameters<typeof fetch>) => fetch(...args) };
  return { default: { net }, net };
});

const gitEnv = {
  ...process.env,
  // not os.devNull: Git for Windows cannot open its Windows value, but accepts this one
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Other',
  GIT_AUTHOR_EMAIL: 'other@example.com',
  GIT_COMMITTER_NAME: 'Other',
  GIT_COMMITTER_EMAIL: 'other@example.com',
};
const git = (cwd: string, args: string[], input?: string | Buffer) =>
  execFileSync('git', args, { cwd, env: gitEnv, input, stdio: ['pipe', 'pipe', 'pipe'] })
    .toString()
    .trim();

const collection = (name: string) => `type: collection.insomnia.rest/5.0\nname: ${name}\n`;

/** Serves bare repositories over HTTP with git's own server. */
const createGitServer = (root: string) =>
  http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const cgi = spawn('git', ['http-backend'], {
      env: {
        ...gitEnv,
        GIT_PROJECT_ROOT: root,
        GIT_HTTP_EXPORT_ALL: '1',
        REMOTE_USER: 'test',
        PATH_INFO: url.pathname,
        QUERY_STRING: url.search.slice(1),
        REQUEST_METHOD: req.method,
        CONTENT_TYPE: req.headers['content-type'] || '',
        CONTENT_LENGTH: req.headers['content-length'] || '',
      },
    });
    req.pipe(cgi.stdin);
    const chunks: Buffer[] = [];
    cgi.stdout.on('data', chunk => chunks.push(chunk));
    cgi.on('close', () => {
      const output = Buffer.concat(chunks);
      const end = output.indexOf('\r\n\r\n');
      for (const line of output.subarray(0, end).toString().split('\r\n')) {
        const [key, value] = line.split(': ');
        if (key === 'Status') {
          res.statusCode = Number.parseInt(value);
        } else {
          res.setHeader(key, value);
        }
      }
      res.end(output.subarray(end + 4));
    });
  });

describe('GitVCS against a real git server', () => {
  let root: string;
  let server: http.Server;
  let url: string;
  let bare: string;
  let other: string;
  let work: string;
  let vcs: GitVCS;
  let blocked: BlockedWrite[];
  let count = 0;

  beforeAll(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'git-vcs-remote-'));
    server = createGitServer(root);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  });

  afterAll(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const clone = () =>
    vcs.initFromClone({
      repoId: 'git_1',
      url,
      directory: '.',
      gitDirectory: '.git',
      fs: fsClient(work, (relPath, message) => blocked.push({ relPath, message })),
    });

  const commitElsewhere = (file: string, content: string) => {
    fs.writeFileSync(path.join(other, file), content);
    git(other, ['add', '-A']);
    git(other, ['commit', '-qm', `change ${file}`]);
    git(other, ['push', '-q', 'origin', 'main']);
  };

  const commitHere = async (file: string, content: string) => {
    fs.writeFileSync(path.join(work, file), content);
    const { unstaged } = await vcs.status();
    await vcs.stageChanges(unstaged);
    await vcs.commit(`change ${file}`);
  };

  beforeEach(() => {
    const id = `r${count++}`;
    bare = path.join(root, `${id}.git`);
    other = path.join(root, `${id}-other`);
    work = path.join(root, id, 'work');
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/${id}.git`;
    blocked = [];
    vcs = new GitVCS();
    git(root, ['init', '-q', '--bare', '-b', 'main', bare]);
    git(root, ['init', '-q', '-b', 'main', other]);
    git(other, ['remote', 'add', 'origin', bare]);
    commitElsewhere('a.yaml', collection('one'));
  });

  it('clones, then pushes a commit', async () => {
    await clone();
    expect(fs.readFileSync(path.join(work, 'a.yaml'), 'utf8')).toBe(collection('one'));
    expect(await vcs.getCurrentBranch()).toBe('main');

    await commitHere('b.yaml', collection('two'));
    expect(await vcs.canPush()).toBe(true);
    await vcs.push();

    expect(git(bare, ['show', 'main:b.yaml'])).toBe(collection('two').trim());
    expect(await vcs.canPush()).toBe(false);
    git(bare, ['fsck', '--strict']);
  });

  it('pulls new commits', async () => {
    await clone();
    commitElsewhere('a.yaml', collection('changed'));

    expect(await vcs.pullWithConflictSupport()).toEqual({ success: true });
    expect(fs.readFileSync(path.join(work, 'a.yaml'), 'utf8')).toBe(collection('changed'));
  });

  it('merges when both sides changed different files', async () => {
    await clone();
    commitElsewhere('theirs.yaml', collection('theirs'));
    await commitHere('ours.yaml', collection('ours'));

    expect(await vcs.pullWithConflictSupport()).toEqual({ success: true });
    expect(fs.readdirSync(work).sort()).toEqual(['.git', 'a.yaml', 'ours.yaml', 'theirs.yaml']);
    await vcs.push();
    expect(git(bare, ['log', '-1', '--format=%P', 'main']).split(' ')).toHaveLength(2);
  });

  it('reports a conflict when both sides changed the same line', async () => {
    await clone();
    commitElsewhere('a.yaml', collection('theirs'));
    await commitHere('a.yaml', collection('ours'));

    const result = await vcs.pullWithConflictSupport().catch(err => err);
    const conflicts = result.conflicts ?? result.data?.conflicts;
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].key).toBe('a.yaml');
  });

  it('commits, pushes and pulls in a repository cloned by git, whose packs are read-only', async () => {
    fs.mkdirSync(path.dirname(work), { recursive: true });
    // Not execFileSync: the server runs in this process, and has to answer
    await new Promise<void>((resolve, reject) =>
      spawn('git', ['-c', 'fetch.unpackLimit=1', 'clone', '-q', url, work], { env: gitEnv }).on('close', code =>
        code ? reject(new Error(`git clone failed: ${code}`)) : resolve(),
      ),
    );
    const packDir = path.join(work, '.git', 'objects', 'pack');
    const packs = () => fs.readdirSync(packDir).filter(name => name.endsWith('.pack'));
    expect(packs()).toHaveLength(1);
    const packFile = path.join(packDir, packs()[0]);
    const before = fs.readFileSync(packFile);
    expect(fs.statSync(packFile).mode & 0o222).toBe(0);
    await vcs.init({ repoId: 'git_1', uri: url, directory: '.', gitDirectory: '.git', fs: fsClient(work) });

    await commitHere('a.yaml', collection('ours'));
    expect(await vcs.log({ depth: 35 })).toHaveLength(2);
    expect(await vcs.canPush()).toBe(true);
    await vcs.push();
    expect(git(bare, ['show', 'main:a.yaml'])).toBe(collection('ours').trim());

    git(other, ['pull', '-q', 'origin', 'main']);
    commitElsewhere('a.yaml', collection('theirs'));
    expect(await vcs.pullWithConflictSupport()).toEqual({ success: true });
    expect(fs.readFileSync(path.join(work, 'a.yaml'), 'utf8')).toBe(collection('theirs'));
    expect(fs.readFileSync(packFile).equals(before)).toBe(true);
    git(work, ['fsck', '--strict']);
  });

  it('uses the default branch of the remote for a new repository', async () => {
    git(bare, ['branch', '-m', 'main', 'trunk']);
    await vcs.init({
      repoId: 'git_1',
      uri: url,
      directory: '.',
      gitDirectory: '.git',
      fs: fsClient(work),
    });
    expect(await vcs.repoExists()).toBe(true);
    expect(fs.readFileSync(path.join(work, '.git', 'HEAD'), 'utf8').trim()).toBe('ref: refs/heads/trunk');
  });

  describe('hostile repositories', () => {
    const blob = (content: string) => git(bare, ['hash-object', '-w', '--stdin'], content);
    // Built by hand, because git itself refuses to create these names
    const tree = (entries: [mode: string, name: string, oid: string][]) =>
      git(
        bare,
        ['hash-object', '-t', 'tree', '--literally', '-w', '--stdin'],
        Buffer.concat(
          entries.flatMap(([mode, name, oid]) => [Buffer.from(`${mode} ${name}\0`), Buffer.from(oid, 'hex')]),
        ),
      );
    const publish = (treeOid: string) =>
      git(bare, ['update-ref', 'refs/heads/main', git(bare, ['commit-tree', treeOid, '-m', 'hostile'])]);

    it.each(['..', '.git', '.git::$INDEX_ALLOCATION', '.GIT', 'git~1'])(
      'writes nothing for a folder named %s',
      async name => {
        const hook = tree([['100755', 'planted', blob('hostile')]]);
        publish(tree([['40000', name, hook]]));

        await clone().catch(() => {});

        const planted = fs
          .readdirSync(path.dirname(work), { recursive: true })
          .filter(f => String(f).includes('planted'));
        expect(planted).toEqual([]);
      },
    );

    it('does not write through a symlink that leaves the repository', async () => {
      const outside = path.join(path.dirname(work), 'outside');
      fs.mkdirSync(outside, { recursive: true });
      publish(
        tree([
          ['120000', 'link', blob('../outside')],
          ['40000', 'link', tree([['100644', 'planted', blob('hostile')]])],
        ]),
      );

      await clone().catch(() => {});

      expect(fs.readdirSync(outside)).toEqual([]);
    });
  });
});
