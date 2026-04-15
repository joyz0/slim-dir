import {mkdir, mkdtemp, rm, utimes, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';
import {estimateLastUsed} from '../../src/core/estimateLastUsed';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.map(root => rm(root, {recursive: true, force: true})));
  roots.length = 0;
});

describe('estimateLastUsed', () => {
  it('prefers credible atime over mtime-based signals', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-atime-'));
    roots.push(root);

    await writeFile(path.join(root, 'package.json'), '{}');
    const atime = new Date('2026-04-10T00:00:00.000Z');
    const mtime = new Date('2026-03-10T00:00:00.000Z');
    await utimes(root, atime, mtime);

    const result = await estimateLastUsed(root, 'node');

    expect(result.lastUsedSource).toBe('atime');
    expect(result.lastUsedAt).toBe(atime.toISOString());
  });

  it('falls back to source mtime when atime is not credible', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-source-'));
    roots.push(root);

    await writeFile(path.join(root, 'package.json'), '{}');
    await mkdir(path.join(root, 'src'), {recursive: true});
    await writeFile(path.join(root, 'src', 'main.ts'), 'export const value = 1;');

    const equalTime = new Date('2026-01-01T00:00:00.000Z');
    const newerSourceTime = new Date('2026-02-01T00:00:00.000Z');

    await utimes(root, equalTime, equalTime);
    await utimes(path.join(root, 'package.json'), equalTime, equalTime);
    await utimes(path.join(root, 'src'), equalTime, newerSourceTime);

    const result = await estimateLastUsed(root, 'node');

    expect(result.lastUsedSource).toBe('source-mtime');
    expect(result.lastUsedAt).toBe(newerSourceTime.toISOString());
  });
});
