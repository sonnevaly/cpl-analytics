// Reads data/raw/all-matches.json and upserts everything into Postgres.
// Safe to re-run: rows are matched by the website's id (ON CONFLICT (id)),
// so existing rows are updated instead of duplicated.

import { readFile } from "node:fs/promises";
import pg from "pg";

// Load DATABASE_URL from the repo-root .env (Node's built-in loader, no extra package).
process.loadEnvFile("../.env");
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set in .env");

// ---------- Shape of the raw API data (only the fields we use) ----------
// The API sends numbers as strings, so they're typed as string here and cast below.

interface Translation { name: string }
interface RawClub {
  id: number;
  name: string;
  name_km: string | null;
  nick_name: string | null;
  logo_m: string | null;
}
interface RawSeasonClub {
  id: number;
  club_id: string;
  shortcut_name: string;
  name: string;
  club: RawClub;
}
interface RawCompetition { id: number; name: string; slug: string }
interface RawCompetitionSeason {
  id: number;
  competition_id: string;
  name: string;
  competition: RawCompetition;
}
interface RawResult { season_club_id: string; ht: string | null; ft: string | null }
interface RawMatch {
  id: number;
  competition_season_id: string;
  competition_season_round_id: string;
  match_number: string;
  week: string;
  date: string;
  kick_off: string | null;
  venue_id: string;
  status: string;
  home_season_club_id: string;
  away_season_club_id: string;
  is_lineup: string;
  is_match_event: string;
  updated_at: string;
  home_season_club: RawSeasonClub;
  away_season_club: RawSeasonClub;
  venue: { id: number; name: string; translations: Translation[] };
  competition_season_round: { id: number; competition_season: RawCompetitionSeason };
  results: RawResult[];
}

// ---------- Helpers ----------

/** "3" → 3, null/"" → null. Throws on garbage so bad data is noticed, not silently stored. */
function toInt(value: string | number | null): number | null {
  if (value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n)) throw new Error(`Expected an integer, got "${value}"`);
  return n;
}

/** Same as toInt, but the value must exist. */
function req(value: string | number | null, field: string): number {
  const n = toInt(value);
  if (n === null) throw new Error(`Missing required field: ${field}`);
  return n;
}

// ---------- 1. Read the raw file ----------

const matches = JSON.parse(await readFile("data/raw/all-matches.json", "utf8")) as RawMatch[];
console.log(`Read ${matches.length} matches from all-matches.json`);

// ---------- 2. Pull out each entity, de-duplicated by id ----------
// Every match repeats its clubs, venue, season... A Map keyed by id keeps one copy of each.

const competitions = new Map<number, RawCompetition>();
const seasons = new Map<number, RawCompetitionSeason>();
const rounds = new Map<number, number>(); // round id → competition_season id
const clubs = new Map<number, RawClub>();
const seasonClubs = new Map<number, { sc: RawSeasonClub; seasonId: number }>();
const venues = new Map<number, string>();

for (const m of matches) {
  const season = m.competition_season_round.competition_season;
  competitions.set(season.competition.id, season.competition);
  seasons.set(season.id, season);
  rounds.set(m.competition_season_round.id, season.id);
  venues.set(m.venue.id, m.venue.name);
  for (const sc of [m.home_season_club, m.away_season_club]) {
    clubs.set(sc.club.id, sc.club);
    seasonClubs.set(sc.id, { sc, seasonId: season.id });
  }
}

// ---------- 3. Write to Postgres in ONE transaction ----------
// If anything fails halfway, ROLLBACK undoes it all, so the DB is never half-loaded.
// Order matters: parents before children, or the foreign keys reject the rows.
// Values are always passed as $1, $2... parameters, never glued into the SQL string,
// so data can't break or inject into the query.

const db = new pg.Client({ connectionString: DATABASE_URL });
await db.connect();

try {
  await db.query("BEGIN");

  for (const c of competitions.values()) {
    await db.query(
      `INSERT INTO competitions (id, name, slug) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug`,
      [c.id, c.name, c.slug],
    );
  }

  for (const s of seasons.values()) {
    await db.query(
      `INSERT INTO competition_seasons (id, competition_id, name) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET competition_id = EXCLUDED.competition_id, name = EXCLUDED.name`,
      [s.id, req(s.competition_id, "competition_id"), s.name],
    );
  }

  for (const [id, seasonId] of rounds) {
    await db.query(
      `INSERT INTO rounds (id, competition_season_id) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET competition_season_id = EXCLUDED.competition_season_id`,
      [id, seasonId],
    );
  }

  for (const c of clubs.values()) {
    await db.query(
      `INSERT INTO clubs (id, name, name_km, nick_name, logo_url) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, name_km = EXCLUDED.name_km,
         nick_name = EXCLUDED.nick_name, logo_url = EXCLUDED.logo_url`,
      [c.id, c.name, c.name_km, c.nick_name, c.logo_m],
    );
  }

  for (const { sc, seasonId } of seasonClubs.values()) {
    await db.query(
      `INSERT INTO season_clubs (id, club_id, competition_season_id, name, short_name)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET club_id = EXCLUDED.club_id,
         competition_season_id = EXCLUDED.competition_season_id,
         name = EXCLUDED.name, short_name = EXCLUDED.short_name`,
      [sc.id, req(sc.club_id, "club_id"), seasonId, sc.name, sc.shortcut_name],
    );
  }

  for (const [id, name] of venues) {
    await db.query(
      `INSERT INTO venues (id, name) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
      [id, name],
    );
  }

  for (const m of matches) {
    // results[] has one row per team; find each side by its season_club_id.
    // Reminder: ht = 1st-half goals, ft = 2nd-half goals (NOT the final score).
    const home = m.results.find((r) => r.season_club_id === m.home_season_club_id);
    const away = m.results.find((r) => r.season_club_id === m.away_season_club_id);

    await db.query(
      `INSERT INTO matches (
         id, competition_season_id, round_id, match_number, week, date, kick_off,
         venue_id, status, home_season_club_id, away_season_club_id,
         home_ht, home_2h, away_ht, away_2h, has_lineup, has_events, source_updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT (id) DO UPDATE SET
         competition_season_id = EXCLUDED.competition_season_id, round_id = EXCLUDED.round_id,
         match_number = EXCLUDED.match_number, week = EXCLUDED.week, date = EXCLUDED.date,
         kick_off = EXCLUDED.kick_off, venue_id = EXCLUDED.venue_id, status = EXCLUDED.status,
         home_season_club_id = EXCLUDED.home_season_club_id,
         away_season_club_id = EXCLUDED.away_season_club_id,
         home_ht = EXCLUDED.home_ht, home_2h = EXCLUDED.home_2h,
         away_ht = EXCLUDED.away_ht, away_2h = EXCLUDED.away_2h,
         has_lineup = EXCLUDED.has_lineup, has_events = EXCLUDED.has_events,
         source_updated_at = EXCLUDED.source_updated_at`,
      [
        m.id,
        req(m.competition_season_id, "competition_season_id"),
        req(m.competition_season_round_id, "competition_season_round_id"),
        req(m.match_number, "match_number"),
        req(m.week, "week"),
        m.date,
        m.kick_off,
        req(m.venue_id, "venue_id"),
        req(m.status, "status"),
        req(m.home_season_club_id, "home_season_club_id"),
        req(m.away_season_club_id, "away_season_club_id"),
        toInt(home?.ht ?? null),
        toInt(home?.ft ?? null),
        toInt(away?.ht ?? null),
        toInt(away?.ft ?? null),
        m.is_lineup === "1",
        m.is_match_event === "1",
        m.updated_at,
      ],
    );
  }

  await db.query("COMMIT");
  console.log(
    `Upserted: ${competitions.size} competitions, ${seasons.size} seasons, ${rounds.size} rounds, ` +
      `${clubs.size} clubs, ${seasonClubs.size} season clubs, ${venues.size} venues, ${matches.length} matches`,
  );
} catch (err) {
  await db.query("ROLLBACK");
  console.error("Load failed, rolled back. Nothing was written.");
  throw err;
} finally {
  await db.end();
}
