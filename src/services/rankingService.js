const PERIOD_DAYS = {
  day: 1,
  week: 7,
  month: 30
};

export function buildRanking(notes, period, now = new Date()) {
  const days = PERIOD_DAYS[period];

  if (!days) {
    throw new Error(`Unsupported ranking period: ${period}`);
  }

  const windowStart = now.getTime() - days * 24 * 60 * 60 * 1000;

  return notes
    .filter((note) => {
      const timestamp = getComparableTime(note);
      return timestamp >= windowStart && timestamp <= now.getTime();
    })
    .map((note) => ({
      ...note,
      heat: calculateHeat(note, now)
    }))
    .sort((left, right) => {
      if (right.heat !== left.heat) {
        return right.heat - left.heat;
      }

      return totalInteractions(right) - totalInteractions(left);
    })
    .map((note, index) => ({
      ...note,
      rank: index + 1
    }));
}

export function calculateHeat(note, now = new Date()) {
  const likes = Number(note.likes || 0);
  const collects = Number(note.collects || 0);
  const comments = Number(note.comments || 0);
  if (likes + collects + comments === 0) {
    return 0;
  }

  const engagement = likes * 1 + collects * 1.7 + comments * 2.4;
  const ageHours = Math.max(1, (now.getTime() - getComparableTime(note)) / (60 * 60 * 1000));
  const decay = Math.max(0.28, 1 / (1 + ageHours / 36));
  const conversationBoost = Math.log10(comments + 10) * 90;

  return Math.round(engagement * decay + conversationBoost);
}

export function summarizeRankings(notes, now = new Date()) {
  return Object.fromEntries(
    Object.keys(PERIOD_DAYS).map((period) => [period, buildRanking(notes, period, now).slice(0, 20)])
  );
}

function getComparableTime(note) {
  const published = new Date(note.publishedAt || note.fetchedAt);
  const fetched = new Date(note.fetchedAt);

  if (!Number.isNaN(published.getTime())) {
    return published.getTime();
  }

  if (!Number.isNaN(fetched.getTime())) {
    return fetched.getTime();
  }

  return Date.now();
}

function totalInteractions(note) {
  return Number(note.likes || 0) + Number(note.collects || 0) + Number(note.comments || 0);
}
