import { parseInteractionCount } from "../../utils/number.js";

const SEARCH_URL = "https://www.xiaohongshu.com/search_result";

export class LiveRedbookSource {
  constructor({ httpClient, cookie = "" }) {
    this.name = "live";
    this.httpClient = httpClient;
    this.cookie = cookie;
  }

  async search({ keyword }) {
    const url = new URL(SEARCH_URL);
    url.searchParams.set("keyword", keyword);
    url.searchParams.set("source", "web_search_result_notes");

    const html = await this.httpClient.getText(url.toString(), {
      headers: {
        "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
        "cache-control": "no-cache",
        "cookie": this.cookie,
        "user-agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/124 Safari/537.36 RedbookTrendMonitor/0.1"
      }
    });

    return extractNotesFromHtml(html, keyword);
  }
}

export function extractNotesFromHtml(html, keyword) {
  const notes = [];
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .filter((script) => /note|display_title|liked_count|xsec_token/i.test(script));

  for (const script of scripts) {
    const parsed = tryParseHydrationScript(script);
    if (!parsed) {
      continue;
    }

    walk(parsed, (value) => {
      const note = normalizeLiveNote(value, keyword);
      if (note) {
        notes.push(note);
      }
    });
  }

  return dedupeNotes([...notes, ...extractNotesFromAnchors(html, keyword)]);
}

function tryParseHydrationScript(script) {
  const candidates = [
    script.match(/window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});?\s*$/)?.[1],
    script.match(/window\.__INITIAL_STATE__\s*=\s*"([\s\S]*?)";?\s*$/)?.[1],
    script.trim().startsWith("{") ? script.trim() : ""
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const unescaped = candidate
        .replace(/undefined/g, "null")
        .replace(/\\u002F/g, "/");

      return JSON.parse(unescaped);
    } catch {
      continue;
    }
  }

  return null;
}

function walk(value, visitor, seen = new WeakSet()) {
  if (!value || typeof value !== "object") {
    return;
  }

  if (seen.has(value)) {
    return;
  }

  seen.add(value);
  visitor(value);

  if (Array.isArray(value)) {
    value.forEach((item) => walk(item, visitor, seen));
    return;
  }

  Object.values(value).forEach((item) => walk(item, visitor, seen));
}

function normalizeLiveNote(value, keyword) {
  const card = value.note_card || value.noteCard || value;
  const id = value.id || value.note_id || value.noteId || card.note_id || card.id;
  const title = card.display_title || card.title || value.display_title || value.title;
  const xsecToken = value.xsec_token || value.xsecToken || card.xsec_token || card.xsecToken || "";

  if (!id || !title) {
    return null;
  }

  const interactInfo = card.interact_info || card.interactInfo || value.interact_info || {};
  const imageList = card.image_list || card.imageList || value.image_list || [];
  const firstImage = Array.isArray(imageList) ? imageList[0] : null;
  const cover =
    firstImage?.url_default ||
    firstImage?.url_pre ||
    firstImage?.url ||
    card.cover?.url_default ||
    card.cover?.url ||
    "";

  return {
    id: String(id),
    title: stripHtml(title),
    cover,
    likes: parseInteractionCount(interactInfo.liked_count || interactInfo.like_count || card.liked_count),
    collects: parseInteractionCount(interactInfo.collected_count || interactInfo.collect_count || card.collected_count),
    comments: parseInteractionCount(interactInfo.comment_count || card.comment_count),
    link: buildNoteLink(id, xsecToken),
    publishedAt: parsePublishTime(card.time || card.publish_time || value.time),
    author: card.user?.nickname || card.user_info?.nickname || value.user?.nickname || "小红书作者",
    keyword,
    source: "live"
  };
}

function extractNotesFromAnchors(html, keyword) {
  const notes = [];
  const pattern = /<a\b[^>]*href=["']([^"']*\/explore\/([^"'?#/]+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(pattern)) {
    const rawHref = decodeHtmlEntities(match[1]);
    const id = decodeHtmlEntities(match[2]);
    const innerHtml = match[3];
    const title = cleanText(stripHtml(innerHtml));

    if (!id || title.length < 2) {
      continue;
    }

    const link = normalizeHref(rawHref);
    const url = new URL(link);

    notes.push({
      id,
      title,
      cover: extractImageUrl(innerHtml),
      likes: 0,
      collects: 0,
      comments: 0,
      link: buildNoteLink(id, url.searchParams.get("xsec_token") || ""),
      publishedAt: "",
      author: "小红书作者",
      keyword,
      source: "live"
    });
  }

  return notes;
}

function buildNoteLink(id, xsecToken = "") {
  const url = new URL(`https://www.xiaohongshu.com/explore/${id}`);

  if (xsecToken) {
    url.searchParams.set("xsec_token", xsecToken);
    url.searchParams.set("xsec_source", "pc_search");
  }

  return url.toString();
}

function normalizeHref(href) {
  if (href.startsWith("https://")) {
    return href;
  }

  if (href.startsWith("//")) {
    return `https:${href}`;
  }

  return new URL(href, "https://www.xiaohongshu.com").toString();
}

function extractImageUrl(html) {
  const src = html.match(/<img\b[^>]*src=["']([^"']+)["']/i)?.[1];
  return src ? decodeHtmlEntities(src) : "";
}

function parsePublishTime(value) {
  if (!value) {
    return "";
  }

  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    const timestamp = numeric > 10_000_000_000 ? numeric : numeric * 1000;
    return new Date(timestamp).toISOString();
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function stripHtml(value) {
  return String(value).replace(/<[^>]+>/g, "").trim();
}

function cleanText(value) {
  return decodeHtmlEntities(value).replace(/\s+/g, " ").trim();
}

function decodeHtmlEntities(value) {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function dedupeNotes(notes) {
  const seen = new Set();
  return notes.filter((note) => {
    const key = note.link || note.id;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
