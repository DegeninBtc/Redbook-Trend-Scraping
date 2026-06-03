import { JsonCacheStore } from "../utils/cacheStore.js";

export class RedbookScraper {
  constructor({ source, cacheStore, keywords, cacheTtlMs }) {
    this.source = source;
    this.cacheStore = cacheStore || new JsonCacheStore("data/cache/notes.json", cacheTtlMs);
    this.keywords = keywords;
  }

  async getNotes({ force = false } = {}) {
    const cached = await this.cacheStore.read();
    const cacheMatchesSource = cached?.meta?.source === this.source.name;

    if (!force && cacheMatchesSource && cached?.fresh && Array.isArray(cached.notes)) {
      return {
        notes: cached.notes,
        meta: {
          ...cached.meta,
          source: cached.meta?.source || this.source.name,
          cached: true,
          updatedAt: cached.updatedAt
        }
      };
    }

    try {
      return await this.refresh();
    } catch (error) {
      if (cacheMatchesSource && cached?.notes?.length) {
        return {
          notes: cached.notes,
          meta: {
            ...cached.meta,
            source: cached.meta?.source || this.source.name,
            cached: true,
            stale: true,
            updatedAt: cached.updatedAt,
            error: error.message
          }
        };
      }

      throw error;
    }
  }

  async refresh() {
    const batches = [];
    const errors = [];

    for (const keyword of this.keywords) {
      try {
        const results = await this.source.search({ keyword });
        batches.push(...results.map((note) => normalizeNote(note, keyword, this.source.name)));
      } catch (error) {
        errors.push({ keyword, message: error.message });
      }
    }

    const notes = dedupeNotes(batches);

    if (!notes.length) {
      const detail = errors.map((item) => `${item.keyword}: ${item.message}`).join("; ");
      throw new Error(detail || "No notes returned by source");
    }

    const payload = await this.cacheStore.write(notes, {
      source: this.source.name,
      keywords: this.keywords,
      errors
    });

    return {
      notes,
      meta: {
        ...payload.meta,
        cached: false,
        updatedAt: payload.updatedAt
      }
    };
  }
}

function normalizeNote(note, keyword, source) {
  const fetchedAt = new Date().toISOString();

  return {
    id: note.id || stableId(note.link || note.title),
    title: note.title || "未命名笔记",
    cover: note.cover || "",
    likes: toSafeInteger(note.likes),
    collects: toSafeInteger(note.collects),
    comments: toSafeInteger(note.comments),
    link: note.link || "",
    publishedAt: note.publishedAt || fetchedAt,
    fetchedAt,
    author: note.author || "未知作者",
    keyword: note.keyword || keyword,
    source: note.source || source
  };
}

function toSafeInteger(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

function dedupeNotes(notes) {
  const byKey = new Map();

  for (const note of notes) {
    const key = note.link || note.id || `${note.title}-${note.author}`;
    const existing = byKey.get(key);

    if (!existing || totalInteractions(note) > totalInteractions(existing)) {
      byKey.set(key, note);
    }
  }

  return [...byKey.values()];
}

function totalInteractions(note) {
  return note.likes + note.collects + note.comments;
}

function stableId(value) {
  let hash = 0;
  const text = String(value);

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }

  return `note-${Math.abs(hash)}`;
}
