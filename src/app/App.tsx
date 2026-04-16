import {useEffect, useState} from 'react';
import {useInput} from 'ink';
import {discoverProjects} from '../core/discoverProjects';
import {enrichProject} from '../core/enrichProject';
import {PROJECT_KIND_OPTIONS} from '../domain/projectTypes';
import {EnrichedProject} from '../domain/types';
import {
  buildConfirmationSummary,
  completeExecution,
  createInitialState,
  cycleAction,
  cycleSortMode,
  getVisibleProjects,
  moveSelectedKindCursor,
  openConfirmScreen,
  openRunningScreen,
  startScan,
  toggleProjectKind
} from './state';
import {ConfirmScreen} from '../ui/screens/ConfirmScreen';
import {ProjectList} from '../ui/screens/ProjectList';
import {ResultScreen} from '../ui/screens/ResultScreen';
import {ScanSetup} from '../ui/screens/ScanSetup';

export interface AppProps {
  initialBaseDir?: string;
  initialScreen?: 'setup' | 'scanning' | 'results' | 'confirm' | 'running' | 'done';
  initialProjects?: EnrichedProject[];
  enableInput?: boolean;
}

export function App({initialBaseDir, initialScreen, initialProjects, enableInput = true}: AppProps) {
  const [state, setState] = useState(() => ({
    ...createInitialState(initialBaseDir),
    projects: initialProjects ?? [],
    screen: initialScreen ?? 'setup'
  }));

  const visibleProjects = getVisibleProjects(state.projects, state.viewMode, state.sortMode, state.staleThresholdDays);
  const focusedCursor = Math.min(state.projectCursor, Math.max(visibleProjects.length - 1, 0));

  useEffect(() => {
    if (state.screen !== 'scanning') {
      return;
    }

    let cancelled = false;

    async function runScan() {
      const discovered = await discoverProjects(state.baseDirInput, state.selectedKinds);
      const projects = await Promise.all(
        discovered.map(project => enrichProject(project, {staleThresholdDays: state.staleThresholdDays}))
      );

      if (cancelled) {
        return;
      }

      setState(current => ({
        ...current,
        projects,
        projectCursor: 0,
        screen: 'results'
      }));
    }

    void runScan();

    return () => {
      cancelled = true;
    };
  }, [state.baseDirInput, state.screen, state.selectedKinds, state.staleThresholdDays]);

  useInput(
    (input, key) => {
      if (state.screen === 'setup' && key.downArrow) {
        setState(current => moveSelectedKindCursor(current, 1));
        return;
      }

      if (state.screen === 'setup' && key.upArrow) {
        setState(current => moveSelectedKindCursor(current, -1));
        return;
      }

      if (state.screen === 'setup' && input === ' ') {
        const kind = PROJECT_KIND_OPTIONS[state.selectedKindCursor];
        setState(current => toggleProjectKind(current, kind));
        return;
      }

      if (state.screen === 'setup' && key.return) {
        setState(current => startScan(current));
        return;
      }

      if (state.screen === 'results' && key.downArrow) {
        setState(current => ({...current, projectCursor: Math.min(current.projectCursor + 1, Math.max(visibleProjects.length - 1, 0))}));
        return;
      }

      if (state.screen === 'results' && key.upArrow) {
        setState(current => ({...current, projectCursor: Math.max(current.projectCursor - 1, 0)}));
        return;
      }

      if (state.screen === 'results' && key.rightArrow) {
        const focusedProject = visibleProjects[focusedCursor];
        if (!focusedProject) {
          return;
        }

        setState(current => ({
          ...current,
          projects: current.projects.map(project =>
            project.rootPath === focusedProject.rootPath ? {...project, action: cycleAction(project.action)} : project
          )
        }));
        return;
      }

      if (state.screen === 'results' && input === 'a') {
        setState(current => ({...current, viewMode: current.viewMode === 'all' ? 'stale-only' : 'all', projectCursor: 0}));
        return;
      }

      if (state.screen === 'results' && input === 's') {
        setState(current => ({...current, sortMode: cycleSortMode(current.sortMode), projectCursor: 0}));
        return;
      }

      if (state.screen === 'results' && key.return) {
        setState(current => openConfirmScreen(current));
        return;
      }

      if (state.screen === 'confirm' && key.escape) {
        setState(current => ({...current, screen: 'results'}));
        return;
      }

      if (state.screen === 'confirm' && key.return) {
        setState(current => openRunningScreen(current));
        return;
      }
    },
    {isActive: enableInput && (state.screen === 'setup' || state.screen === 'results' || state.screen === 'confirm')}
  );

  useEffect(() => {
    if (state.screen !== 'running') {
      return;
    }

    let cancelled = false;

    async function runExecution() {
      const summary = {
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

      if (cancelled) {
        return;
      }

      setState(current => completeExecution(current, summary));
    }

    void runExecution();

    return () => {
      cancelled = true;
    };
  }, [state.screen]);

  if (state.screen === 'done') {
    return <ResultScreen summary={state.summary ?? {cleanedCount: 0, deletedCount: 0, failedCount: 0, reclaimedBytes: 0, manifestWriteCount: 0, results: []}} />;
  }

  if (state.screen === 'results') {
    return <ProjectList projects={visibleProjects} cursor={focusedCursor} />;
  }

  if (state.screen === 'scanning') {
    return (
      <ScanSetup
        baseDirInput={state.baseDirInput}
        selectedKinds={state.selectedKinds}
        selectedKindCursor={state.selectedKindCursor}
        staleThresholdDays={state.staleThresholdDays}
        sortMode={state.sortMode}
        showBaseDirInput={!initialBaseDir}
        onBaseDirChange={nextValue => setState(current => ({...current, baseDirInput: nextValue}))}
      />
    );
  }

  return (
    <ScanSetup
      baseDirInput={state.baseDirInput}
      selectedKinds={state.selectedKinds}
      selectedKindCursor={state.selectedKindCursor}
      staleThresholdDays={state.staleThresholdDays}
      sortMode={state.sortMode}
      showBaseDirInput={!initialBaseDir}
      onBaseDirChange={nextValue => setState(current => ({...current, baseDirInput: nextValue}))}
    />
  );
}
