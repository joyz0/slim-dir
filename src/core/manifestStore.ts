import {mkdir, readFile, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {ManifestEntry} from '../domain/types';

export class ManifestStore {
  constructor(private readonly dataDir = path.join(os.homedir(), 'Library', 'Application Support', 'slim')) {}

  private get manifestPath() {
    return path.join(this.dataDir, 'removed-projects.json');
  }

  async readAll(): Promise<ManifestEntry[]> {
    const contents = await readFile(this.manifestPath, 'utf8').catch(() => '[]');
    return JSON.parse(contents) as ManifestEntry[];
  }

  async append(entry: ManifestEntry): Promise<void> {
    await mkdir(this.dataDir, {recursive: true});
    const existing = await this.readAll();
    existing.push(entry);
    await writeFile(this.manifestPath, JSON.stringify(existing, null, 2));
  }
}
