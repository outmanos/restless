import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import extractPostmanDataDumpHandler, { MAX_UNPACKED_BYTES } from '../extract-postman-data-dump';

describe('Postman data dump extract', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'postman-dump-'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  const extract = async (content: Uint8Array) => {
    const file = path.join(dir, 'dump.zip');
    await writeFile(file, content);
    return extractPostmanDataDumpHandler(null, file);
  };

  it('should extract collections and envs from postman data dump', async () => {
    const dataDumpFilePath = path.resolve(__dirname, 'multi_postman_data_dump.zip');
    const extractResult = await extractPostmanDataDumpHandler(null, dataDumpFilePath);
    expect(extractResult).toMatchSnapshot();
  });

  it('keeps text that is not ASCII', async () => {
    const result = await extract(
      zipSync({
        'x/archive.json': strToU8('{"collection":{"a":true},"environment":{}}'),
        'x/collection/a.json': strToU8('{"name":"Привет ✓ é"}'),
      }),
    );
    expect(result.data?.collectionList).toEqual([{ contentStr: '{"name":"Привет ✓ é"}', oriFileName: 'a.json' }]);
  });

  it('explains what is wrong with other files', async () => {
    expect((await extract(strToU8('{"not":"a zip"}'))).err).toMatch('Failed to extract files from the archive');
    expect((await extract(zipSync({ 'a.txt': strToU8('a') }))).err).toBe('No JSON files found in the archive');
    expect((await extract(zipSync({ 'a.json': strToU8('{}') }))).err).toBe('No archive.json file found in the archive');
    expect((await extractPostmanDataDumpHandler(null, path.join(dir, 'missing.zip'))).err).toMatch('ENOENT');
  });

  it('refuses an archive that would unpack to too much', async () => {
    const zip = zipSync({ 'archive.json': strToU8('{}') });
    const view = new DataView(zip.buffer, zip.byteOffset);
    // The unpacked size in the central directory, which is where it is read from
    const directory = view.getUint32(zip.length - 6, true);
    view.setUint32(directory + 24, MAX_UNPACKED_BYTES + 1, true);

    expect((await extract(zip)).err).toMatch('too large');
  });
});
