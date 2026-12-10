// Data layer: the only place that talks to the NestJS API.
// These functions run on the SERVER (inside Server Components), so the browser
// never calls the API directly and the API can stay private on 127.0.0.1.
import { cacheLife } from "next/cache";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

export const CPL_COMPETITION_ID = 1;

/**
 * Season picker on the table and results pages (CPL seasons only; the database
 * holds nothing else). false: always the current season, ?season= is ignored.
 */
export const SHOW_PAST_SEASONS = true;

export interface Season {
  id: number;
  name: string;
  competitionId: number;
  competitionName: string;
  firstMatch: string;
  lastMatch: string;
}

export interface StandingRow {
  position: number;
  seasonClubId: number;
  clubId: number;
  teamName: string;
  nameKm: string | null;
  shortName: string;
  logoUrl: string | null;
  splitGroup: 1 | 2 | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

export interface Team {
  seasonClubId: number;
  clubId: number;
  name: string;
  nameKm: string | null;
  shortName: string;
  logoUrl: string | null;
}

export interface MatchResult {
  id: number;
  date: string;
  kickOff: string | null;
  week: number;
  venue: string;
  home: Team;
  away: Team;
  homeGoals: number | null;
  awayGoals: number | null;
  homeHalfTime: number | null;
  awayHalfTime: number | null;
}

/** Thrown for a 404 from the API, so pages can show "not found" instead of an error. */
export class NotFoundError extends Error {
  override name = "NotFoundError";
}

/** True for an API 404 (checks the name too, in case the error passed through the cache). */
export function isNotFound(err: unknown): boolean {
  return err instanceof NotFoundError || (err instanceof Error && err.name === "NotFoundError");
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (res.status === 404) throw new NotFoundError(path);
  if (!res.ok) throw new Error(`API ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

// 'use cache' + cacheLife('hours'): the result is reused for a while instead of
// calling the API on every page view. The data only changes once a day (06:00 update).

export async function getSeasons(): Promise<Season[]> {
  "use cache";
  cacheLife("hours");
  return get<Season[]>("/seasons");
}

export async function getStandings(seasonId: number): Promise<StandingRow[]> {
  "use cache";
  cacheLife("hours");
  return get<StandingRow[]>(`/seasons/${seasonId}/standings`);
}

export async function getResults(seasonId: number, limit = 20, offset = 0): Promise<MatchResult[]> {
  "use cache";
  cacheLife("hours");
  return get<MatchResult[]>(`/seasons/${seasonId}/results?limit=${limit}&offset=${offset}`);
}

/** Every played match of a season (the API pages by 100). */
export async function getAllResults(seasonId: number): Promise<MatchResult[]> {
  const all: MatchResult[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await getResults(seasonId, 100, offset);
    all.push(...page);
    if (page.length < 100) return all;
  }
}

/**
 * Turn ?season=… into a season. Falls back to the newest CPL season.
 * Returns null for an id that doesn't exist (the page then shows "not found").
 */
export async function resolveSeason(raw: string | string[] | undefined): Promise<{
  season: Season | null;
  seasons: Season[];
}> {
  // CPL only: even if the API ever returns other competitions, the site never shows them.
  const seasons = (await getSeasons()).filter((s) => s.competitionId === CPL_COMPETITION_ID);
  const latestCpl = seasons[0] ?? null;
  if (!SHOW_PAST_SEASONS) {
    // Only the current CPL season exists as far as the site is concerned.
    return { season: latestCpl, seasons: latestCpl ? [latestCpl] : [] };
  }
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || value === "") {
    return { season: latestCpl ?? seasons[0] ?? null, seasons };
  }
  const id = Number(value);
  return { season: seasons.find((s) => s.id === id) ?? null, seasons };
}
