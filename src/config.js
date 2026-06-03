export const config = {
  port: Number(process.env.PORT || 3000),
  source: process.env.REDBOOK_SOURCE || "live",
  redbookCookie: process.env.REDBOOK_COOKIE || "",
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 10000),
  requestMinIntervalMs: Number(process.env.REQUEST_MIN_INTERVAL_MS || 1800),
  cacheTtlMs: Number(process.env.CACHE_TTL_MS || 15 * 60 * 1000),
  keywords: (process.env.REDBOOK_KEYWORDS || "崩坏星穹铁道,星穹铁道,崩铁,Honkai Star Rail")
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean)
};
