import {describe, expect, it} from 'vitest';
import {
  PROJECT_KIND_OPTIONS,
  PRUNED_DIR_NAMES,
  PROJECT_KIND_CATALOG,
  detectProjectKind
} from '../../src/domain/projectTypes';

describe('projectTypes', () => {
  it('detects supported project kinds from primary markers', () => {
    expect(detectProjectKind(new Set(['package.json']))).toBe('node');
    expect(detectProjectKind(new Set(['pyproject.toml']))).toBe('python');
    expect(detectProjectKind(new Set(['pom.xml']))).toBe('java');
    expect(detectProjectKind(new Set(['go.mod']))).toBe('go');
    expect(detectProjectKind(new Set(['Cargo.toml']))).toBe('rust');
  });

  it('returns null for directories without a supported primary marker', () => {
    expect(detectProjectKind(new Set(['README.md', 'notes.txt']))).toBeNull();
  });

  it('declares the generated dirs for each supported project kind', () => {
    expect(PROJECT_KIND_CATALOG.node.generatedDirs).toEqual(['node_modules']);
    expect(PROJECT_KIND_CATALOG.python.generatedDirs).toEqual(['.venv', 'venv', '__pycache__']);
    expect(PROJECT_KIND_CATALOG.java.generatedDirs).toEqual(['target', 'build', '.gradle']);
    expect(PROJECT_KIND_CATALOG.rust.generatedDirs).toEqual(['target']);
    expect(PROJECT_KIND_CATALOG.go.generatedDirs).toEqual([]);
  });

  it('keeps the project-type options in UI order and heavy directories pruned', () => {
    expect(PROJECT_KIND_OPTIONS).toEqual(['node', 'python', 'java', 'go', 'rust']);
    expect(PRUNED_DIR_NAMES.has('node_modules')).toBe(true);
    expect(PRUNED_DIR_NAMES.has('.git')).toBe(true);
    expect(PRUNED_DIR_NAMES.has('__pycache__')).toBe(true);
  });
});
