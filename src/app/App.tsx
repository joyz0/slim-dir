import React, {useMemo, useState} from 'react';
import {createInitialState} from './state';
import {ScanSetup} from '../ui/screens/ScanSetup';

export interface AppProps {
  initialBaseDir?: string;
}

export function App({initialBaseDir}: AppProps) {
  const [state, setState] = useState(() => createInitialState(initialBaseDir));
  const showBaseDirInput = useMemo(() => !initialBaseDir, [initialBaseDir]);

  return (
    <ScanSetup
      baseDirInput={state.baseDirInput}
      selectedKinds={state.selectedKinds}
      selectedKindCursor={state.selectedKindCursor}
      staleThresholdDays={state.staleThresholdDays}
      sortMode={state.sortMode}
      showBaseDirInput={showBaseDirInput}
      onBaseDirChange={nextValue => setState(current => ({...current, baseDirInput: nextValue}))}
    />
  );
}
