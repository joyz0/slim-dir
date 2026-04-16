import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from 'ink-testing-library';
import {App} from '../../src/app/App';
import {DiscoveredProject, EnrichedProject} from '../../src/domain/types';

vi.mock('../../src/core/discoverProjects', () => ({
  discoverProjects: vi.fn()
}));

vi.mock('../../src/core/enrichProject', () => ({
  enrichProject: vi.fn()
}));

import {discoverProjects} from '../../src/core/discoverProjects';
import {enrichProject} from '../../src/core/enrichProject';

const discoverProjectsMock = vi.mocked(discoverProjects);
const enrichProjectMock = vi.mocked(enrichProject);

const discoveredProject: DiscoveredProject = {
  name: 'demo-node',
  rootPath: '/tmp/workspace/demo-node',
  kind: 'node',
  markers: ['package.json']
};

const enrichedProject: EnrichedProject = {
  ...discoveredProject,
  lastUsedAt: '2025-01-01T00:00:00.000Z',
  lastUsedSource: 'marker-mtime',
  coldness: 'extremely-cold',
  totalBytes: 1024,
  reclaimableBytes: 512,
  generatedDirs: [{name: 'node_modules', absolutePath: '/tmp/workspace/demo-node/node_modules', sizeBytes: 512}],
  remotes: {},
  action: 'skip'
};

const freshProject: EnrichedProject = {
  name: 'fresh-node',
  rootPath: '/tmp/workspace/fresh-node',
  kind: 'node',
  markers: ['package.json'],
  lastUsedAt: '2026-04-10T00:00:00.000Z',
  lastUsedSource: 'marker-mtime',
  coldness: 'cold',
  totalBytes: 256,
  reclaimableBytes: 128,
  generatedDirs: [],
  remotes: {},
  action: 'skip'
};

const deleteProject: EnrichedProject = {
  name: 'delete-me',
  rootPath: '/tmp/workspace/delete-me',
  kind: 'rust',
  markers: ['Cargo.toml'],
  lastUsedAt: '2025-01-01T00:00:00.000Z',
  lastUsedSource: 'marker-mtime',
  coldness: 'extremely-cold',
  totalBytes: 2048,
  reclaimableBytes: 1536,
  generatedDirs: [],
  remotes: {origin: 'git@github.com:example/delete-me.git'},
  preferredCloneUrl: 'git@github.com:example/delete-me.git',
  action: 'delete'
};


afterEach(() => {
  discoverProjectsMock.mockReset();
  enrichProjectMock.mockReset();
});

describe('App shell', () => {
  it('renders every project type as selected by default', () => {
    const {lastFrame} = render(<App initialBaseDir="/tmp/workspace" enableInput={false} />);
    const frame = lastFrame();

    expect(frame).toContain('[x] Node.js');
    expect(frame).toContain('[x] Python');
    expect(frame).toContain('[x] Java');
    expect(frame).toContain('[x] Go');
    expect(frame).toContain('[x] Rust');
  });

  it('shows only stale projects in results', () => {
    const projects: EnrichedProject[] = [freshProject, {...enrichedProject, action: 'clean'}, deleteProject];
    const {lastFrame} = render(
      <App
        initialBaseDir="/tmp/workspace"
        initialScreen="results"
        initialProjects={projects}
        enableInput={false}
      />
    );

    expect(lastFrame()).toContain('demo-node | Node.js | extremely-cold | reclaim 512 B | Clean generated dirs');
    expect(lastFrame()).toContain('delete-me | Rust | extremely-cold | reclaim 1536 B | Delete project');
    expect(lastFrame()).not.toContain('fresh-node');
  });

  it('runs discovery and shows scan results from the scanning screen', async () => {
    discoverProjectsMock.mockResolvedValue([discoveredProject]);
    enrichProjectMock.mockResolvedValue(enrichedProject);

    const {lastFrame} = render(<App initialBaseDir="/tmp/workspace" initialScreen="scanning" enableInput={false} />);

    await vi.waitFor(() => {
      expect(discoverProjectsMock).toHaveBeenCalledWith('/tmp/workspace', ['node', 'python', 'java', 'go', 'rust']);
      expect(enrichProjectMock).toHaveBeenCalledWith(discoveredProject, {staleThresholdDays: 60});
      expect(lastFrame()).toContain('Scan results');
      expect(lastFrame()).toContain('demo-node | Node.js | extremely-cold | reclaim 512 B | Skip');
    });
  });

  it('shows a run summary after execution completes', async () => {
    const {lastFrame} = render(<App initialBaseDir="/tmp/workspace" initialScreen="running" enableInput={false} />);

    await vi.waitFor(() => {
      expect(lastFrame()).toContain('Run complete');
      expect(lastFrame()).toContain('Generated dirs cleaned: 1');
      expect(lastFrame()).toContain('Projects deleted: 1');
      expect(lastFrame()).toContain('Failures: 0');
      expect(lastFrame()).toContain('Reclaimed bytes: 2560');
      expect(lastFrame()).toContain('Manifest entries written: 1');
    });
  });
});
