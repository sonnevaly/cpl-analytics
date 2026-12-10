import { Injectable, OnModuleDestroy } from '@nestjs/common';
import pg from 'pg';

/**
 * One shared connection pool for the whole app.
 * A pool keeps a few connections open and reuses them, instead of
 * opening a new connection for every HTTP request (slow).
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly pool: pg.Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    this.pool = new pg.Pool({ connectionString, max: 10 });
  }

  /** Run a query with $1, $2... parameters (never string-concatenate values into SQL). */
  async query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query<T>(sql, params);
    return result.rows;
  }

  // Close connections cleanly when the app shuts down.
  async onModuleDestroy() {
    await this.pool.end();
  }
}
