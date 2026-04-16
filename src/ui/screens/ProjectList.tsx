import React from 'react';
import {Box, Text} from 'ink';
import {PROJECT_KIND_CATALOG} from '../../domain/projectTypes';
import {EnrichedProject} from '../../domain/types';

function actionLabel(project: EnrichedProject) {
  if (project.action === 'clean') return 'Clean generated dirs';
  if (project.action === 'delete') return 'Delete project';
  return 'Skip';
}

export function ProjectList({projects, cursor}: {projects: EnrichedProject[]; cursor: number}) {
  return (
    <Box flexDirection="column">
      <Text>Scan results</Text>
      {projects.map((project, index) => (
        <Text key={project.rootPath} color={index === cursor ? 'cyan' : undefined}>
          {index === cursor ? '› ' : '  '}
          {project.name} | {PROJECT_KIND_CATALOG[project.kind].label} | {project.coldness} | reclaim {project.reclaimableBytes} B | {actionLabel(project)}
        </Text>
      ))}
      <Text>↑/↓ move, → cycle action, a toggle view, s cycle sort, enter confirm.</Text>
    </Box>
  );
}
