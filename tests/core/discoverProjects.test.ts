import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';
import {discoverProjects} from '../../src/core/discoverProjects';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.map(root => rm(root, {recursive: true, force: true})));
  roots.length = 0;
});

describe('discoverProjects', () => {
  it('finds supported roots, respects selected kinds, and prunes heavy directories', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-scan-'));
    roots.push(root);

    await mkdir(path.join(root, 'node-app', 'node_modules', 'ignored-child'), {recursive: true});
    await writeFile(path.join(root, 'node-app', 'package.json'), '{}');
    await writeFile(path.join(root, 'node-app', 'node_modules', 'ignored-child', 'package.json'), '{}');

    await mkdir(path.join(root, 'python-app'), {recursive: true});
    await writeFile(path.join(root, 'python-app', 'pyproject.toml'), '[project]\nname = "python-app"');

    await mkdir(path.join(root, 'notes'), {recursive: true});
    await writeFile(path.join(root, 'notes', 'README.md'), '# not a project');

    const projects = await discoverProjects(root, ['node', 'python']);
    const printable = projects.map(project => `${project.kind}:${path.basename(project.rootPath)}`).sort();

    expect(printable).toEqual(['node:node-app', 'python:python-app']);
  });
});
