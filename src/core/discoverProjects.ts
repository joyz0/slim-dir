import {Dirent} from 'node:fs';
import {opendir} from 'node:fs/promises';
import path from 'node:path';
import pLimit from 'p-limit';
import {PROJECT_KIND_CATALOG, PROJECT_KIND_OPTIONS, PRUNED_DIR_NAMES, detectProjectKind} from '../domain/projectTypes';
import {DiscoveredProject, ProjectKind} from '../domain/types';

const walkLimit = pLimit(32);

async function readEntries(currentPath: string): Promise<Dirent[]> {
  const dir = await opendir(currentPath);
  const entries: Dirent[] = [];

  for await (const entry of dir) {
    entries.push(entry);
  }

  return entries;
}

function projectMarkersForKind(kind: ProjectKind, entryNames: Set<string>): string[] {
  const catalog = PROJECT_KIND_CATALOG[kind];
  return [...catalog.primaryMarkers, ...catalog.supportingMarkers].filter(name => entryNames.has(name));
}

async function walk(currentPath: string, selectedKinds: ProjectKind[], results: DiscoveredProject[]): Promise<void> {
  let entries: Dirent[];

  try {
    entries = await readEntries(currentPath);
  } catch {
    return;
  }

  const entryNames = new Set(entries.map(entry => entry.name));
  const detectedKind = detectProjectKind(entryNames);

  if (detectedKind) {
    if (selectedKinds.includes(detectedKind)) {
      results.push({
        name: path.basename(currentPath),
        rootPath: currentPath,
        kind: detectedKind,
        markers: projectMarkersForKind(detectedKind, entryNames)
      });
    }

    return;
  }

  const children = entries.filter(entry => entry.isDirectory() && !entry.isSymbolicLink() && !PRUNED_DIR_NAMES.has(entry.name));

  await Promise.all(
    children.map(child => walkLimit(() => walk(path.join(currentPath, child.name), selectedKinds, results)))
  );
}

export async function discoverProjects(baseDir: string, selectedKinds: ProjectKind[]): Promise<DiscoveredProject[]> {
  const normalizedKinds = selectedKinds.filter(kind => PROJECT_KIND_OPTIONS.includes(kind));
  const results: DiscoveredProject[] = [];

  await walk(path.resolve(baseDir), normalizedKinds, results);

  return results.sort((left, right) => left.rootPath.localeCompare(right.rootPath));
}
