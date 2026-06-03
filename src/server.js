import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { JsonCacheStore } from "./utils/cacheStore.js";
import { RateLimitedHttpClient } from "./utils/httpClient.js";
import { MockRedbookSource } from "./scraper/sources/mockSource.js";
import { LiveRedbookSource } from "./scraper/sources/liveRedbookSource.js";
import { RedbookScraper } from "./scraper/redbookScraper.js";
import { buildRanking, summarizeRankings } from "./services/rankingService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");
const publicDir = path.join(rootDir, "public");

const source = createSource();
const scraper = new RedbookScraper({
  source,
  cacheStore: new JsonCacheStore(path.join(rootDir, "data", "cache", "notes.json"), config.cacheTtlMs),
  keywords: config.keywords,
  cacheTtlMs: config.cacheTtlMs
});

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApi(request, response, url);
      return;
    }

    await serveStatic(response, url.pathname);
  } catch (error) {
    sendJson(response, 500, {
      error: "Internal Server Error",
      message: error.message
    });
  }
});

server.listen(config.port, () => {
  console.log(`Redbook trend app running at http://localhost:${config.port}`);
});

function createSource() {
  if (config.source === "mock") {
    return new MockRedbookSource();
  }

  if (config.source !== "live") {
    console.warn(`Unknown REDBOOK_SOURCE "${config.source}", falling back to live source.`);
  }

  return new LiveRedbookSource({
    httpClient: new RateLimitedHttpClient({
      minIntervalMs: config.requestMinIntervalMs,
      timeoutMs: config.requestTimeoutMs,
      retries: 2
    }),
    cookie: config.redbookCookie
  });
}

async function getNotesPayload({ force = false } = {}) {
  try {
    return await scraper.getNotes({ force });
  } catch (error) {
    return {
      notes: [],
      meta: {
        source: source.name,
        keywords: config.keywords,
        cached: false,
        updatedAt: null,
        error: `未抓取到真实小红书笔记：${error.message}`
      }
    };
  }
}

async function buildRankingsPayload({ force = false, period = "" } = {}) {
  const payload = await getNotesPayload({ force });

  if (period) {
    return {
      period,
      notes: buildRanking(payload.notes, period),
      meta: payload.meta
    };
  }

  return {
    rankings: summarizeRankings(payload.notes),
    meta: payload.meta
  };
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, 200, {
      ok: true,
      source: source.name,
      keywords: config.keywords,
      generatedAt: new Date().toISOString()
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/notes") {
    const payload = await getNotesPayload();
    sendJson(response, 200, payload);
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/rankings") {
    const period = url.searchParams.get("period");

    if (period) {
      if (!isRankingPeriod(period)) {
        sendJson(response, 400, {
          error: "Bad Request",
          message: "period must be one of: day, week, month"
        });
        return;
      }

      sendJson(response, 200, await buildRankingsPayload({ period }));
      return;
    }

    sendJson(response, 200, await buildRankingsPayload());
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/scrape") {
    const payload = await getNotesPayload({ force: true });
    sendJson(response, 200, {
      notes: payload.notes,
      rankings: summarizeRankings(payload.notes),
      meta: payload.meta
    });
    return;
  }

  sendJson(response, 404, {
    error: "Not Found"
  });
}

async function serveStatic(response, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(publicDir, safePath));

  if (!filePath.startsWith(publicDir)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  try {
    const content = await readFile(filePath);
    response.writeHead(200, {
      "content-type": getContentType(filePath),
      "cache-control": "no-store"
    });
    response.end(content);
  } catch {
    sendJson(response, 404, { error: "Not Found" });
  }
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(JSON.stringify(payload));
}

function isRankingPeriod(period) {
  return ["day", "week", "month"].includes(period);
}

function getContentType(filePath) {
  const ext = path.extname(filePath);
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml"
  };

  return types[ext] || "application/octet-stream";
}
