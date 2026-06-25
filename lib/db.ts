/**
 * Postgres connection pool for the Praxis substrate.
 *
 * A single shared pg Pool. pgvector columns are passed as strings of the form
 * `[0.1,0.2,...]` and cast with `$n::vector` in queries (see toVector).
 */
import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __praxisPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  return new Pool({
    connectionString,
    // Neon requires SSL; the cert chain is managed by Neon's proxy.
    ssl: { rejectUnauthorized: false },
    max: 10,
  });
}

// Reuse the pool across hot reloads in dev.
export const pool: Pool = global.__praxisPool ?? createPool();
if (process.env.NODE_ENV !== "production") global.__praxisPool = pool;

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params as never[]);
}

/** Format a number[] as a pgvector literal: [0.1,0.2,...]. */
export function toVector(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

/**
 * Normalize a pg timestamp (returned as a Date by node-postgres, but sometimes
 * a string) to an ISO string.
 */
export function toISO(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/** Nullable variant for nullable timestamp columns. */
export function toISONullable(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}
