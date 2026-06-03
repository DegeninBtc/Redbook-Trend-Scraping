const periods = {
  day: "日榜",
  week: "周榜",
  month: "月榜"
};

let currentPeriod = "day";
let currentPayload = null;

const rankingList = document.querySelector("#rankingList");
const emptyState = document.querySelector("#emptyState");
const sourceStatus = document.querySelector("#sourceStatus");
const refreshButton = document.querySelector("#refreshButton");
const tabButtons = [...document.querySelectorAll(".tab-button")];

const metricTotal = document.querySelector("#metricTotal");
const metricEngagement = document.querySelector("#metricEngagement");
const metricHeat = document.querySelector("#metricHeat");
const metricUpdated = document.querySelector("#metricUpdated");

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentPeriod = button.dataset.period;
    tabButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    loadRanking(currentPeriod);
  });
});

refreshButton.addEventListener("click", async () => {
  await refreshScrape();
});

loadRanking(currentPeriod);

async function loadRanking(period) {
  setBusy(true);

  try {
    const response = await fetch(`/api/rankings?period=${period}`);
    const payload = await parseJsonResponse(response);
    currentPayload = payload;
    render(payload.notes, payload.meta);
  } catch (error) {
    render([], { source: "live", cached: false, error: error.message });
    showToast(error.message);
  } finally {
    setBusy(false);
  }
}

async function refreshScrape() {
  setBusy(true, "抓取中");

  try {
    const response = await fetch("/api/scrape", { method: "POST" });
    const payload = await parseJsonResponse(response);
    await loadRanking(currentPeriod);
    showToast(payload.meta?.error || "榜单已更新");
  } catch (error) {
    showToast(error.message);
  } finally {
    setBusy(false);
  }
}

function render(notes, meta) {
  const rankedNotes = Array.isArray(notes) ? notes : [];
  rankingList.replaceChildren(...rankedNotes.map(renderCard));
  emptyState.textContent = meta?.error || "暂无符合当前周期的真实笔记";
  emptyState.hidden = rankedNotes.length > 0;

  const totalEngagement = rankedNotes.reduce((sum, note) => sum + note.likes + note.collects + note.comments, 0);
  const topHeat = rankedNotes[0]?.heat || 0;

  metricTotal.textContent = formatNumber(rankedNotes.length);
  metricEngagement.textContent = formatNumber(totalEngagement);
  metricHeat.textContent = formatNumber(topHeat);
  metricUpdated.textContent = formatTime(meta?.updatedAt);

  const source = meta?.source || "unknown";
  const sourceLabel = source === "mock" ? "样例数据（非真实笔记）" : "真实抓取";
  const cached = meta?.cached ? "缓存" : "实时";
  sourceStatus.textContent = `${sourceLabel} · ${cached} · ${periods[currentPeriod]}`;

  if (meta?.error || meta?.stale) {
    showToast(meta.error || "抓取源暂不可用，正在使用缓存数据");
  }
}

function renderCard(note) {
  const card = document.createElement("a");
  card.className = "rank-card";
  card.href = note.link || "#";
  card.target = "_blank";
  card.rel = "noreferrer";

  if (!note.link || note.source === "mock") {
    card.classList.add("is-disabled");
    card.removeAttribute("target");
    card.addEventListener("click", (event) => event.preventDefault());
  }

  const rankContent = document.createElement("div");
  rankContent.className = "rank-content";

  const rank = document.createElement("span");
  rank.className = `rank-number${note.rank <= 3 ? " top" : ""}`;
  rank.textContent = note.rank;

  const cover = document.createElement("img");
  cover.className = "cover";
  cover.alt = note.title;
  cover.loading = "lazy";
  cover.src = note.cover || "";

  const text = document.createElement("div");
  text.className = "note-text";

  const title = document.createElement("p");
  title.className = "note-title";
  title.textContent = note.title;

  const meta = document.createElement("div");
  meta.className = "note-meta";
  meta.append(
    makeSpan(note.author || "未知作者"),
    makeSpan(note.keyword || "崩坏星穹铁道"),
    makeSpan(formatTime(note.publishedAt))
  );

  text.append(title, meta);
  rankContent.append(rank, cover, text);

  const interactionRow = document.createElement("div");
  interactionRow.className = "interaction-row";
  interactionRow.append(
    renderInteraction("点赞", note.likes),
    renderInteraction("收藏", note.collects),
    renderInteraction("评论", note.comments)
  );

  const heat = document.createElement("div");
  heat.className = "heat";
  heat.textContent = formatNumber(note.heat);

  card.append(rankContent, interactionRow, heat);
  return card;
}

function renderInteraction(label, value) {
  const item = document.createElement("div");
  item.className = "interaction-item";

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  const valueEl = document.createElement("strong");
  valueEl.textContent = formatNumber(value);

  item.append(labelEl, valueEl);
  return item;
}

function makeSpan(text) {
  const span = document.createElement("span");
  span.textContent = text;
  return span;
}

async function parseJsonResponse(response) {
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || payload.error || "请求失败");
  }

  return payload;
}

function setBusy(isBusy, text = "刷新抓取") {
  refreshButton.disabled = isBusy;
  refreshButton.textContent = isBusy ? text : "刷新抓取";
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.append(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function formatNumber(value) {
  const number = Number(value || 0);

  if (number >= 10000) {
    return `${(number / 10000).toFixed(number >= 100000 ? 0 : 1)}万`;
  }

  return new Intl.NumberFormat("zh-CN").format(number);
}

function formatTime(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}
