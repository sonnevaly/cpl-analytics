# CPL Analytics

The Cambodian Premier League table and results for every season since 2022, in one fast, mobile-friendly page with Khmer club names. Score predictions and a friends' prediction league are coming later.

![League table and latest results for CPL 2026/27](docs/screenshot.png)

## How it works

```
cpl-cambodia.com ──▶ scraper ──▶ PostgreSQL ──▶ API ──▶ website
                   (daily 06:00)              (NestJS)  (Next.js)
```

| Folder | What it does |
|---|---|
| `scraper/` | Downloads results from cpl-cambodia.com and upserts the Cambodian Premier League matches into Postgres (other competitions are skipped). `update` refreshes the newest matches daily. |
| `db/` | Database schema, the hand-labelled league split rounds, and the `standings` view that computes the league table. |
| `api/` | NestJS API serving seasons, standings and results as JSON. |
| `web/` | Next.js site: league table and results. |
| `ops/` | systemd timer that runs the daily update locally. |

### The league table

The table is calculated in SQL (`db/views.sql`) and matches the official CPL tables for every season since 2022. Two CPL-specific rules make that harder than it sounds:

- **The split.** Late in the season the league splits into a top group and a bottom group. Points carry over, but every top-group team ranks above every bottom-group team, even with fewer points.
- **Tiebreakers changed over time.** In seasons with a full split (2024/25 onward), teams level on points keep their order from the split; otherwise head-to-head decides, then goal difference, then goals scored.

A data quirk worth knowing: the source's `ht` field is first-half goals and `ft` is **second-half** goals, not the final score. The database stores both halves and computes the final score itself.

## Run it locally

You need Node.js 26 and Docker.

```bash
# 1. Settings: copy the template and set a strong password
cp .env.example .env
#    generate one with: openssl rand -hex 16

# 2. Database
docker compose up -d
psql "$DATABASE_URL" -f db/schema.sql -f db/rounds-split.sql -f db/views.sql

# 3. Data
cd scraper && npm install
npm run fetch:all     # download every page of results
npm run load:db       # load them into Postgres
npm run update        # later: refresh only the newest matches

# 4. API (http://127.0.0.1:4000)
cd ../api && npm install && npm run start:dev

# 5. Website (http://localhost:3000)
cd ../web && npm install && npm run dev
```

For step 2, load the variables from `.env` into your shell first: in bash `set -a; . ./.env; set +a`, in fish `export (grep -v '^#' .env | grep .)`.

### Tests

```bash
cd api && npm run test:e2e   # calls the real endpoints; needs the database running
```

## Security

- Real settings and passwords live only in `.env` files, which git ignores. `.env.example` contains placeholders.
- A pre-commit hook blocks commits that contain passwords or keys. Turn it on once after cloning (needs [gitleaks](https://github.com/gitleaks/gitleaks)):

  ```bash
  git config core.hooksPath .githooks
  ```

- The database, API and dev server listen on `127.0.0.1` only.
- No telemetry: Next.js telemetry is turned off, and the NestJS cloud monitoring package was removed.

## Roadmap

Each milestone goes live before the next one starts.

| Milestone | What fans get | Status |
|---|---|---|
| M1 | Live site: table and results for every CPL season, updated daily | **In progress** (works locally, deploying) |
| M2 | Upcoming fixtures | Planned |
| M3 | Team pages and form (last 5) | Planned |
| M4 | Continental matches for Phnom Penh Crown and Preah Khan Reach Svay Rieng | Planned |
| M5 | Score predictions for every upcoming match | Planned |
| M6 | Prediction league with friends | Planned |
| M7 | Head-to-head, half-by-half stats, season simulator | Planned |

## Data source

Match data comes from [cpl-cambodia.com](https://www.cpl-cambodia.com). This is an independent fan project and is not affiliated with the Cambodian Premier League.

## Author

Built by [@sonnevaly](https://github.com/sonnevaly).
