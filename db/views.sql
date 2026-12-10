-- League table for every competition season, computed live from `matches`.
-- A VIEW is a saved query: SELECT * FROM standings always reflects the latest data.
--
-- Ranking rules (match the official cpl-cambodia.com tables):
--   1. Split group: teams in the top group rank above the bottom group,
--      even with fewer points (e.g. CPL 2025/26: Visakha 53 pts is 7th).
--   2. Points (win 3, draw 1). Points carry over from before the split.
--   3. Full-split seasons only (top AND bottom group, 2024/25 onward):
--      points at the split, i.e. tied teams keep their regular-season order.
--      (2024/25: NagaWorld above Boeung Ket despite worse H2H and goal diff.)
--   4. Head-to-head among the teams tied on points: H2H points, H2H goal diff, H2H goals.
--      (2022: Phnom Penh Crown above Visakha despite fewer points at the split.)
--   5. Overall goal difference, then goals scored.
-- Verified against all 5 official CPL tables (2022 to 2026/27).

CREATE OR REPLACE VIEW standings AS
WITH
-- Each played match becomes 2 rows: one from the home team's view, one from the away team's.
team_matches AS (
    SELECT m.competition_season_id, m.round_id,
           m.home_season_club_id AS team, m.away_season_club_id AS opponent,
           m.home_goals AS gf, m.away_goals AS ga
    FROM matches m
    WHERE m.home_goals IS NOT NULL AND m.away_goals IS NOT NULL
    UNION ALL
    SELECT m.competition_season_id, m.round_id,
           m.away_season_club_id, m.home_season_club_id,
           m.away_goals, m.home_goals
    FROM matches m
    WHERE m.home_goals IS NOT NULL AND m.away_goals IS NOT NULL
),
scored AS (
    SELECT tm.*,
           CASE WHEN gf > ga THEN 3 WHEN gf = ga THEN 1 ELSE 0 END AS pts,
           r.split_group
    FROM team_matches tm
    JOIN rounds r ON r.id = tm.round_id
),
-- Season totals per team.
totals AS (
    SELECT competition_season_id, team,
           count(*)                    AS played,
           count(*) FILTER (WHERE pts = 3) AS won,
           count(*) FILTER (WHERE pts = 1) AS drawn,
           count(*) FILTER (WHERE pts = 0) AS lost,
           sum(gf)                     AS goals_for,
           sum(ga)                     AS goals_against,
           sum(pts)                    AS points,
           sum(pts) FILTER (WHERE split_group IS NULL) AS points_at_split,
           -- A team's split group = the group of the split rounds it played (NULL = none).
           min(split_group)            AS split_group
    FROM scored
    GROUP BY competition_season_id, team
),
-- Seasons using the full split format (both a top and a bottom group).
full_split_seasons AS (
    SELECT DISTINCT competition_season_id
    FROM rounds
    WHERE split_group = 2
),
-- Mini-league among teams level on points (same season and group):
-- only matches between those tied teams count.
head_to_head AS (
    SELECT t.competition_season_id, t.team,
           sum(s.pts)         AS h2h_points,
           sum(s.gf - s.ga)   AS h2h_goal_diff,
           sum(s.gf)          AS h2h_goals
    FROM totals t
    JOIN totals o
      ON  o.competition_season_id = t.competition_season_id
      AND o.points = t.points
      AND o.split_group IS NOT DISTINCT FROM t.split_group
      AND o.team <> t.team
    JOIN scored s
      ON  s.competition_season_id = t.competition_season_id
      AND s.team = t.team
      AND s.opponent = o.team
    GROUP BY t.competition_season_id, t.team
)
SELECT
    t.competition_season_id,
    rank() OVER (
        PARTITION BY t.competition_season_id
        ORDER BY t.split_group ASC NULLS LAST,
                 t.points DESC,
                 CASE WHEN f.competition_season_id IS NOT NULL THEN t.points_at_split END DESC NULLS LAST,
                 COALESCE(h.h2h_points, 0) DESC,
                 COALESCE(h.h2h_goal_diff, 0) DESC,
                 COALESCE(h.h2h_goals, 0) DESC,
                 t.goals_for - t.goals_against DESC,
                 t.goals_for DESC
    )                                    AS position,
    t.team                               AS season_club_id,
    sc.club_id,
    sc.name                              AS team_name,
    sc.short_name,
    t.split_group,
    t.played, t.won, t.drawn, t.lost,
    t.goals_for, t.goals_against,
    t.goals_for - t.goals_against        AS goal_diff,
    t.points
FROM totals t
JOIN season_clubs sc ON sc.id = t.team
LEFT JOIN head_to_head h
  ON h.competition_season_id = t.competition_season_id AND h.team = t.team
LEFT JOIN full_split_seasons f
  ON f.competition_season_id = t.competition_season_id;
