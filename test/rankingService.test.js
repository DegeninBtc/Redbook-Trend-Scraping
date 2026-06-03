import test from "node:test";
import assert from "node:assert/strict";
import { buildRanking, calculateHeat } from "../src/services/rankingService.js";

const now = new Date("2026-06-03T10:00:00.000Z");

test("buildRanking filters notes by period", () => {
  const notes = [
    note("fresh", 2, 100),
    note("week-old", 72, 300),
    note("month-old", 400, 500),
    note("expired", 900, 1000)
  ];

  assert.equal(buildRanking(notes, "day", now).length, 1);
  assert.equal(buildRanking(notes, "week", now).length, 2);
  assert.equal(buildRanking(notes, "month", now).length, 3);
});

test("calculateHeat rewards engagement and recency", () => {
  const fresh = note("fresh", 2, 200);
  const stale = note("stale", 100, 200);
  const bigger = note("bigger", 2, 500);

  assert(calculateHeat(fresh, now) > calculateHeat(stale, now));
  assert(calculateHeat(bigger, now) > calculateHeat(fresh, now));
});

test("calculateHeat is zero when no interactions were captured", () => {
  assert.equal(calculateHeat(note("empty", 2, 0), now), 0);
});

function note(id, ageHours, base) {
  return {
    id,
    title: id,
    likes: base,
    collects: base / 2,
    comments: base / 10,
    publishedAt: new Date(now.getTime() - ageHours * 60 * 60 * 1000).toISOString()
  };
}
