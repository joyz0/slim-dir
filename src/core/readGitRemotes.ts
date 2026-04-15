import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';

async function resolveGitConfigPath(rootPath: string): Promise<string | null> {
  const dotGitPath = path.join(rootPath, '.git');
  const dotGitStats = await stat(dotGitPath).catch(() => null);
  if (!dotGitStats) {
    return null;
  }

  if (dotGitStats.isDirectory()) {
    return path.join(dotGitPath, 'config');
  }

  if (dotGitStats.isFile()) {
    const contents = await readFile(dotGitPath, 'utf8');
    const match = contents.match(/gitdir:\s*(.+)/i);
    if (!match) {
      return null;
    }
    return path.resolve(rootPath, match[1].trim(), 'config');
  }

  return null;
}

export async function readGitRemotes(rootPath: string): Promise<Record<string, string>> {
  const configPath = await resolveGitConfigPath(rootPath);
  if (!configPath) {
    return {};
  }

  const contents = await readFile(configPath, 'utf8').catch(() => '');
  const remotes: Record<string, string> = {};
  let activeRemote: string | null = null;

  for (const line of contents.split(/\r?\n/)) {
    const remoteHeader = line.match(/^\[remote\s+"(.+)"\]$/);
    if (remoteHeader) {
      activeRemote = remoteHeader[1];
      continue;
    }

    const urlMatch = line.match(/^\s*url\s*=\s*(.+)$/);
    if (activeRemote && urlMatch) {
      remotes[activeRemote] = urlMatch[1].trim();
      activeRemote = null;
    }
  }

  return remotes;
}
