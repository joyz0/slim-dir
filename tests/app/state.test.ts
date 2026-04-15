import {describe, expect, it} from 'vitest';
import {buildConfirmationSummary, createInitialState, cycleAction, cycleSortMode, toggleProjectKind} from '../../src/app/state';
import {EnrichedProject} from '../../src/domain/types';

describe('state', () => {
  it('selects all project types by default', () => {
    expect(createInitialState('/tmp/workspace').selectedKinds).toEqual(['node', 'python', 'java', 'go', 'rust']);
  });

  it('toggles a selected project kind off and on', () => {
    const initial = createInitialState('/tmp/workspace');
    const withoutGo = toggleProjectKind(initial, 'go');
    const withGoAgain = toggleProjectKind(withoutGo, 'go');

    expect(withoutGo.selectedKinds).toEqual(['node', 'python', 'java', 'rust']);
    expect(withGoAgain.selectedKinds).toEqual(['node', 'python', 'java', 'rust', 'go']);
  });

  it('cycles project actions in skip -> clean -> delete order', () => {
    expect(cycleAction('skip')).toBe('clean');
    expect(cycleAction('clean')).toBe('delete');
    expect(cycleAction('delete')).toBe('skip');
  });

  it('cycles sort modes in last-used -> reclaimable -> total-size order', () => {
    expect(cycleSortMode('last-used')).toBe('reclaimable');
    expect(cycleSortMode('reclaimable')).toBe('total-size');
    expect(cycleSortMode('total-size')).toBe('last-used');
  });

  it('builds a confirmation summary from selected actions', () => {
    const projects: EnrichedProject[] = [
      {
        name: 'clean-me',
        rootPath: '/tmp/clean-me',
        kind: 'node',
        markers: [],
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'extremely-cold',
        totalBytes: 100,
        reclaimableBytes: 80,
        generatedDirs: [],
        remotes: {},
        action: 'clean'
      },
      {
        name: 'delete-me',
        rootPath: '/tmp/delete-me',
        kind: 'rust',
        markers: [],
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'extremely-cold',
        totalBytes: 400,
        reclaimableBytes: 300,
        generatedDirs: [],
        remotes: {origin: 'git@github.com:example/delete-me.git'},
        preferredCloneUrl: 'git@github.com:example/delete-me.git',
        action: 'delete'
      }
    ];

    expect(buildConfirmationSummary(projects)).toEqual({
      cleanCount: 1,
      deleteCount: 1,
      reclaimableBytes: 480,
      manifestCount: 1
    });
  });
});
