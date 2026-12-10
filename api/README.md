# CPL Analytics API

NestJS API that serves league tables and results from the project's Postgres database.

## Run

Needs the database running (`docker compose up -d` in the repo root) and `DATABASE_URL` in the repo-root `.env`.

```bash
npm install
npm run start:dev    # dev server with reload, http://127.0.0.1:4000
npm run build && npm run start:prod
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/seasons` | All competition seasons, newest first |
| GET | `/seasons/:id/standings` | League table (`standings` view in `db/views.sql`) |
| GET | `/seasons/:id/results?limit=20&offset=0` | Played matches, newest first (limit max 100) |

## Tests

```bash
npm run test:e2e     # calls the real endpoints against the local database
npm run lint
```
