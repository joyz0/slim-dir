import {ProjectKind} from './types';

export interface ProjectKindCatalogEntry {
  label: string;
  primaryMarkers: string[];
  supportingMarkers: string[];
  generatedDirs: string[];
  activityHints: string[];
}

export const PROJECT_KIND_OPTIONS: ProjectKind[] = ['node', 'python', 'java', 'go', 'rust'];

export const PROJECT_KIND_CATALOG: Record<ProjectKind, ProjectKindCatalogEntry> = {
  node: {
    label: 'Node.js',
    primaryMarkers: ['package.json'],
    supportingMarkers: ['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock', 'node_modules'],
    generatedDirs: ['node_modules'],
    activityHints: ['.git', 'package.json', 'pnpm-lock.yaml', 'package-lock.json', 'yarn.lock', 'src', 'app']
  },
  python: {
    label: 'Python',
    primaryMarkers: ['pyproject.toml', 'requirements.txt', 'Pipfile'],
    supportingMarkers: ['poetry.lock', '.venv', 'venv'],
    generatedDirs: ['.venv', 'venv', '__pycache__'],
    activityHints: ['.git', 'pyproject.toml', 'requirements.txt', 'Pipfile', 'poetry.lock', 'src', 'app']
  },
  java: {
    label: 'Java',
    primaryMarkers: ['pom.xml', 'build.gradle', 'build.gradle.kts'],
    supportingMarkers: ['.mvn', '.gradle'],
    generatedDirs: ['target', 'build', '.gradle'],
    activityHints: ['.git', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'src']
  },
  go: {
    label: 'Go',
    primaryMarkers: ['go.mod'],
    supportingMarkers: ['go.sum'],
    generatedDirs: [],
    activityHints: ['.git', 'go.mod', 'go.sum', 'cmd', 'internal', 'pkg']
  },
  rust: {
    label: 'Rust',
    primaryMarkers: ['Cargo.toml'],
    supportingMarkers: ['Cargo.lock', 'target'],
    generatedDirs: ['target'],
    activityHints: ['.git', 'Cargo.toml', 'Cargo.lock', 'src']
  }
};

export const PRUNED_DIR_NAMES = new Set([
  'node_modules',
  '.venv',
  'venv',
  'target',
  'build',
  '.gradle',
  '__pycache__',
  '.git'
]);

export function detectProjectKind(entryNames: Set<string>): ProjectKind | null {
  for (const kind of PROJECT_KIND_OPTIONS) {
    if (PROJECT_KIND_CATALOG[kind].primaryMarkers.some(marker => entryNames.has(marker))) {
      return kind;
    }
  }

  return null;
}
