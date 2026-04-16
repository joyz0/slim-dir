import {PROJECT_KIND_OPTIONS} from '../domain/projectTypes';
import {EnrichedProject, ExecutionSummary, ProjectAction, ProjectKind, SortMode, ViewMode} from '../domain/types';

export interface AppState {
  screen: 'setup' | 'scanning' | 'results' | 'confirm' | 'running' | 'done';
  baseDirInput: string;
  selectedKinds: ProjectKind[];
  selectedKindCursor: number;
  staleThresholdDays: number;
  viewMode: ViewMode;
  sortMode: SortMode;
  projectCursor: number;
  projects: EnrichedProject[];
  summary: ExecutionSummary | null;
}

export function createInitialState(initialBaseDir?: string): AppState {
  return {
    screen: 'setup',
    baseDirInput: initialBaseDir ?? '',
    selectedKinds: [...PROJECT_KIND_OPTIONS],
    selectedKindCursor: 0,
    staleThresholdDays: 60,
    viewMode: 'stale-only',
    sortMode: 'last-used',
    projectCursor: 0,
    projects: [],
    summary: null
  };
}

export function toggleProjectKind(state: AppState, kind: ProjectKind): AppState {
  const exists = state.selectedKinds.includes(kind);
  const selectedKinds = exists
    ? state.selectedKinds.filter(candidate => candidate !== kind)
    : [...state.selectedKinds, kind];

  return {
    ...state,
    selectedKinds
  };
}

export function moveSelectedKindCursor(state: AppState, delta: number): AppState {
  return {
    ...state,
    selectedKindCursor: Math.max(0, Math.min(state.selectedKindCursor + delta, PROJECT_KIND_OPTIONS.length - 1))
  };
}

export function startScan(state: AppState): AppState {
  if (!state.baseDirInput.trim() || state.selectedKinds.length === 0) {
    return state;
  }

  return {
    ...state,
    screen: 'scanning'
  };
}

export function cycleAction(current: ProjectAction): ProjectAction {
  if (current === 'skip') {
    return 'clean';
  }
  if (current === 'clean') {
    return 'delete';
  }
  return 'skip';
}

export function cycleSortMode(current: SortMode): SortMode {
  if (current === 'last-used') {
    return 'reclaimable';
  }
  if (current === 'reclaimable') {
    return 'total-size';
  }
  return 'last-used';
}

function daysSince(timestamp: string, now: Date): number {
  return (now.getTime() - new Date(timestamp).getTime()) / (1000 * 60 * 60 * 24);
}

export function getVisibleProjects(
  projects: EnrichedProject[],
  viewMode: ViewMode,
  sortMode: SortMode,
  staleThresholdDays: number,
  now = new Date()
) {
  const visible = viewMode === 'all' ? [...projects] : projects.filter(project => daysSince(project.lastUsedAt, now) >= staleThresholdDays);

  if (sortMode === 'reclaimable') {
    return visible.sort((left, right) => right.reclaimableBytes - left.reclaimableBytes);
  }

  if (sortMode === 'total-size') {
    return visible.sort((left, right) => right.totalBytes - left.totalBytes);
  }

  return visible.sort((left, right) => new Date(left.lastUsedAt).getTime() - new Date(right.lastUsedAt).getTime());
}

export function openConfirmScreen(state: AppState): AppState {
  return {
    ...state,
    screen: 'confirm'
  };
}

export function openRunningScreen(state: AppState): AppState {
  return {
    ...state,
    screen: 'running'
  };
}

export function completeExecution(state: AppState, summary: ExecutionSummary): AppState {
  return {
    ...state,
    screen: 'done',
    summary
  };
}

export function buildConfirmationSummary(projects: EnrichedProject[]) {
  return projects.reduce(
    (summary, project) => {
      if (project.action === 'clean') {
        summary.cleanCount += 1;
        summary.reclaimableBytes += project.reclaimableBytes;
      }
      if (project.action === 'delete') {
        summary.deleteCount += 1;
        summary.reclaimableBytes += project.totalBytes;
        if (Object.keys(project.remotes).length > 0) {
          summary.manifestCount += 1;
        }
      }
      return summary;
    },
    {cleanCount: 0, deleteCount: 0, reclaimableBytes: 0, manifestCount: 0}
  );
}
