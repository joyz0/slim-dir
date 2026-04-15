import {Dirent} from 'node:fs';
import {opendir, stat} from 'node:fs/promises';
import path from 'node:path';
import pLimit from 'p-limit';
import {PROJECT_KIND_CATALOG} from '../domain/projectTypes';
import {Coldness, DiscoveredProject, EnrichedProject, ProjectKind, SortMode, ViewMode} from '../domain/types';
import {estimateLastUsed} from './estimateLastUsed';

const sizeLimit = pLimit(16);

async function readEntries(currentPath: string): Promise<Dirent[]> {
  const dir = await opendir(currentPath);
  const entries: Dirent[] = [];
  for await (const entry of dir) {
    entries.push(entry);
  }
  return entries;
}

async function getDirectorySize(targetPath: string): Promise<number> {
  let total = 0;
  let entries: Dirent[];

  try {
    entries = await readEntries(targetPath);
  } catch {
    const fileStats = await stat(targetPath).catch(() => null);
    return fileStats?.size ?? 0;
  }

  await Promise.all(
    entries.map(entry =>
      sizeLimit(async () => {
        const absolutePath = path.join(targetPath, entry.name);
        if (entry.isDirectory() && !entry.isSymbolicLink()) {
          total += await getDirectorySize(absolutePath);
          return;
        }

        if (entry.isFile()) {
          const fileStats = await stat(absolutePath).catch(() => null);
          total += fileStats?.size ?? 0;
        }
      })
    )
  );

  return total;
}

function daysSince(timestamp: string, now: Date): number {
  return (now.getTime() - new Date(timestamp).getTime()) / (1000 * 60 * 60 * 24);
}

export function classifyColdness(lastUsedAt: string, now = new Date()): Coldness {
  const unusedDays = daysSince(lastUsedAt, now);
  if (unusedDays >= 180) {
    return 'extremely-cold';
  }
  if (unusedDays >= 90) {
    return 'very-cold';
  }
  return 'cold';
}

async function findGeneratedDirs(rootPath: string, kind: ProjectKind) {
  const dirs = PROJECT_KIND_CATALOG[kind].generatedDirs;
  const results: EnrichedProject['generatedDirs'] = [];

  for (const dirName of dirs) {
    const absolutePath = path.join(rootPath, dirName);
    const sizeBytes = await getDirectorySize(absolutePath).catch(() => 0);
    if (sizeBytes > 0) {
      results.push({name: dirName, absolutePath, sizeBytes});
    }
  }

  return results;
}

export async function enrichProject(
  project: DiscoveredProject,
  options: {staleThresholdDays: number; now?: Date}
): Promise<EnrichedProject> {
  const now = options.now ?? new Date();
  const {lastUsedAt, lastUsedSource} = await estimateLastUsed(project.rootPath, project.kind);
  const generatedDirs = await findGeneratedDirs(project.rootPath, project.kind);
  const totalBytes = await getDirectorySize(project.rootPath);
  const reclaimableBytes = generatedDirs.reduce((sum, dir) => sum + dir.sizeBytes, 0);

  return {
    ...project,
    lastUsedAt,
    lastUsedSource,
    coldness: classifyColdness(lastUsedAt, now),
    totalBytes,
    reclaimableBytes,
    generatedDirs,
    remotes: {},
    action: 'skip'
  };
}

export function filterProjects(projects: EnrichedProject[], viewMode: ViewMode, staleThresholdDays: number, now = new Date()) {
  if (viewMode === 'all') {
    return [...projects];
  }

  return projects.filter(project => daysSince(project.lastUsedAt, now) >= staleThresholdDays);
}

export function sortProjects(projects: EnrichedProject[], sortMode: SortMode) {
  const copy = [...projects];

  if (sortMode === 'reclaimable') {
    return copy.sort((left, right) => right.reclaimableBytes - left.reclaimableBytes);
  }

  if (sortMode === 'total-size') {
    return copy.sort((left, right) => right.totalBytes - left.totalBytes);
  }

  return copy.sort((left, right) => new Date(left.lastUsedAt).getTime() - new Date(right.lastUsedAt).getTime());
}
