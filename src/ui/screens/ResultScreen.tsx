import React from 'react';
import {Box, Text} from 'ink';
import {ExecutionSummary} from '../../domain/types';

export function ResultScreen({summary}: {summary: ExecutionSummary}) {
  return (
    <Box flexDirection="column">
      <Text>Run complete</Text>
      <Text>Generated dirs cleaned: {summary.cleanedCount}</Text>
      <Text>Projects deleted: {summary.deletedCount}</Text>
      <Text>Failures: {summary.failedCount}</Text>
      <Text>Reclaimed bytes: {summary.reclaimedBytes}</Text>
      <Text>Manifest entries written: {summary.manifestWriteCount}</Text>
      {summary.results.map(result => (
        <Text key={`${result.projectName}-${result.action}`} color={result.success ? 'green' : 'red'}>
          {result.projectName}: {result.success ? 'ok' : result.errorMessage}
        </Text>
      ))}
    </Box>
  );
}
