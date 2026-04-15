import {stat} from 'node:fs/promises';
import path from 'node:path';
import {PROJECT_KIND_CATALOG} from '../domain/projectTypes';
import {LastUsedSource, ProjectKind} from '../domain/types';

interface EstimateLastUsedResult {
  lastUsedAt: string;
  lastUsedSource: LastUsedSource;
}

interface TimestampCandidate {
  source: LastUsedSource;
  valueMs: number;
}

async function safeStat(targetPath: string) {
  try {
    return await stat(targetPath);
  } catch {
    return null;
  }
}

function isCredibleAtime(atimeMs: number, mtimeMs: number): boolean {
  return atimeMs > 0 && Math.abs(atimeMs - mtimeMs) > 1000;
}

function latest(candidates: TimestampCandidate[]): TimestampCandidate | null {
  return candidates.sort((left, right) => right.valueMs - left.valueMs)[0] ?? null;
}

export async function estimateLastUsed(rootPath: string, kind: ProjectKind): Promise<EstimateLastUsedResult> {
  const rootStats = await safeStat(rootPath);
  const atimeCandidates: TimestampCandidate[] = [];

  if (rootStats && isCredibleAtime(rootStats.atimeMs, rootStats.mtimeMs)) {
    atimeCandidates.push({source: 'atime', valueMs: rootStats.atimeMs});
  }

  const activityCandidates: TimestampCandidate[] = [];
  for (const hint of PROJECT_KIND_CATALOG[kind].activityHints) {
    const stats = await safeStat(path.join(rootPath, hint));
    if (!stats) {
      continue;
    }

    activityCandidates.push({
      source: hint === '.git' ? 'git-activity' : hint === 'src' || hint === 'app' ? 'source-mtime' : 'marker-mtime',
      valueMs: stats.mtimeMs
    });
  }

  const winner = latest(atimeCandidates) ?? latest(activityCandidates);

  if (winner) {
    return {
      lastUsedAt: new Date(winner.valueMs).toISOString(),
      lastUsedSource: winner.source
    };
  }

  return {
    lastUsedAt: new Date().toISOString(),
    lastUsedSource: 'fallback-now'
  };
}
