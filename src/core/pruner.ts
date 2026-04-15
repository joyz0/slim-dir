import {lstat} from 'node:fs/promises';
import path from 'node:path';
import trash from 'trash';
import {EnrichedProject, ExecutionSummary, ManifestEntry, ProjectAction} from '../domain/types';
import {ManifestStore} from './manifestStore';

export interface PrunerDeps {
  trashFn?: (targets: string[]) => Promise<void>;
  manifestStore: ManifestStore;
}

function withinBaseDir(baseDir: string, candidate: string) {
  const relative = path.relative(path.resolve(baseDir), path.resolve(candidate));
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

async function ensureSafeTarget(baseDir: string, targetPath: string) {
  const stats = await lstat(targetPath);
  if (stats.isSymbolicLink()) {
    throw new Error(`Refusing to delete symlink: ${targetPath}`);
  }
  if (!withinBaseDir(baseDir, targetPath)) {
    throw new Error(`Refusing to delete outside baseDir: ${targetPath}`);
  }
}

export function createPruner({trashFn = trash, manifestStore}: PrunerDeps) {
  return {
    async execute(baseDir: string, projects: EnrichedProject[]): Promise<ExecutionSummary> {
      const summary: ExecutionSummary = {
        cleanedCount: 0,
        deletedCount: 0,
        failedCount: 0,
        reclaimedBytes: 0,
        manifestWriteCount: 0,
        results: []
      };

      for (const project of projects) {
        if (project.action === 'skip') {
          continue;
        }

        try {
          const targets = project.action === 'clean'
            ? project.generatedDirs.map(dir => dir.absolutePath)
            : [project.rootPath];

          for (const target of targets) {
            await ensureSafeTarget(baseDir, target);
          }

          if (targets.length > 0) {
            await trashFn(targets);
          }

          const reclaimedBytes = project.action === 'clean' ? project.reclaimableBytes : project.totalBytes;
          summary.reclaimedBytes += reclaimedBytes;

          if (project.action === 'clean') {
            summary.cleanedCount += 1;
          } else {
            summary.deletedCount += 1;
            if (Object.keys(project.remotes).length > 0) {
              const entry: ManifestEntry = {
                projectName: project.name,
                originalPath: project.rootPath,
                language: project.kind,
                deletedAt: new Date().toISOString(),
                lastUsedAt: project.lastUsedAt,
                reclaimedBytes,
                remotes: project.remotes,
                preferredCloneUrl: project.preferredCloneUrl
              };
              await manifestStore.append(entry);
              summary.manifestWriteCount += 1;
            }
          }

          summary.results.push({
            projectName: project.name,
            action: project.action,
            success: true,
            reclaimedBytes
          });
        } catch (error) {
          summary.failedCount += 1;
          summary.results.push({
            projectName: project.name,
            action: project.action as ProjectAction,
            success: false,
            reclaimedBytes: 0,
            errorMessage: error instanceof Error ? error.message : 'Unknown prune error'
          });
        }
      }

      return summary;
    }
  };
}
