import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface StoredFileMeta {
  originalName: string;
  type: string; // e.g. "pdf" | "docx"
  mimeType: string;
  sizeBytes: number;
}

/**
 * Local-disk file storage shared by all modules.
 * Layout: <STORAGE_DIR>/<bucket>/<userId>/<fileId>.bin (+ <fileId>.json metadata)
 *  - files are always saved as inert ".bin" blobs, never with the user's extension or name
 *  - fileId is a server-generated UUID; userId comes from the verified JWT
 *  - a user can only ever read files inside their own folder
 */
@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = path.resolve(config.get<string>('STORAGE_DIR') ?? './storage');
  }

  async save(userId: string, bucket: string, buffer: Buffer, meta: StoredFileMeta): Promise<string> {
    const fileId = randomUUID();
    const dir = this.dir(userId, bucket);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${fileId}.bin`), buffer);
    await fs.writeFile(path.join(dir, `${fileId}.json`), JSON.stringify(meta));
    return fileId;
  }

  async read(userId: string, bucket: string, fileId: string): Promise<{ buffer: Buffer; meta: StoredFileMeta }> {
    if (!UUID_RE.test(fileId)) throw new NotFoundException('File not found');
    const dir = this.dir(userId, bucket);
    try {
      const [buffer, metaRaw] = await Promise.all([
        fs.readFile(path.join(dir, `${fileId}.bin`)),
        fs.readFile(path.join(dir, `${fileId}.json`), 'utf8'),
      ]);
      return { buffer, meta: JSON.parse(metaRaw) as StoredFileMeta };
    } catch {
      throw new NotFoundException('File not found');
    }
  }

  async remove(userId: string, bucket: string, fileId: string): Promise<void> {
    if (!UUID_RE.test(fileId)) return;
    const dir = this.dir(userId, bucket);
    await Promise.all([
      fs.rm(path.join(dir, `${fileId}.bin`), { force: true }),
      fs.rm(path.join(dir, `${fileId}.json`), { force: true }),
    ]);
  }

  private dir(userId: string, bucket: string) {
    if (!UUID_RE.test(userId) || !/^[a-z0-9-]+$/.test(bucket)) throw new NotFoundException('File not found');
    return path.join(this.root, bucket, userId);
  }
}
