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
