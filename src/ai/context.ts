/** A short text about the player for the AI coach: goal, program, recent training, food. */
import type { FoodLogEntry } from '@/db/types';
import { weeklyVolume } from '@/game/league';
import { programById } from '@/game/programs';
import { dayStreak } from '@/game/streak';
import { weekStart } from '@/game/weeks';
import { isWorkingSet } from '@/game/types';
import { shortDate } from '@/state/derived';
import { targetsFor, totalsOf } from '@/state/food';
import type { GameData } from '@/state/gameData';
import { strengthOverview } from '@/state/strength';

export function coachContext(data: GameData, foodToday: FoodLogEntry[]): string {
  const p = data.profile;
  if (!p) return 'No profile yet.';
  const lines: string[] = [];
  const bodyKg = data.bodyWeights.at(-1)?.weightKg ?? null;
  lines.push(`Goal: ${p.goal}. Experience: ${p.experience}. Trains ${p.daysPerWeek} days a week, ${p.sessionMinutes} min.`);
  if (p.sex) lines.push(`Sex: ${p.sex}.${p.birthYear ? ` Born ${p.birthYear}.` : ''}${p.heightCm ? ` Height ${p.heightCm} cm.` : ''}`);
  if (bodyKg !== null) lines.push(`Body weight ${bodyKg} kg${p.targetWeightKg ? `, target ${p.targetWeightKg} kg` : ''}.`);
  if (p.limits && p.limits.length > 0) lines.push(`Sore joints: ${p.limits.join(', ')}.`);
  if (p.diet && p.diet !== 'any') lines.push(`Diet: ${p.diet}.`);
  const program = programById(p.programId);
  lines.push(`Program: ${program ? `${program.name} (${program.weeks} weeks)` : 'a custom plan'}. Units: ${p.units}.`);
  const daily = dayStreak(data.workouts.map((w) => w.startedAt), p.daysPerWeek, data.now);
  const strength = strengthOverview(data);
  const thisWeek = weekStart(data.now);
  const volume = weeklyVolume(data.workouts);
  const weekWorkouts = data.workouts.filter((w) => w.startedAt >= thisWeek).length;
  lines.push(
    `${data.state.totalWorkouts} workouts logged. Day streak: ${daily.days} days (best ${daily.bestDays}). This week: ${weekWorkouts} of ${p.daysPerWeek} workouts, ${Math.round(volume.get(thisWeek) ?? 0)} kg lifted; last week ${Math.round(volume.get(thisWeek - 7 * 86_400_000) ?? 0)} kg.`,
  );
  lines.push(
    `Strength level: ${strength.overallName}.${strength.lifts
      .slice(0, 4)
      .map((l) => ` ${l.exercise.name}: ${l.level.levelName} (${l.level.metric === 'kg' ? `est. max ${Math.round(l.level.value)} kg` : `${l.level.value} reps`}).`)
      .join('')}`,
  );
  if (data.nextMission) lines.push(`Next workout: ${data.nextMission.name}.`);

  const recent = data.workouts.slice(-3).reverse();
  for (const w of recent) {
    const byExercise = new Map<string, string[]>();
    for (const s of w.sets.filter(isWorkingSet)) {
      const name = data.exerciseById.get(s.exerciseId)?.name ?? s.exerciseId;
      const list = byExercise.get(name) ?? [];
      list.push(`${s.weightKg}×${s.reps}`);
      byExercise.set(name, list);
    }
    const sets = [...byExercise.entries()].map(([n, l]) => `${n} ${l.join(', ')}`).join('; ');
    lines.push(`Workout ${shortDate(w.startedAt)} "${w.name}": ${sets || 'no sets'}.`);
  }

  const targets = targetsFor(p, bodyKg);
  if (targets) {
    const eaten = totalsOf(foodToday);
    lines.push(
      `Food targets: ${targets.kcal} kcal, protein ${targets.proteinG} g. Eaten today: ${Math.round(eaten.kcal)} kcal, protein ${Math.round(eaten.protein)} g.`,
    );
  }
  return lines.join('\n');
}
