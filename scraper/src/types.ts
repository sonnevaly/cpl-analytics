// Shape of the raw data from /ajax-get-results (only the fields we use).
// The API sends numbers as strings, so they're typed as string and cast in db.ts.

export interface RawClub {
  id: number;
  name: string;
  name_km: string | null;
  nick_name: string | null;
  logo_m: string | null;
}

export interface RawSeasonClub {
  id: number;
  club_id: string;
  shortcut_name: string;
  name: string;
  club: RawClub;
}

export interface RawCompetition {
  id: number;
  name: string;
  slug: string;
}

export interface RawCompetitionSeason {
  id: number;
  competition_id: string;
  name: string;
  competition: RawCompetition;
}

/** One per team per match. ht = 1st-half goals, ft = 2nd-half goals (NOT the final score). */
export interface RawResult {
  season_club_id: string;
  ht: string | null;
  ft: string | null;
}

export interface RawMatch {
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
  venue: { id: number; name: string };
  competition_season_round: { id: number; competition_season: RawCompetitionSeason };
  results: RawResult[];
}

/** One page of the Laravel paginator. */
export interface ResultsPage {
  matches: {
    current_page: number;
    last_page: number;
    total: number;
    data: RawMatch[];
  };
}
