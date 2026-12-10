# CPL Analytics web

Next.js app: league table and results pages. Reads all data from the NestJS API (`../api`) on the server; the browser never calls the API directly.

## Run

Needs the database and the API running (see `../api/README.md`).

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start
```

`API_URL` (optional, default `http://127.0.0.1:4000`) sets where the API is.

## Pages

| Path | Shows |
|---|---|
| `/?season=ID` | League table and latest results (default: newest CPL season) |
| `/results?season=ID` | Every result of the season, by week |

Next.js telemetry is turned off in the npm scripts (`NEXT_TELEMETRY_DISABLED=1`).
