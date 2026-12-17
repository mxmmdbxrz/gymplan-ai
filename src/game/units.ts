/**
 * Weight units. The database always stores kilograms; the screen shows the
 * player's chosen unit.
 */
import type { Units } from './types';

export const KG_PER_LB = 0.45359237;

export function kgToDisplay(kg: number, units: Units): number {
  return units === 'kg' ? kg : kg / KG_PER_LB;
}

export function displayToKg(value: number, units: Units): number {
  return units === 'kg' ? value : value * KG_PER_LB;
}

/** Round to the nearest multiple of `step` (e.g. 2.5). Avoids float noise like 77.50000001. */
export function roundToStep(value: number, step: number): number {
  if (step <= 0) return value;
  const rounded = Math.round(value / step) * step;
  return Math.round(rounded * 1000) / 1000;
}

/** Round up to the next multiple of `step`. */
export function ceilToStep(value: number, step: number): number {
  if (step <= 0) return value;
  const rounded = Math.ceil(value / step - 1e-9) * step;
  return Math.round(rounded * 1000) / 1000;
}

/** "77.5", "80", "176.4" — at most one decimal, no trailing zeros. */
export function formatNumber(value: number): string {
  const r = Math.round(value * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/** Format a stored kg value in the player's units, e.g. "77.5 kg" or "170 lb". */
export function formatWeight(kg: number, units: Units, withUnit = true): string {
  const value = units === 'kg' ? kg : roundToStep(kgToDisplay(kg, units), 0.5);
  return withUnit ? `${formatNumber(value)} ${units}` : formatNumber(value);
}

/** Default weight step shown to the player: 2.5 kg or 5 lb. */
export function defaultDisplayStep(units: Units): number {
  return units === 'kg' ? 2.5 : 5;
}

/** Parse what the player typed ("77,5" or "77.5"); returns null for junk. */
export function parseNumberInput(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : null;
}
