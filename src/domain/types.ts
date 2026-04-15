export type ProjectKind = 'node' | 'python' | 'java' | 'go' | 'rust';
export type Coldness = 'cold' | 'very-cold' | 'extremely-cold';
export type ProjectAction = 'skip' | 'clean' | 'delete';
export type LastUsedSource = 'atime' | 'git-activity' | 'source-mtime' | 'marker-mtime' | 'fallback-now';
export type SortMode = 'last-used' | 'reclaimable' | 'total-size';
export type ViewMode = 'stale-only' | 'all';

export interface DiscoveredProject {
  name: string;
  rootPath: string;
  kind: ProjectKind;
  markers: string[];
}

export interface GeneratedDirCandidate {
  name: string;
  absolutePath: string;
  sizeBytes: number;
}

export interface EnrichedProject extends DiscoveredProject {
  lastUsedAt: string;
  lastUsedSource: LastUsedSource;
  coldness: Coldness;
  totalBytes: number;
  reclaimableBytes: number;
  generatedDirs: GeneratedDirCandidate[];
  remotes: Record<string, string>;
  preferredCloneUrl?: string;
  action: ProjectAction;
}

export interface ManifestEntry {
  projectName: string;
  originalPath: string;
  language: ProjectKind;
  deletedAt: string;
  lastUsedAt: string;
  reclaimedBytes: number;
  remotes: Record<string, string>;
  preferredCloneUrl?: string;
}

export interface ExecutionResult {
  projectName: string;
  action: ProjectAction;
  success: boolean;
  reclaimedBytes: number;
  errorMessage?: string;
}

export interface ExecutionSummary {
  cleanedCount: number;
  deletedCount: number;
  failedCount: number;
  reclaimedBytes: number;
  manifestWriteCount: number;
  results: ExecutionResult[];
}
