import {describe, expect, it} from 'vitest';
import * as stateModule from '../../src/app/state';
import {buildConfirmationSummary, createInitialState, cycleAction, cycleSortMode, toggleProjectKind} from '../../src/app/state';
import {EnrichedProject, ExecutionSummary} from '../../src/domain/types';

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

  it('moves the setup cursor within the available project kind range', () => {
    const moveSelectedKindCursor = (stateModule as Record<string, unknown>).moveSelectedKindCursor as
      | ((state: ReturnType<typeof createInitialState>, delta: number) => ReturnType<typeof createInitialState>)
      | undefined;

    expect(moveSelectedKindCursor).toBeTypeOf('function');

    const initial = createInitialState('/tmp/workspace');
    const movedDown = moveSelectedKindCursor!(initial, 1);
    const movedPastEnd = moveSelectedKindCursor!(movedDown, 10);
    const movedPastStart = moveSelectedKindCursor!(movedPastEnd, -10);

    expect(movedDown.selectedKindCursor).toBe(1);
    expect(movedPastEnd.selectedKindCursor).toBe(4);
    expect(movedPastStart.selectedKindCursor).toBe(0);
  });

  it('starts scanning only when base dir and selected project kinds are present', () => {
    const startScan = (stateModule as Record<string, unknown>).startScan as
      | ((state: ReturnType<typeof createInitialState>) => ReturnType<typeof createInitialState>)
      | undefined;

    expect(startScan).toBeTypeOf('function');

    const ready = createInitialState('/tmp/workspace');
    const noKinds = {...ready, selectedKinds: []};
    const noBaseDir = {...ready, baseDirInput: '   '};

    expect(startScan!(ready).screen).toBe('scanning');
    expect(startScan!(noKinds).screen).toBe('setup');
    expect(startScan!(noBaseDir).screen).toBe('setup');
  });

  it('builds the visible results list from stale-only projects', () => {
    const getVisibleProjects = (stateModule as Record<string, unknown>).getVisibleProjects as
      | ((projects: EnrichedProject[], viewMode: 'stale-only' | 'all', sortMode: 'last-used' | 'reclaimable' | 'total-size', staleThresholdDays: number, now?: Date) => EnrichedProject[])
      | undefined;

    expect(getVisibleProjects).toBeTypeOf('function');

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
        name: 'older',
        rootPath: '/tmp/older',
        kind: 'python',
        markers: [],
        lastUsedAt: '2025-10-10T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'extremely-cold',
        totalBytes: 500,
        reclaimableBytes: 300,
        generatedDirs: [],
        remotes: {},
        action: 'clean'
      },
      {
        name: 'oldest',
        rootPath: '/tmp/oldest',
        kind: 'rust',
        markers: [],
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        lastUsedSource: 'marker-mtime',
        coldness: 'extremely-cold',
        totalBytes: 900,
        reclaimableBytes: 700,
        generatedDirs: [],
        remotes: {},
        action: 'delete'
      }
    ];

    expect(getVisibleProjects!(projects, 'stale-only', 'last-used', 60, new Date('2026-04-15T00:00:00.000Z')).map(project => project.name)).toEqual(['oldest', 'older']);
    expect(getVisibleProjects!(projects, 'all', 'reclaimable', 60, new Date('2026-04-15T00:00:00.000Z')).map(project => project.name)).toEqual(['oldest', 'older', 'fresh']);
  });

  it('opens confirm screen from results', () => {
    const openConfirmScreen = (stateModule as Record<string, unknown>).openConfirmScreen as
      | ((state: ReturnType<typeof createInitialState>) => ReturnType<typeof createInitialState>)
      | undefined;

    expect(openConfirmScreen).toBeTypeOf('function');
    expect(openConfirmScreen(createInitialState('/tmp/workspace')).screen).toBe('confirm');
  });

  it('opens running screen from confirm', () => {
    const openRunningScreen = (stateModule as Record<string, unknown>).openRunningScreen as
      | ((state: ReturnType<typeof createInitialState>) => ReturnType<typeof createInitialState>)
      | undefined;

    expect(openRunningScreen).toBeTypeOf('function');
    expect(openRunningScreen(createInitialState('/tmp/workspace')).screen).toBe('running');
  });

  it('completes execution with a summary', () => {
    const completeExecution = (stateModule as Record<string, unknown>).completeExecution as
      | ((state: ReturnType<typeof createInitialState>, summary: ExecutionSummary) => ReturnType<typeof createInitialState>)
      | undefined;

    expect(completeExecution).toBeTypeOf('function');

    const summary: ExecutionSummary = {
      cleanedCount: 1,
      deletedCount: 1,
      failedCount: 0,
      reclaimedBytes: 2560,
      manifestWriteCount: 1,
      results: [
        {projectName: 'demo-node', action: 'clean', success: true, reclaimedBytes: 512},
        {projectName: 'delete-me', action: 'delete', success: true, reclaimedBytes: 2048}
      ]
    };

    const done = completeExecution!(createInitialState('/tmp/workspace'), summary);
    expect(done.screen).toBe('done');
    expect(done.summary).toEqual(summary);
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
