// Full load: data/raw/all-matches.json → Postgres.
// Run after `npm run fetch:all`. Safe to re-run (upsert by id).
import { readFile } from "node:fs/promises";
import { connectDb, upsertMatches } from "./db.ts";
import type { RawMatch } from "./types.ts";

const matches = JSON.parse(await readFile("data/raw/all-matches.json", "utf8")) as RawMatch[];
console.log(`Read ${matches.length} matches from all-matches.json`);

const db = await connectDb();
try {
  const s = await upsertMatches(db, matches);
  console.log(
    `Upserted: ${s.competitions} competitions, ${s.seasons} seasons, ${s.rounds} rounds, ` +
      `${s.clubs} clubs, ${s.seasonClubs} season clubs, ${s.venues} venues, ${s.skippedNonCpl} non-CPL skipped | ` +
      `matches: ${s.matchesInserted} new, ${s.matchesUpdated} existing (refreshed)`,
  );
} finally {
  await db.end();
}
