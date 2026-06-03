import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export class JsonCacheStore {
  constructor(filePath, ttlMs) {
    this.filePath = filePath;
    this.ttlMs = ttlMs;
  }

  async read() {
    try {
      const raw = await readFile(this.filePath, "utf8");
      const payload = JSON.parse(raw);
      const ageMs = Date.now() - new Date(payload.updatedAt).getTime();

      return {
        ...payload,
        fresh: Number.isFinite(ageMs) && ageMs <= this.ttlMs
      };
    } catch {
      return null;
    }
  }

  async write(notes, meta = {}) {
    await mkdir(path.dirname(this.filePath), { recursive: true });

    const payload = {
      updatedAt: new Date().toISOString(),
      notes,
      meta
    };

    await writeFile(this.filePath, JSON.stringify(payload, null, 2), "utf8");
    return payload;
  }
}
