-- CPL Analytics schema
-- IDs are the website's own IDs (not auto-generated), so the scraper can
-- upsert with ON CONFLICT (id) and re-runs never create duplicates.
-- Safe to re-run: IF NOT EXISTS skips anything that already exists.

-- e.g. "Cambodian Premier League", "Cambodian League 2", "AFC Cup"
CREATE TABLE IF NOT EXISTS competitions (
    id   integer PRIMARY KEY,
    name text    NOT NULL,
    slug text    NOT NULL UNIQUE
);

-- One edition of a competition, e.g. "Cambodian Premier League 2026/27"
CREATE TABLE IF NOT EXISTS competition_seasons (
    id             integer PRIMARY KEY,
    competition_id integer NOT NULL REFERENCES competitions (id),
    name           text    NOT NULL
);

-- A stage inside a season (regular season, championship group, ...).
-- The API only gives the id, no name.
CREATE TABLE IF NOT EXISTS rounds (
    id                    integer PRIMARY KEY,
    competition_season_id integer NOT NULL REFERENCES competition_seasons (id)
);

-- Late in a CPL season the league splits into a top group and a bottom group.
-- The API doesn't say which round is which, so we set it by hand (db/rounds-split.sql).
-- 1 = top group (title), 2 = bottom group, NULL = normal round (all teams).
-- The scraper never overwrites this column.
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS split_group smallint
    CHECK (split_group IN (1, 2));

-- A club across all seasons. Use clubs.id to follow a team over time.
CREATE TABLE IF NOT EXISTS clubs (
    id        integer PRIMARY KEY,
    name      text    NOT NULL,
    name_km   text,
    nick_name text,
    logo_url  text
);

-- A club's entry in ONE competition season (new id every season).
CREATE TABLE IF NOT EXISTS season_clubs (
    id                    integer PRIMARY KEY,
    club_id               integer NOT NULL REFERENCES clubs (id),
    competition_season_id integer NOT NULL REFERENCES competition_seasons (id),
    name                  text    NOT NULL,
    short_name            text    NOT NULL
);

CREATE TABLE IF NOT EXISTS venues (
    id   integer PRIMARY KEY,
    name text    NOT NULL
);

CREATE TABLE IF NOT EXISTS matches (
    id                    integer PRIMARY KEY,
    competition_season_id integer NOT NULL REFERENCES competition_seasons (id),
    round_id              integer NOT NULL REFERENCES rounds (id),
    match_number          integer NOT NULL,
    week                  integer NOT NULL,
    date                  date    NOT NULL,
    kick_off              time,                 -- 2 old matches have none
    venue_id              integer NOT NULL REFERENCES venues (id),
    status                integer NOT NULL,     -- 2 = finished
    home_season_club_id   integer NOT NULL REFERENCES season_clubs (id),
    away_season_club_id   integer NOT NULL REFERENCES season_clubs (id),

    -- Goals per half, straight from the API (results[].ht / results[].ft).
    -- NULL = not played yet / missing.
    home_ht               integer,
    home_2h               integer,
    away_ht               integer,
    away_2h               integer,

    -- Final score, computed by Postgres so nobody forgets "ft = 2nd half".
    -- A missing 2nd half counts as 0 (match 208 has one); no 1st half = NULL.
    home_goals            integer GENERATED ALWAYS AS (home_ht + COALESCE(home_2h, 0)) STORED,
    away_goals            integer GENERATED ALWAYS AS (away_ht + COALESCE(away_2h, 0)) STORED,

    has_lineup            boolean NOT NULL DEFAULT false,
    has_events            boolean NOT NULL DEFAULT false,
    source_updated_at     timestamptz NOT NULL, -- the API's updated_at

    CHECK (home_season_club_id <> away_season_club_id)
);

-- Indexes for the lookups the site will do most:
-- "all matches of a season", "all matches of a team", "latest results".
CREATE INDEX IF NOT EXISTS matches_competition_season_idx ON matches (competition_season_id);
CREATE INDEX IF NOT EXISTS matches_home_idx               ON matches (home_season_club_id);
CREATE INDEX IF NOT EXISTS matches_away_idx               ON matches (away_season_club_id);
CREATE INDEX IF NOT EXISTS matches_date_idx               ON matches (date);
CREATE INDEX IF NOT EXISTS season_clubs_club_idx          ON season_clubs (club_id);
