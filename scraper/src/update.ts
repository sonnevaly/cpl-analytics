// Daily update: fetch only the newest pages and upsert them into Postgres.
// Results are newest-first, so pages 1–2 (40 matches) cover well over a week of games.
//
//   npm run update        → pages 1–2
//   npm run update -- 5   → pages 1–5 (e.g. after a few days offline)
//
// Matches edited long after they were played won't be on pages 1–2.
// For those, do a full refresh now and then: npm run fetch:all && npm run load:db
import { setTimeout as sleep } from "node:timers/promises";
import { DELAY_MS, fetchPage } from "./api.ts";
import { connectDb, upsertMatches } from "./db.ts";
import type { RawMatch } from "./types.ts";

const pages = Number(process.argv[2] ?? 2);
if (!Number.isInteger(pages) || pages < 1 || pages > 100) {
  throw new Error(`Pages must be a whole number from 1 to 100, got "${process.argv[2]}"`);
}

const started = new Date();
console.log(`[${started.toISOString()}] update: fetching pages 1–${pages}`);

// Fetch everything first, THEN write. If the website fails, the DB isn't touched at all.
const matches = new Map<number, RawMatch>();
for (let page = 1; page <= pages; page++) {
  const data = await fetchPage(page);
  for (const m of data.matches.data) matches.set(m.id, m);
  if (page >= data.matches.last_page) break; // fewer pages exist than asked for
  if (page < pages) await sleep(DELAY_MS);
}

const db = await connectDb();
try {
  const s = await upsertMatches(db, [...matches.values()]);
  const secs = ((Date.now() - started.getTime()) / 1000).toFixed(1);
  console.log(
    `update done in ${secs}s: ${matches.size} matches checked → ` +
      `${s.matchesInserted} new, ${s.matchesUpdated} existing (refreshed), ${s.skippedNonCpl} non-CPL skipped`,
  );
} finally {
  await db.end();
}
