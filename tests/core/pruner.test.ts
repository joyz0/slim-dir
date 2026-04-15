import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';
import {ManifestStore} from '../../src/core/manifestStore';
import {createPruner} from '../../src/core/pruner';
import {EnrichedProject} from '../../src/domain/types';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.map(root => rm(root, {recursive: true, force: true})));
  roots.length = 0;
});

describe('pruner', () => {
  it('trashes generated dirs for clean and writes manifest entries only for delete', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-pruner-'));
    roots.push(root);

    await writeFile(path.join(root, 'package.json'), '{}');
    await mkdir(path.join(root, 'node_modules'), {recursive: true});
    await writeFile(path.join(root, 'node_modules', 'left-pad.js'), 'module.exports = 1;');

    const project: EnrichedProject = {
      name: 'demo',
      rootPath: root,
      kind: 'node',
      markers: ['package.json'],
      lastUsedAt: '2025-01-01T00:00:00.000Z',
      lastUsedSource: 'marker-mtime',
      coldness: 'extremely-cold',
      totalBytes: 100,
      reclaimableBytes: 12,
      generatedDirs: [{name: 'node_modules', absolutePath: path.join(root, 'node_modules'), sizeBytes: 12}],
      remotes: {origin: 'git@github.com:example/demo.git'},
      preferredCloneUrl: 'git@github.com:example/demo.git',
      action: 'delete'
    };

    const trashCalls: string[][] = [];
    const manifestPath = path.join(root, 'app-support');
    const manifestStore = new ManifestStore(manifestPath);
    const pruner = createPruner({
      trashFn: async targets => {
        trashCalls.push(targets);
      },
      manifestStore
    });

    const summary = await pruner.execute(root, [project]);
    const manifest = JSON.parse(await readFile(path.join(manifestPath, 'removed-projects.json'), 'utf8'));

    expect(trashCalls).toEqual([[root]]);
    expect(summary.deletedCount).toBe(1);
    expect(summary.manifestWriteCount).toBe(1);
    expect(manifest[0].preferredCloneUrl).toBe('git@github.com:example/demo.git');
  });
});
