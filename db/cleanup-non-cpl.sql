-- One-off cleanup (2026-12-11): the project's scope is the Cambodian Premier League only.
-- Deletes every other competition (League 2, Development League, League Cup,
-- Super Cup, AFC Cup) and anything only they used. The scraper now skips them too.
-- Safe to re-run: it deletes nothing once only CPL is left.
--
-- Children before parents, because of the foreign keys.
-- One transaction: if any statement fails, nothing is deleted.

BEGIN;

DELETE FROM matches
WHERE competition_season_id IN (SELECT id FROM competition_seasons WHERE competition_id <> 1);

DELETE FROM season_clubs
WHERE competition_season_id IN (SELECT id FROM competition_seasons WHERE competition_id <> 1);

DELETE FROM rounds
WHERE competition_season_id IN (SELECT id FROM competition_seasons WHERE competition_id <> 1);

DELETE FROM competition_seasons WHERE competition_id <> 1;
DELETE FROM competitions WHERE id <> 1;

-- Clubs and venues that only appeared in other competitions.
DELETE FROM clubs c WHERE NOT EXISTS (SELECT 1 FROM season_clubs sc WHERE sc.club_id = c.id);
DELETE FROM venues v WHERE NOT EXISTS (SELECT 1 FROM matches m WHERE m.venue_id = v.id);

COMMIT;
