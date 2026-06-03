export function parseInteractionCount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (!value) {
    return 0;
  }

  const text = String(value).replace(/,/g, "").trim();
  const match = text.match(/([\d.]+)/);

  if (!match) {
    return 0;
  }

  const base = Number(match[1]);

  if (!Number.isFinite(base)) {
    return 0;
  }

  if (text.includes("万")) {
    return Math.round(base * 10000);
  }

  if (/[kK]/.test(text)) {
    return Math.round(base * 1000);
  }

  return Math.round(base);
}
