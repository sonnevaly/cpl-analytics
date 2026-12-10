-- Which rounds are the post-split groups of a CPL season (see rounds.split_group).
-- Found by listing rounds that contain only some of a season's teams,
-- and checked against the official standings on cpl-cambodia.com.
--
-- NEW SEASON: when the 2026/27 split starts (around Feb 2027), add its round ids here
-- and re-run this file. Until then the table is simply sorted by points.

UPDATE rounds SET split_group = 1 WHERE id IN (
     6,       -- CPL 2022     top 4
    25,       -- CPL 2023/24  top 4
    29, 35,   -- CPL 2024/25  top 6
    42, 43    -- CPL 2025/26  top 6
);

UPDATE rounds SET split_group = 2 WHERE id IN (
    30, 36,   -- CPL 2024/25  bottom 5
    44, 45    -- CPL 2025/26  bottom 5
);
