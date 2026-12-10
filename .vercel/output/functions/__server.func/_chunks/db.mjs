import { t as je } from "../_libs/electric-sql__pglite.mjs";
import { t as esm_default } from "../_libs/pg.mjs";
// migrations/0002_kitchen.sql?raw
var _0002_kitchen_default = "create table if not exists boards (\n  id text primary key,\n  code text not null unique,\n  name text not null,\n  city text not null,\n  lat double precision,\n  lon double precision,\n  tz text not null default 'Europe/Berlin',\n  ics_url text not null default '',\n  prefs_json text not null,\n  created_at text not null\n);\n\ncreate table if not exists shop_items (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  label text not null,\n  aisle text not null default '',\n  done boolean not null default false,\n  created_at text not null\n);\ncreate index if not exists shop_items_board_idx on shop_items (board_id);\n\ncreate table if not exists notes (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  body text not null,\n  tone text not null default 'note',\n  created_at text not null\n);\ncreate index if not exists notes_board_idx on notes (board_id);\n\ncreate table if not exists posts (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  subject text not null,\n  from_label text not null default '',\n  created_at text not null\n);\ncreate index if not exists posts_board_idx on posts (board_id);\n\ncreate table if not exists timers (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  label text not null,\n  ends_at text,\n  remaining_sec integer,\n  duration_sec integer not null,\n  created_at text not null\n);\ncreate index if not exists timers_board_idx on timers (board_id);\n\ncreate table if not exists events (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  title text not null,\n  starts_at text not null,\n  ends_at text,\n  place text not null default '',\n  created_at text not null\n);\ncreate index if not exists events_board_idx on events (board_id);\n\ncreate table if not exists meals (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  weekday integer not null,\n  title text not null,\n  unique (board_id, weekday)\n);\ncreate index if not exists meals_board_idx on meals (board_id);\n\ncreate table if not exists chores (\n  id text primary key,\n  board_id text not null references boards (id) on delete cascade,\n  label text not null,\n  done boolean not null default false,\n  created_at text not null\n);\ncreate index if not exists chores_board_idx on chores (board_id);\n";
// migrations/0003_owner.sql?raw
var _0003_owner_default = "alter table boards add column if not exists owner_id text not null default '';\n\ncreate index if not exists boards_owner_idx on boards (owner_id);\n\nupdate boards set name = 'Herd' where name = 'Küche';\n";
// scripts/migration-plan.mjs
/**
* Migration bookkeeping shared by the two appliers — `scripts/migrate.mjs`
* (deploy, `readdir`) and `src/lib/db.ts` (PGLite preview, `import.meta.glob`).
*
* Applied files are keyed by BASENAME, so the same file applies once no matter
* which directory it is globbed from. That is what makes the auth schema safe to
* copy from `migrations/auth/` into `migrations/` when an app turns sign-in on:
* a database that already has `0001_auth.sql` will not re-run it.
*
* Neither applier descends into subdirectories, so `migrations/auth/*.sql` is
* out of scope for both until it is copied up.
*/
/**
* The `_migrations` key for a migration path (or bare filename).
* @param {string} path
* @returns {string}
*/
function migrationName(path) {
	return path.split("/").pop() ?? path;
}
/**
* @param {string} path
* @returns {boolean}
*/
function isMigrationFile(path) {
	return path.endsWith(".sql");
}
/**
* Migrations in `paths` that are not yet in `applied`, in apply order.
* Non-`.sql` entries (a `readdir` also yields `migrations/auth/`) are dropped.
* @param {Iterable<string>} paths
* @param {Iterable<string>} applied
* @returns {Array<{ name: string, path: string }>}
*/
function pendingMigrations(paths, applied) {
	const done = new Set(applied);
	return [...paths].filter(isMigrationFile).map((path) => ({
		name: migrationName(path),
		path
	})).sort((a, b) => a.name.localeCompare(b.name)).filter(({ name }) => !done.has(name));
}
// src/lib/db.ts
var migrationFiles = /* #__PURE__ */ Object.assign({
	"../../migrations/0002_kitchen.sql": _0002_kitchen_default,
	"../../migrations/0003_owner.sql": _0003_owner_default
});
var globalSlot = globalThis;
async function initPglite() {
	if (process.env.VERCEL) throw new Error("DATABASE_URL fehlt in Vercel-Umgebung (PGlite im Serverless-Bundle nicht verfügbar).");
	const client = new je();
	await client.waitReady;
	await client.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());");
	const applied = (await client.query("SELECT name FROM _migrations")).rows.map((r) => r.name);
	const pending = pendingMigrations(Object.keys(migrationFiles), applied);
	for (const item of pending) {
		const sql = migrationFiles[item.path];
		if (!sql) continue;
		await client.exec(sql);
		await client.query("INSERT INTO _migrations (name) VALUES ($1)", [item.name]);
	}
	return { query: async (sql, params) => {
		return { rows: (await client.query(sql, params)).rows };
	} };
}
async function ensurePoolMigrations(pool) {
	const client = await pool.connect();
	try {
		await client.query("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
		const applied = (await client.query("SELECT name FROM _migrations")).rows.map((r) => r.name);
		const pending = pendingMigrations(Object.keys(migrationFiles), applied);
		for (const item of pending) {
			const sql = migrationFiles[item.path];
			if (!sql) continue;
			try {
				await client.query("BEGIN");
				await client.query(sql);
				await client.query("INSERT INTO _migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING", [item.name]);
				await client.query("COMMIT");
			} catch (err) {
				await client.query("ROLLBACK").catch(() => {});
				throw err;
			}
		}
	} finally {
		client.release();
	}
}
async function initPool(connectionString) {
	const pool = new esm_default.Pool({ connectionString });
	try {
		await pool.query("SELECT 1");
		await ensurePoolMigrations(pool);
		return { query: async (sql, params) => {
			return { rows: (await pool.query(sql, params)).rows };
		} };
	} catch (err) {
		console.warn("[db] DATABASE_URL unreachable, falling back to in-memory PGlite:", err instanceof Error ? err.message : String(err));
		await pool.end().catch(() => {});
		return initPglite();
	}
}
async function ensureDbReady() {
	if (globalSlot.__herdDb) return;
	if (!globalSlot.__herdDbReady) globalSlot.__herdDbReady = (async () => {
		const databaseUrl = process.env.DATABASE_URL?.trim();
		globalSlot.__herdDb = databaseUrl ? await initPool(databaseUrl) : await initPglite();
	})();
	try {
		await globalSlot.__herdDbReady;
	} catch (err) {
		globalSlot.__herdDbReady = void 0;
		throw err;
	}
}
async function query(sql, params) {
	await ensureDbReady();
	return globalSlot.__herdDb.query(sql, params);
}
export { query };
