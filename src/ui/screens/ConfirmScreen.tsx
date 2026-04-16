import React from 'react';
import {Box, Text} from 'ink';

export interface ConfirmScreenProps {
  cleanCount: number;
  deleteCount: number;
  reclaimableBytes: number;
  manifestCount: number;
}

export function ConfirmScreen({cleanCount, deleteCount, reclaimableBytes, manifestCount}: ConfirmScreenProps) {
  return (
    <Box flexDirection="column">
      <Text>Confirm cleanup</Text>
      <Text>Generated-dir cleanups: {cleanCount}</Text>
      <Text color={deleteCount > 0 ? 'yellow' : undefined}>Full-project deletions: {deleteCount}</Text>
      <Text>Estimated reclaimed space: {reclaimableBytes} B</Text>
      <Text>Manifest entries to write: {manifestCount}</Text>
      <Text>Enter runs. Escape returns to the project list.</Text>
    </Box>
  );
}
