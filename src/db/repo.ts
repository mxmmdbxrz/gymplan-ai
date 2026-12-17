/**
 * All reads and writes to the local database. Screens call these functions;
 * nothing else in the app writes SQL.
 */
import type { PlannedDay } from '@/game/campaign';
import type { MealSlot } from '@/game/mealPlan';
import type { ExerciseSession } from '@/game/progression';
import type { LoggedWorkout, Profile, SetType } from '@/game/types';
import { BUILT_IN_EXERCISES, fromRaw, type LibraryExercise } from '@/library/exercises';
import type { MuscleGroup } from '@/library/muscles';

import { getDb, newId } from './db';
import type {
  BodyWeightEntry,
  ExerciseOverride,
  FoodLogEntry,
  NewFoodLogEntry,
  PhotoPose,
  ProgressPhoto,
  Routine,
  RoutineExercise,
  WorkoutDetail,
  WorkoutDetailSet,
  WorkoutDraft,
  WorkoutSummary,
} from './types';

// ─── Key-value settings ─────────────────────────────────────────────────────

async function getKv<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

async function setKv(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
}

async function deleteKv(key: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM kv WHERE key = ?', [key]);
}

export const getProfile = () => getKv<Profile>('profile');
export const saveProfile = (profile: Profile) => setKv('profile', profile);

export const getEquippedGear = async () => (await getKv<Record<string, string>>('gear_equipped')) ?? {};
export const saveEquippedGear = (equipped: Record<string, string>) => setKv('gear_equipped', equipped);

export const getDraft = () => getKv<WorkoutDraft>('active_workout');
export const saveDraft = (draft: WorkoutDraft) => setKv('active_workout', draft);
export const clearDraft = () => deleteKv('active_workout');

/** 'adventure' shows the hero and game extras; 'focus' is just the training. */
export const getAppMode = () => getKv<'adventure' | 'focus'>('app_mode');
export const saveAppMode = (mode: 'adventure' | 'focus') => setKv('app_mode', mode);

/** Unix ms when the current campaign started (chapter 1, week 1). */
export const getCampaignStart = () => getKv<number>('campaign_started_at');

// ─── Exercises ──────────────────────────────────────────────────────────────

interface CustomExerciseRow {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
  mechanic: string | null;
  primary_json: string;
  secondary_json: string;
  instructions: string;
}

let exerciseCache: { list: LibraryExercise[]; byId: Map<string, LibraryExercise> } | null = null;

/** Built-in plus custom exercises, cached until a custom exercise changes. */
export async function getExercises() {
  if (exerciseCache) return exerciseCache;
  const db = await getDb();
  const rows = await db.getAllAsync<CustomExerciseRow>(
    'SELECT * FROM custom_exercises WHERE deleted_at IS NULL ORDER BY name',
  );
  const custom: LibraryExercise[] = rows.map((r) => {
    const exercise = fromRaw(
      {
        id: r.id,
        name: r.name,
        category: r.category,
        equipment: r.equipment,
        level: null,
        force: null,
        mechanic: r.mechanic,
        primary: [],
        secondary: [],
        instructions: r.instructions ? r.instructions.split('\n') : [],
      },
      true,
    );
    // Custom exercises store game muscle groups directly.
    exercise.primary = safeJsonArray(r.primary_json) as MuscleGroup[];
    exercise.secondary = safeJsonArray(r.secondary_json) as MuscleGroup[];
    return exercise;
  });
  const list = [...custom, ...BUILT_IN_EXERCISES].sort((a, b) => a.name.localeCompare(b.name));
  exerciseCache = { list, byId: new Map(list.map((e) => [e.id, e])) };
  return exerciseCache;
}

function safeJsonArray(text: string): string[] {
  try {
    const value = JSON.parse(text);
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export interface NewCustomExercise {
  name: string;
  equipment: string | null;
  mechanic: 'compound' | 'isolation';
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  instructions: string;
}

export async function createCustomExercise(input: NewCustomExercise): Promise<string> {
  const db = await getDb();
  const id = `custom_${newId()}`;
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO custom_exercises (id, name, category, equipment, mechanic, primary_json, secondary_json, instructions, created_at, updated_at)
     VALUES (?, ?, 'strength', ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name.trim(),
      input.equipment,
      input.mechanic,
      JSON.stringify(input.primary),
      JSON.stringify(input.secondary.filter((m) => !input.primary.includes(m))),
      input.instructions.trim(),
      now,
      now,
    ],
  );
  exerciseCache = null;
  return id;
}

export async function deleteCustomExercise(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE custom_exercises SET deleted_at = ?, updated_at = ? WHERE id = ?', [Date.now(), Date.now(), id]);
  exerciseCache = null;
}

export async function getExerciseOverride(exerciseId: string): Promise<ExerciseOverride | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ rep_min: number; rep_max: number; weight_step_kg: number; rest_seconds: number }>(
    'SELECT rep_min, rep_max, weight_step_kg, rest_seconds FROM exercise_settings WHERE exercise_id = ?',
    [exerciseId],
  );
  return row
    ? { repMin: row.rep_min, repMax: row.rep_max, weightStepKg: row.weight_step_kg, restSeconds: row.rest_seconds }
    : null;
}

export async function saveExerciseOverride(exerciseId: string, o: ExerciseOverride): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO exercise_settings (exercise_id, rep_min, rep_max, weight_step_kg, rest_seconds) VALUES (?, ?, ?, ?, ?)',
    [exerciseId, o.repMin, o.repMax, o.weightStepKg, o.restSeconds],
  );
}

// ─── Routines and the campaign ──────────────────────────────────────────────

interface RoutineRow {
  id: string;
  name: string;
  position: number;
  is_campaign: number;
}

interface RoutineExerciseRow {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  target_sets: number;
  rep_min: number;
  rep_max: number;
  rest_seconds: number;
  weight_step_kg: number;
}

function toRoutineExercise(r: RoutineExerciseRow): RoutineExercise {
  return {
    id: r.id,
    exerciseId: r.exercise_id,
    position: r.position,
    targetSets: r.target_sets,
    repMin: r.rep_min,
    repMax: r.rep_max,
    restSeconds: r.rest_seconds,
    weightStepKg: r.weight_step_kg,
  };
}

export async function listRoutines(): Promise<Routine[]> {
  const db = await getDb();
  const routines = await db.getAllAsync<RoutineRow>(
    'SELECT id, name, position, is_campaign FROM routines WHERE deleted_at IS NULL ORDER BY is_campaign DESC, position, created_at',
  );
  const exercises = await db.getAllAsync<RoutineExerciseRow>(
    `SELECT re.* FROM routine_exercises re JOIN routines r ON r.id = re.routine_id
     WHERE r.deleted_at IS NULL ORDER BY re.position`,
  );
  return routines.map((r) => ({
    id: r.id,
    name: r.name,
    position: r.position,
    isCampaign: r.is_campaign === 1,
    exercises: exercises.filter((e) => e.routine_id === r.id).map(toRoutineExercise),
  }));
}

export async function getRoutine(id: string): Promise<Routine | null> {
  const all = await listRoutines();
  return all.find((r) => r.id === id) ?? null;
}

export interface RoutineInput {
  id?: string;
  name: string;
  exercises: Omit<RoutineExercise, 'id' | 'position'>[];
}

/** Create or update a routine (its exercise list is replaced). Returns its id. */
export async function saveRoutine(input: RoutineInput, isCampaign = false): Promise<string> {
  const db = await getDb();
  const now = Date.now();
  const id = input.id ?? newId();
  await db.withTransactionAsync(async () => {
    if (input.id) {
      await db.runAsync('UPDATE routines SET name = ?, updated_at = ? WHERE id = ?', [input.name.trim(), now, id]);
      await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', [id]);
    } else {
      const max = await db.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM routines');
      await db.runAsync(
        'INSERT INTO routines (id, name, position, is_campaign, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, input.name.trim(), (max?.p ?? 0) + 1, isCampaign ? 1 : 0, now, now],
      );
    }
    let position = 0;
    for (const e of input.exercises) {
      await db.runAsync(
        `INSERT INTO routine_exercises (id, routine_id, exercise_id, position, target_sets, rep_min, rep_max, rest_seconds, weight_step_kg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId(), id, e.exerciseId, position++, e.targetSets, e.repMin, e.repMax, e.restSeconds, e.weightStepKg],
      );
    }
  });
  return id;
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE routines SET deleted_at = ?, updated_at = ? WHERE id = ?', [Date.now(), Date.now(), id]);
}

/** Replace the campaign routines with a freshly built plan. */
export async function replaceCampaign(days: PlannedDay[]): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.runAsync('UPDATE routines SET deleted_at = ?, updated_at = ? WHERE is_campaign = 1 AND deleted_at IS NULL', [
    now,
    now,
  ]);
  for (const [index, day] of days.entries()) {
    const id = newId();
    await db.runAsync(
      'INSERT INTO routines (id, name, position, is_campaign, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)',
      [id, day.name, index, now, now],
    );
    for (const [position, e] of day.exercises.entries()) {
      await db.runAsync(
        `INSERT INTO routine_exercises (id, routine_id, exercise_id, position, target_sets, rep_min, rep_max, rest_seconds, weight_step_kg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId(), id, e.exerciseId, position, e.sets, e.repMin, e.repMax, e.restSeconds, e.weightStepKg],
      );
    }
  }
  await setKv('campaign_started_at', now);
}

// ─── Workouts ───────────────────────────────────────────────────────────────

interface WorkoutRow {
  id: string;
  name: string;
  routine_id: string | null;
  kind: string;
  started_at: number;
  ended_at: number;
  notes: string;
}

interface SetRow {
  workout_id: string;
  exercise_id: string;
  exercise_position: number;
  position: number;
  type: string;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  suggested_weight_kg: number | null;
  suggested_reps: number | null;
}

function toDetailSet(r: SetRow): WorkoutDetailSet {
  return {
    exerciseId: r.exercise_id,
    exercisePosition: r.exercise_position,
    type: r.type as SetType,
    weightKg: r.weight_kg,
    reps: r.reps,
    rpe: r.rpe,
    suggestedWeightKg: r.suggested_weight_kg,
    suggestedReps: r.suggested_reps,
  };
}

/** Saves a finished mission (only completed sets) and, for a boss fight, the attempt. Returns the workout id. */
export async function saveFinishedWorkout(draft: WorkoutDraft, endedAt: number): Promise<string> {
  const db = await getDb();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO workouts (id, name, routine_id, kind, started_at, ended_at, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [draft.id, draft.name, draft.routineId, draft.kind, draft.startedAt, endedAt, draft.notes, now, now],
    );
    for (const [exercisePosition, exercise] of draft.exercises.entries()) {
      let position = 0;
      for (const set of exercise.sets) {
        if (!set.done || set.weightKg === null || set.reps === null) continue;
        await db.runAsync(
          `INSERT INTO workout_sets (id, workout_id, exercise_id, exercise_position, position, type, weight_kg, reps, rpe,
             suggested_weight_kg, suggested_reps, completed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId(),
            draft.id,
            exercise.exerciseId,
            exercisePosition,
            position++,
            set.type,
            set.weightKg,
            set.reps,
            set.rpe,
            set.suggestedWeightKg,
            set.suggestedReps,
            endedAt,
          ],
        );
      }
    }
  });
  return draft.id;
}

/** Every finished workout with its sets, for the game replay. */
export async function loadLoggedWorkouts(): Promise<LoggedWorkout[]> {
  const db = await getDb();
  const workouts = await db.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE deleted_at IS NULL ORDER BY started_at',
  );
  const sets = await db.getAllAsync<SetRow>(
    `SELECT s.* FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
     WHERE w.deleted_at IS NULL ORDER BY s.workout_id, s.exercise_position, s.position`,
  );
  const byWorkout = new Map<string, SetRow[]>();
  for (const s of sets) {
    const list = byWorkout.get(s.workout_id) ?? [];
    list.push(s);
    byWorkout.set(s.workout_id, list);
  }
  return workouts.map((w) => ({
    id: w.id,
    name: w.name,
    routineId: w.routine_id,
    kind: w.kind === 'boss' ? 'boss' : 'normal',
    startedAt: w.started_at,
    endedAt: w.ended_at,
    sets: (byWorkout.get(w.id) ?? []).map((s) => ({
      exerciseId: s.exercise_id,
      type: s.type as SetType,
      weightKg: s.weight_kg,
      reps: s.reps,
      rpe: s.rpe,
      suggestedWeightKg: s.suggested_weight_kg,
      suggestedReps: s.suggested_reps,
    })),
  }));
}

export async function listWorkoutSummaries(limit = 200): Promise<WorkoutSummary[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<
    WorkoutRow & { set_count: number; exercise_count: number; volume: number | null }
  >(
    `SELECT w.*, COUNT(s.id) AS set_count, COUNT(DISTINCT s.exercise_id) AS exercise_count,
       SUM(CASE WHEN s.type != 'warmup' THEN s.weight_kg * s.reps ELSE 0 END) AS volume
     FROM workouts w LEFT JOIN workout_sets s ON s.workout_id = w.id
     WHERE w.deleted_at IS NULL GROUP BY w.id ORDER BY w.started_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    routineId: r.routine_id,
    kind: r.kind === 'boss' ? 'boss' : 'normal',
    startedAt: r.started_at,
    endedAt: r.ended_at,
    setCount: r.set_count,
    exerciseCount: r.exercise_count,
    volumeKg: r.volume ?? 0,
  }));
}

export async function getWorkoutDetail(id: string): Promise<WorkoutDetail | null> {
  const db = await getDb();
  const w = await db.getFirstAsync<WorkoutRow>('SELECT * FROM workouts WHERE id = ? AND deleted_at IS NULL', [id]);
  if (!w) return null;
  const sets = (
    await db.getAllAsync<SetRow>('SELECT * FROM workout_sets WHERE workout_id = ? ORDER BY exercise_position, position', [id])
  ).map(toDetailSet);
  const working = sets.filter((s) => s.type !== 'warmup');
  return {
    id: w.id,
    name: w.name,
    routineId: w.routine_id,
    kind: w.kind === 'boss' ? 'boss' : 'normal',
    startedAt: w.started_at,
    endedAt: w.ended_at,
    notes: w.notes,
    setCount: sets.length,
    exerciseCount: new Set(sets.map((s) => s.exerciseId)).size,
    volumeKg: working.reduce((sum, s) => sum + s.weightKg * s.reps, 0),
    sets,
  };
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE workouts SET deleted_at = ?, updated_at = ? WHERE id = ?', [Date.now(), Date.now(), id]);
  await db.runAsync('UPDATE boss_attempts SET deleted_at = ? WHERE workout_id = ?', [Date.now(), id]);
}

/** Past normal sessions of one exercise, newest first (boss attempts are left out). */
export async function getExerciseSessions(exerciseId: string, limit = 12): Promise<ExerciseSession[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SetRow & { started_at: number }>(
    `SELECT s.*, w.started_at FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
     WHERE s.exercise_id = ? AND w.deleted_at IS NULL AND w.kind = 'normal'
     AND w.id IN (
       SELECT w2.id FROM workouts w2 JOIN workout_sets s2 ON s2.workout_id = w2.id
       WHERE s2.exercise_id = ? AND w2.deleted_at IS NULL AND w2.kind = 'normal'
       GROUP BY w2.id ORDER BY w2.started_at DESC LIMIT ?
     )
     ORDER BY w.started_at DESC, s.position`,
    [exerciseId, exerciseId, limit],
  );
  const sessions: ExerciseSession[] = [];
  for (const r of rows) {
    let current = sessions[sessions.length - 1];
    if (!current || current.date !== r.started_at) {
      current = { date: r.started_at, sets: [] };
      sessions.push(current);
    }
    current.sets.push({ type: r.type as SetType, weightKg: r.weight_kg, reps: r.reps, rpe: r.rpe });
  }
  return sessions;
}

// ─── Body weight ────────────────────────────────────────────────────────────

export async function listBodyWeights(): Promise<BodyWeightEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; measured_at: number; weight_kg: number }>(
    'SELECT id, measured_at, weight_kg FROM body_measurements WHERE deleted_at IS NULL ORDER BY measured_at',
  );
  return rows.map((r) => ({ id: r.id, measuredAt: r.measured_at, weightKg: r.weight_kg }));
}

export async function addBodyWeight(weightKg: number, measuredAt = Date.now()): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT INTO body_measurements (id, measured_at, weight_kg) VALUES (?, ?, ?)', [
    newId(),
    measuredAt,
    weightKg,
  ]);
}

export async function deleteBodyWeight(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE body_measurements SET deleted_at = ? WHERE id = ?', [Date.now(), id]);
}

// ─── AI ─────────────────────────────────────────────────────────────────────

/** A random id for this install, so the AI server can apply a daily limit per phone. */
export async function getClientId(): Promise<string> {
  const existing = await getKv<string>('client_id');
  if (existing) return existing;
  const id = newId();
  await setKv('client_id', id);
  return id;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  at: number;
}

export const getCoachChat = async () => (await getKv<ChatMessage[]>('coach_chat')) ?? [];
export const saveCoachChat = (messages: ChatMessage[]) => setKv('coach_chat', messages.slice(-60));

/** Lasting facts the coach remembers about the player (injuries, preferences…). */
export const getCoachMemory = async () => (await getKv<string[]>('coach_memory')) ?? [];
export const saveCoachMemory = (facts: string[]) => setKv('coach_memory', facts.slice(-30));

// ─── Food diary ─────────────────────────────────────────────────────────────

/** Local calendar day as "YYYY-MM-DD". */
export function dayKey(time = Date.now()): string {
  const d = new Date(time);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface FoodRow {
  id: string;
  day: string;
  meal: string;
  food_id: string | null;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: number;
}

export async function listFoodLog(day: string): Promise<FoodLogEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<FoodRow>(
    'SELECT * FROM food_log WHERE day = ? AND deleted_at IS NULL ORDER BY created_at',
    [day],
  );
  return rows.map((r) => ({
    id: r.id,
    day: r.day,
    meal: r.meal as MealSlot,
    foodId: r.food_id,
    name: r.name,
    grams: r.grams,
    kcal: r.kcal,
    protein: r.protein,
    carbs: r.carbs,
    fat: r.fat,
    createdAt: r.created_at,
  }));
}

export async function addFoodLog(entries: NewFoodLogEntry[]): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    let i = 0;
    for (const e of entries) {
      await db.runAsync(
        'INSERT INTO food_log (id, day, meal, food_id, name, grams, kcal, protein, carbs, fat, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [newId(), e.day, e.meal, e.foodId, e.name, e.grams, e.kcal, e.protein, e.carbs, e.fat, now + i],
      );
      i += 1;
    }
  });
}

export async function deleteFoodLog(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE food_log SET deleted_at = ? WHERE id = ?', [Date.now(), id]);
}

/** Water drunk on a day, in ml. */
export const getWater = async (day: string) => (await getKv<number>(`water:${day}`)) ?? 0;
export const setWater = (day: string, ml: number) => setKv(`water:${day}`, Math.max(0, Math.round(ml)));

// ─── Progress photos ────────────────────────────────────────────────────────

export async function listProgressPhotos(): Promise<ProgressPhoto[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; taken_at: number; pose: string; uri: string; weight_kg: number | null }>(
    'SELECT id, taken_at, pose, uri, weight_kg FROM progress_photos WHERE deleted_at IS NULL ORDER BY taken_at',
  );
  return rows.map((r) => ({ id: r.id, takenAt: r.taken_at, pose: r.pose as PhotoPose, uri: r.uri, weightKg: r.weight_kg }));
}

export async function addProgressPhoto(photo: Omit<ProgressPhoto, 'id'>): Promise<string> {
  const db = await getDb();
  const id = newId();
  await db.runAsync('INSERT INTO progress_photos (id, taken_at, pose, uri, weight_kg) VALUES (?, ?, ?, ?, ?)', [
    id,
    photo.takenAt,
    photo.pose,
    photo.uri,
    photo.weightKg,
  ]);
  return id;
}

export async function deleteProgressPhoto(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE progress_photos SET deleted_at = ? WHERE id = ?', [Date.now(), id]);
}

// ─── Export and reset ───────────────────────────────────────────────────────

function csvCell(value: string | number | null): string {
  if (value === null) return '';
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Every logged set as CSV (spec: data export). */
export async function exportWorkoutsCsv(exerciseName: (id: string) => string): Promise<string> {
  const db = await getDb();
  const rows = await db.getAllAsync<SetRow & { name: string; started_at: number; kind: string }>(
    `SELECT s.*, w.name, w.started_at, w.kind FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
     WHERE w.deleted_at IS NULL ORDER BY w.started_at, s.exercise_position, s.position`,
  );
  const header = ['date', 'workout', 'kind', 'exercise', 'set_type', 'weight_kg', 'reps', 'rpe'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [
        new Date(r.started_at).toISOString(),
        r.name,
        r.kind,
        exerciseName(r.exercise_id),
        r.type,
        r.weight_kg,
        r.reps,
        r.rpe,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}

/** Deletes every table's rows. Used by "Delete all my data" in settings. */
export async function wipeAllData(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const table of [
      'kv',
      'custom_exercises',
      'routines',
      'routine_exercises',
      'workouts',
      'workout_sets',
      'body_measurements',
      'boss_attempts',
      'exercise_settings',
      'food_log',
      'progress_photos',
    ]) {
      await db.execAsync(`DELETE FROM ${table}`);
    }
  });
  exerciseCache = null;
}
