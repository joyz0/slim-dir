import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, describe, expect, it} from 'vitest';
import {readGitRemotes} from '../../src/core/readGitRemotes';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.map(root => rm(root, {recursive: true, force: true})));
  roots.length = 0;
});

describe('readGitRemotes', () => {
  it('reads named remotes from a git config file', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'slim-git-'));
    roots.push(root);

    await mkdir(path.join(root, '.git'), {recursive: true});
    await writeFile(
      path.join(root, '.git', 'config'),
      '[remote "origin"]\n\turl = git@github.com:example/app.git\n[remote "upstream"]\n\turl = https://github.com/example/upstream.git\n'
    );

    await expect(readGitRemotes(root)).resolves.toEqual({
      origin: 'git@github.com:example/app.git',
      upstream: 'https://github.com/example/upstream.git'
    });
  });
});
