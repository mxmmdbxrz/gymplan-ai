#!/usr/bin/env node
/**
 * Matches a bought GIF pack to our exercise library by name.
 *
 * Usage (after buying the pack and unzipping its data file):
 *   node scripts/match-gifs.mjs path/to/vendor-exercises.json [--name=name] [--file=gifUrl] [--equipment=equipment]
 *
 * - The vendor file must be a JSON array of exercises.
 * - --name: field with the exercise name (default "name").
 * - --file: field with the GIF path or URL (default "gifUrl"); only the file name is kept.
 * - --equipment: optional field with equipment, used as a tie-breaker.
 *
 * Writes src/library/data/gif-map.json (our id → GIF file name) and
 * scripts/gif-match-report.csv (every exercise, its best match and score)
 * so weak matches can be checked by hand.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const args = process.argv.slice(2);
const vendorPath = args.find((a) => !a.startsWith('--'));
const opt = (key, fallback) => args.find((a) => a.startsWith(`--${key}=`))?.split('=')[1] ?? fallback;
if (!vendorPath) {
  console.error('Usage: node scripts/match-gifs.mjs vendor.json [--name=name] [--file=gifUrl] [--equipment=equipment]');
  process.exit(1);
}
const nameKey = opt('name', 'name');
const fileKey = opt('file', 'gifUrl');
const equipKey = opt('equipment', 'equipment');
const ACCEPT = Number(opt('accept', '0.8'));

const SYNONYMS = [
  [/\bdb\b/g, 'dumbbell'],
  [/\bbb\b/g, 'barbell'],
  [/\bkb\b/g, 'kettlebell'],
  [/push ?ups?/g, 'pushup'],
  [/pull ?ups?/g, 'pullup'],
  [/chin ?ups?/g, 'chinup'],
  [/sit ?ups?/g, 'situp'],
  [/step ?ups?/g, 'stepup'],
  [/flyes?/g, 'fly'],
  [/curls/g, 'curl'],
  [/raises/g, 'raise'],
  [/rows/g, 'row'],
  [/lunges/g, 'lunge'],
  [/squats/g, 'squat'],
  [/extensions/g, 'extension'],
  [/presses/g, 'press'],
  [/triceps/g, 'tricep'],
  [/bicep\b/g, 'biceps'],
  [/e-?z/g, 'ez'],
];
const STOP = new Set(['the', 'a', 'with', 'on', 'of', 'and', 'to', 'version', 'medium', 'grip', 'v', 'vs']);

function tokens(name) {
  let s = String(name).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
  for (const [re, to] of SYNONYMS) s = s.replace(re, to);
  return new Set(s.split(/\s+/).filter((w) => w && !STOP.has(w)));
}

function similarity(a, b) {
  let shared = 0;
  for (const t of a) if (b.has(t)) shared += 1;
  return (2 * shared) / (a.size + b.size || 1);
}

const ours = JSON.parse(readFileSync(join(root, 'src/library/data/exercises.json'), 'utf8'));
const vendor = JSON.parse(readFileSync(vendorPath, 'utf8'));
if (!Array.isArray(vendor)) {
  console.error('The vendor file must be a JSON array.');
  process.exit(1);
}
const vendorItems = vendor
  .filter((v) => v[nameKey] && v[fileKey])
  .map((v) => ({ name: v[nameKey], file: basename(String(v[fileKey])), equipment: String(v[equipKey] ?? '').toLowerCase(), tokens: tokens(v[nameKey]) }));

const map = {};
const report = [['our_id', 'our_name', 'vendor_name', 'gif', 'score', 'accepted']];
let accepted = 0;
for (const e of ours) {
  const t = tokens(e.name);
  let best = null;
  let bestScore = 0;
  for (const v of vendorItems) {
    let score = similarity(t, v.tokens);
    if (e.equipment && v.equipment && v.equipment.includes(String(e.equipment).split(' ')[0])) score += 0.05;
    if (score > bestScore) {
      best = v;
      bestScore = score;
    }
  }
  const ok = best !== null && bestScore >= ACCEPT;
  if (ok) {
    map[e.id] = best.file;
    accepted += 1;
  }
  report.push([e.id, e.name, best?.name ?? '', best?.file ?? '', bestScore.toFixed(2), ok ? 'yes' : 'CHECK']);
}

writeFileSync(join(root, 'src/library/data/gif-map.json'), JSON.stringify(map, null, 2) + '\n');
const csv = report.map((row) => row.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(',')).join('\n');
writeFileSync(join(here, 'gif-match-report.csv'), csv + '\n');
console.log(`Matched ${accepted} of ${ours.length} exercises (score ≥ ${ACCEPT}).`);
console.log('Check the rows marked CHECK in scripts/gif-match-report.csv and add good ones to gif-map.json by hand.');
