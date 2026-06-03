import { readFile } from "node:fs/promises";
import path from "node:path";
import { JsonCacheStore } from "../src/utils/cacheStore.js";

const inputPath = process.argv[2] || path.join("data", "import", "real-notes.json");
const raw = await readFile(inputPath, "utf8");
const notes = JSON.parse(raw);

if (!Array.isArray(notes) || notes.length === 0) {
  throw new Error("Import file must contain a non-empty notes array");
}

const normalizedNotes = notes.map((note, index) => {
  if (!note.title || !note.link) {
    throw new Error(`Note ${index + 1} must include title and link`);
  }

  const now = new Date().toISOString();

  return {
    id: note.id || extractNoteId(note.link) || `manual-${index + 1}`,
    title: note.title,
    cover: note.cover || "",
    likes: Number(note.likes || 0),
    collects: Number(note.collects || 0),
    comments: Number(note.comments || 0),
    link: note.link,
    publishedAt: note.publishedAt || now,
    fetchedAt: now,
    author: note.author || "小红书作者",
    keyword: note.keyword || "崩坏星穹铁道",
    source: "live"
  };
});

const store = new JsonCacheStore(path.join(process.cwd(), "data", "cache", "notes.json"), 15 * 60 * 1000);
await store.write(normalizedNotes, {
  source: "live",
  keywords: ["崩坏星穹铁道", "星穹铁道", "崩铁"],
  errors: [],
  note: "从小红书搜索页逐条打开验证后导入的真实笔记链接；未稳定读取到的互动数据以 0 记录。"
});

console.log(`Imported ${normalizedNotes.length} real notes`);

function extractNoteId(link) {
  try {
    return new URL(link).pathname.match(/\/explore\/([^/]+)/)?.[1] || "";
  } catch {
    return "";
  }
}
