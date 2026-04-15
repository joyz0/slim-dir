import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';
import {classifyColdness, enrichProject, filterProjects, sortProjects} from '../../src/core/enrichProject';
import {DiscoveredProject, EnrichedProject} from '../../src/domain/types';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.map(root => rm(root, {recursive: true, force: true})));
  roots.length = 0;
});

describe('enrichProject', () => {
  it('detects generated dirs and calculates reclaimable bytes', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-enrich-'));
    roots.push(root);

    await writeFile(path.join(root, 'package.json'), '{}');
    await mkdir(path.join(root, 'node_modules'), {recursive: true});
    await writeFile(path.join(root, 'node_modules', 'left-pad.js'), 'module.exports = 1;');

    const discovered: DiscoveredProject = {
      name: 'demo',
      rootPath: root,
      kind: 'node',
      markers: ['package.json', 'node_modules']
    };

    const enriched = await enrichProject(discovered, {staleThresholdDays: 60, now: new Date('2026-04-15T00:00:00.000Z')});

    expect(enriched.generatedDirs.map(dir => dir.name)).toEqual(['node_modules']);
    expect(enriched.reclaimableBytes).toBeGreaterThan(0);
    expect(enriched.totalBytes).toBeGreaterThanOrEqual(enriched.reclaimableBytes);
    expect(enriched.action).toBe('skip');
  });

  it('classifies coldness and filters stale-only projects', () => {
    expect(classifyColdness('2026-03-20T00:00:00.000Z', new Date('2026-04-15T00:00:00.000Z'))).toBe('cold');
    expect(classifyColdness('2025-12-01T00:00:00.000Z', new Date('2026-04-15T00:00:00.000Z'))).toBe('very-cold');
    expect(classifyColdness('2025-07-01T00:00:00.000Z', new Date('2026-04-15T00:00:00.000Z'))).toBe('extremely-cold');

    const projects: EnrichedProject[] = [
      {
        name: 'fresh',
        rootPath: '/tmp/fresh',
        kind: 'node',
        markers: [],
        lastUsedAt: '2026-04-10T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'cold',
        totalBytes: 100,
        reclaimableBytes: 20,
        generatedDirs: [],
        remotes: {},
        action: 'skip'
      },
      {
        name: 'stale',
        rootPath: '/tmp/stale',
        kind: 'python',
        markers: [],
        lastUsedAt: '2025-10-10T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'extremely-cold',
        totalBytes: 500,
        reclaimableBytes: 300,
        generatedDirs: [],
        remotes: {},
        action: 'skip'
      }
    ];

    expect(filterProjects(projects, 'stale-only', 60, new Date('2026-04-15T00:00:00.000Z')).map(project => project.name)).toEqual(['stale']);
    expect(sortProjects(projects, 'reclaimable').map(project => project.name)).toEqual(['stale', 'fresh']);
  });
});
