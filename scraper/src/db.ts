import { existsSync } from "node:fs";
import pg from "pg";
import type {
  RawClub,
  RawCompetition,
  RawCompetitionSeason,
  RawMatch,
  RawSeasonClub,
} from "./types.ts";

/**
 * Connect using DATABASE_URL.
 * - Locally: read from the repo-root .env (if the file exists).
 * - GitHub Actions: there is no .env; DATABASE_URL comes from an encrypted secret.
 * loadEnvFile never overwrites a variable that's already set, so
 * `DATABASE_URL=... npm run update` always wins over .env.
 */
export async function connectDb(): Promise<pg.Client> {
  const rootEnv = new URL("../../.env", import.meta.url);
  if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set in .env");
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  return db;
}

/** The project's scope is the Cambodian Premier League only (competition id 1). */
export const CPL_COMPETITION_ID = 1;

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

export interface UpsertStats {
  competitions: number;
  seasons: number;
  rounds: number;
  clubs: number;
  seasonClubs: number;
  venues: number;
  /** Matches from other competitions (League 2, cups, ...) that were ignored. */
  skippedNonCpl: number;
  matchesInserted: number;
  matchesUpdated: number;
}

/**
 * Upsert matches and everything they reference, in ONE transaction.
 * - Rows are matched by the website's id (ON CONFLICT (id)), so re-runs never duplicate.
 * - If anything fails, ROLLBACK undoes it all: the DB is never half-written.
 * - Values go in as $1, $2... parameters, never glued into the SQL string (no SQL injection).
 */
export async function upsertMatches(db: pg.Client, allMatches: RawMatch[]): Promise<UpsertStats> {
  // CPL only: filter here, the single entry point to the database, so nothing else gets in.
  const matches = allMatches.filter(
    (m) => m.competition_season_round.competition_season.competition.id === CPL_COMPETITION_ID,
  );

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

  let matchesInserted = 0;
  let matchesUpdated = 0;

  try {
    await db.query("BEGIN");

    // Parents before children, or the foreign keys reject the rows.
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
      const home = m.results.find((r) => r.season_club_id === m.home_season_club_id);
      const away = m.results.find((r) => r.season_club_id === m.away_season_club_id);

      // RETURNING (xmax = 0): a Postgres trick. xmax is 0 for a freshly inserted row
      // and non-zero for an updated one, so we can count new vs. updated matches.
      const res = await db.query<{ inserted: boolean }>(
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
           source_updated_at = EXCLUDED.source_updated_at
         RETURNING (xmax = 0) AS inserted`,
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
      if (res.rows[0]?.inserted) matchesInserted++;
      else matchesUpdated++;
    }

    await db.query("COMMIT");
  } catch (err) {
    await db.query("ROLLBACK");
    console.error("Upsert failed, rolled back. Nothing was written.");
    throw err;
  }

  return {
    competitions: competitions.size,
    seasons: seasons.size,
    rounds: rounds.size,
    clubs: clubs.size,
    seasonClubs: seasonClubs.size,
    venues: venues.size,
    skippedNonCpl: allMatches.length - matches.length,
    matchesInserted,
    matchesUpdated,
  };
}
