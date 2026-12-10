import { Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service.js';

// Shapes returned to the web app (camelCase JSON).
export interface Season {
  id: number;
  name: string;
  competitionId: number;
  competitionName: string;
  firstMatch: string; // YYYY-MM-DD
  lastMatch: string;
}

export interface StandingRow {
  position: number;
  seasonClubId: number;
  clubId: number;
  teamName: string;
  nameKm: string | null; // Khmer club name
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

interface Team {
  seasonClubId: number;
  clubId: number;
  name: string;
  nameKm: string | null;
  shortName: string;
  logoUrl: string | null;
}

export interface MatchResult {
  id: number;
  date: string; // YYYY-MM-DD
  kickOff: string | null; // HH:MM:SS, Cambodia time
  week: number;
  venue: string;
  home: Team;
  away: Team;
  homeGoals: number | null;
  awayGoals: number | null;
  homeHalfTime: number | null;
  awayHalfTime: number | null;
}

// Notes on the SQL below:
// - ::int  → count()/sum() return bigint, which `pg` turns into a STRING. Cast to int.
// - ::text on dates → otherwise `pg` makes a JS Date at local midnight, and JSON
//   turns it into the previous day in UTC (a classic off-by-one-day bug).

@Injectable()
export class SeasonsService {
  constructor(private readonly db: DbService) {}

  /** All competition seasons that have matches, newest first. */
  async list(): Promise<Season[]> {
    return this.db.query<Season>(
      `SELECT s.id, s.name, c.id AS "competitionId", c.name AS "competitionName",
              min(m.date)::text AS "firstMatch", max(m.date)::text AS "lastMatch"
       FROM competition_seasons s
       JOIN competitions c ON c.id = s.competition_id
       JOIN matches m ON m.competition_season_id = s.id
       GROUP BY s.id, c.id
       ORDER BY max(m.date) DESC, s.id DESC`,
    );
  }

  async standings(seasonId: number): Promise<StandingRow[]> {
    await this.assertExists(seasonId);
    return this.db.query<StandingRow>(
      `SELECT st.position::int, st.season_club_id AS "seasonClubId", st.club_id AS "clubId",
              st.team_name AS "teamName", c.name_km AS "nameKm", st.short_name AS "shortName", c.logo_url AS "logoUrl",
              st.split_group AS "splitGroup",
              st.played::int, st.won::int, st.drawn::int, st.lost::int,
              st.goals_for::int AS "goalsFor", st.goals_against::int AS "goalsAgainst",
              st.goal_diff::int AS "goalDiff", st.points::int
       FROM standings st
       JOIN clubs c ON c.id = st.club_id
       WHERE st.competition_season_id = $1
       ORDER BY st.position, st.team_name`,
      [seasonId],
    );
  }

  /** Played matches of a season, newest first, paginated. */
  async results(seasonId: number, limit: number, offset: number): Promise<MatchResult[]> {
    await this.assertExists(seasonId);
    return this.db.query<MatchResult>(
      `SELECT m.id, m.date::text, m.kick_off::text AS "kickOff", m.week, v.name AS venue,
              json_build_object('seasonClubId', h.id, 'clubId', h.club_id, 'name', h.name, 'nameKm', hc.name_km,
                                'shortName', h.short_name, 'logoUrl', hc.logo_url) AS home,
              json_build_object('seasonClubId', a.id, 'clubId', a.club_id, 'name', a.name, 'nameKm', ac.name_km,
                                'shortName', a.short_name, 'logoUrl', ac.logo_url) AS away,
              m.home_goals AS "homeGoals", m.away_goals AS "awayGoals",
              m.home_ht AS "homeHalfTime", m.away_ht AS "awayHalfTime"
       FROM matches m
       JOIN season_clubs h ON h.id = m.home_season_club_id
       JOIN season_clubs a ON a.id = m.away_season_club_id
       JOIN clubs hc ON hc.id = h.club_id
       JOIN clubs ac ON ac.id = a.club_id
       JOIN venues v ON v.id = m.venue_id
       WHERE m.competition_season_id = $1
       ORDER BY m.date DESC, m.kick_off DESC NULLS LAST, m.id DESC
       LIMIT $2 OFFSET $3`,
      [seasonId, limit, offset],
    );
  }

  /** 404 instead of an empty list when the season id doesn't exist. */
  private async assertExists(seasonId: number): Promise<void> {
    const rows = await this.db.query('SELECT 1 FROM competition_seasons WHERE id = $1', [seasonId]);
    if (rows.length === 0) throw new NotFoundException(`Season ${seasonId} not found`);
  }
}
