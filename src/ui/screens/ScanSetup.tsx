import React from 'react';
import {Box, Text} from 'ink';
import TextInput from 'ink-text-input';
import {PROJECT_KIND_CATALOG, PROJECT_KIND_OPTIONS} from '../../domain/projectTypes';
import {ProjectKind} from '../../domain/types';
import {MultiSelectList} from '../components/MultiSelectList';

export interface ScanSetupProps {
  baseDirInput: string;
  selectedKinds: ProjectKind[];
  selectedKindCursor: number;
  staleThresholdDays: number;
  sortMode: string;
  showBaseDirInput: boolean;
  onBaseDirChange: (nextValue: string) => void;
}

export function ScanSetup({
  baseDirInput,
  selectedKinds,
  selectedKindCursor,
  staleThresholdDays,
  sortMode,
  showBaseDirInput,
  onBaseDirChange
}: ScanSetupProps) {
  const items = PROJECT_KIND_OPTIONS.map((kind, index) => ({
    label: PROJECT_KIND_CATALOG[kind].label,
    selected: selectedKinds.includes(kind),
    focused: index === selectedKindCursor
  }));

  return (
    <Box flexDirection="column">
      <Text>Slim</Text>
      <Text>Project types</Text>
      {showBaseDirInput ? <TextInput value={baseDirInput} onChange={onBaseDirChange} /> : <Text>{baseDirInput}</Text>}
      <MultiSelectList items={items} />
      <Text>Threshold: {staleThresholdDays} days</Text>
      <Text>Sort: {sortMode}</Text>
      <Text>Space toggles a language. Enter starts scanning.</Text>
    </Box>
  );
}
