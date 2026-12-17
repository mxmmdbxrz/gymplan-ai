/**
 * The local SQLite database. Everything is saved on the phone first, so the
 * app works with no internet in the gym (spec: offline-first).
 *
 * Every synced row has created/updated/deleted timestamps; deletes only set
 * `deleted_at`, so nothing is lost by accident and cloud sync can be added later.
 */
import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'workout-rpg.db';

/** Each entry upgrades the database by one version. Never edit an old entry; add a new one. */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS custom_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    equipment TEXT,
    mechanic TEXT,
    primary_json TEXT NOT NULL,
    secondary_json TEXT NOT NULL,
    instructions TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS routines (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    position INTEGER NOT NULL,
    is_campaign INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS routine_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    routine_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    target_sets INTEGER NOT NULL,
    rep_min INTEGER NOT NULL,
    rep_max INTEGER NOT NULL,
    rest_seconds INTEGER NOT NULL,
    weight_step_kg REAL NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_routine_exercises_routine ON routine_exercises (routine_id);
  CREATE TABLE IF NOT EXISTS workouts (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    routine_id TEXT,
    kind TEXT NOT NULL DEFAULT 'normal',
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS idx_workouts_started ON workouts (started_at);
  CREATE TABLE IF NOT EXISTS workout_sets (
    id TEXT PRIMARY KEY NOT NULL,
    workout_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    exercise_position INTEGER NOT NULL,
    position INTEGER NOT NULL,
    type TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    reps INTEGER NOT NULL,
    rpe REAL,
    suggested_weight_kg REAL,
    suggested_reps INTEGER,
    completed_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_workout_sets_workout ON workout_sets (workout_id);
  CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise ON workout_sets (exercise_id);
  CREATE TABLE IF NOT EXISTS body_measurements (
    id TEXT PRIMARY KEY NOT NULL,
    measured_at INTEGER NOT NULL,
    weight_kg REAL NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS boss_attempts (
    id TEXT PRIMARY KEY NOT NULL,
    exercise_id TEXT NOT NULL,
    target_kg REAL NOT NULL,
    fought_at INTEGER NOT NULL,
    won INTEGER NOT NULL,
    workout_id TEXT,
    deleted_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS exercise_settings (
    exercise_id TEXT PRIMARY KEY NOT NULL,
    rep_min INTEGER NOT NULL,
    rep_max INTEGER NOT NULL,
    weight_step_kg REAL NOT NULL,
    rest_seconds INTEGER NOT NULL
  );
  `,
  // 2: food diary and progress photos
  `
  CREATE TABLE IF NOT EXISTS food_log (
    id TEXT PRIMARY KEY NOT NULL,
    day TEXT NOT NULL,
    meal TEXT NOT NULL,
    food_id TEXT,
    name TEXT NOT NULL,
    grams REAL NOT NULL,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    created_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS idx_food_log_day ON food_log (day);
  CREATE TABLE IF NOT EXISTS progress_photos (
    id TEXT PRIMARY KEY NOT NULL,
    taken_at INTEGER NOT NULL,
    pose TEXT NOT NULL,
    uri TEXT NOT NULL,
    weight_kg REAL,
    deleted_at INTEGER
  );
  `,
];

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** The opened, migrated database (opened once, shared by the whole app). */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await migrate(db);
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

/** A random id (UUID v4 format). Good enough for local rows; unique across devices in practice. */
export function newId(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[8 + Math.floor(Math.random() * 4)];
    else out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}
