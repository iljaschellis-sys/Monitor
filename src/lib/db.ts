import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { pendingMigrations } from "../../scripts/migration-plan.mjs";

const migrationFiles = import.meta.glob("../../migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

type QueryResult<T = Record<string, unknown>> = { rows: T[] };

type DbHandle = {
  query: <T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ) => Promise<QueryResult<T>>;
};

const globalSlot = globalThis as typeof globalThis & {
  __herdDb?: DbHandle;
  __herdDbReady?: Promise<void>;
};

async function initPglite(): Promise<DbHandle> {
  const client = new PGlite();
  await client.waitReady;
  await client.exec(
    "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());",
  );
  const appliedRes = await client.query<{ name: string }>(
    "SELECT name FROM _migrations",
  );
  const applied = appliedRes.rows.map((r) => r.name);
  const pending = pendingMigrations(Object.keys(migrationFiles), applied) as Array<{
    name: string;
    path: string;
  }>;
  for (const item of pending) {
    const sql = migrationFiles[item.path];
    if (!sql) continue;
    await client.exec(sql);
    await client.query("INSERT INTO _migrations (name) VALUES ($1)", [
      item.name,
    ]);
  }
  return {
    query: async <T = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ) => {
      const res = await client.query<T>(sql, params);
      return { rows: res.rows };
    },
  };
}

async function initPool(connectionString: string): Promise<DbHandle> {
  const pool = new pg.Pool({ connectionString });
  try {
    await pool.query("SELECT 1");
    return {
      query: async <T = Record<string, unknown>>(
        sql: string,
        params?: unknown[],
      ) => {
        const res = await pool.query(sql, params);
        return { rows: res.rows as T[] };
      },
    };
  } catch (err) {
    console.warn(
      "[db] DATABASE_URL unreachable, falling back to in-memory PGlite:",
      err instanceof Error ? err.message : String(err),
    );
    await pool.end().catch(() => {});
    return initPglite();
  }
}

export async function ensureDbReady(): Promise<void> {
  if (globalSlot.__herdDb) return;
  if (!globalSlot.__herdDbReady) {
    globalSlot.__herdDbReady = (async () => {
      const databaseUrl = process.env.DATABASE_URL?.trim();
      globalSlot.__herdDb = databaseUrl
        ? await initPool(databaseUrl)
        : await initPglite();
    })();
  }
  await globalSlot.__herdDbReady;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  await ensureDbReady();
  return globalSlot.__herdDb!.query<T>(sql, params);
}
