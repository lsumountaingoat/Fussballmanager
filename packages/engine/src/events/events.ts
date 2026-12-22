import type { Condition, EventDef, EventEffects, EventOption } from '@fm/config';
import type { Rng } from '../core/rng.ts';

/** Messbare Lage, auf der die Ereignisse aufbauen. Fehlende Werte zählen als 0. */
export type Features = Readonly<Record<string, number>>;

const holds = (f: Features, [name, op, value]: Condition): boolean => {
  const v = f[name] ?? 0;
  return op === '<' ? v < value : op === '<=' ? v <= value : op === '>' ? v > value : op === '>=' ? v >= value : v === value;
};

export const conditionsHold = (def: EventDef, f: Features): boolean => def.when.every((c) => holds(f, c));

/** Gewicht eines Ereignisses in der gegebenen Lage: 0, wenn eine Bedingung fehlt, sonst Grundwert mal (1 + Zuschläge). */
export function weightOf(def: EventDef, f: Features): number {
  if (!conditionsHold(def, f)) return 0;
  let factor = 1;
  for (const [name, per, cap] of def.boost) factor += Math.min(cap, Math.max(0, (f[name] ?? 0) * per));
  return def.base * factor;
}

/** Zieht einen Index nach Gewicht, oder -1, wenn alles 0 ist. */
export function drawWeighted(weights: readonly number[], rng: Rng): number {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return -1;
  let x = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i]!;
    if (x < 0 && weights[i]! > 0) return i;
  }
  return weights.findLastIndex((w) => w > 0);
}

export function scaleEffects(effects: EventEffects, k: number): EventEffects {
  return Object.fromEntries(Object.entries(effects).map(([key, v]) => [key, (v as number) * k])) as EventEffects;
}

export function mergeEffects(a: EventEffects, b: EventEffects): EventEffects {
  const out: Record<string, number> = { ...(a as Record<string, number>) };
  for (const [key, v] of Object.entries(b)) out[key] = (out[key] ?? 0) + (v as number);
  return out as EventEffects;
}

/** Anzahl regulärer Ereignisse dieser Woche: gleichverteilt zwischen min und max, mal Faktor, Rest zufällig auf-/abgerundet. */
export function eventCount(min: number, max: number, factor: number, rng: Rng): number {
  const raw = rng.int(min, max) * factor;
  const base = Math.floor(raw);
  return base + (rng.chance(raw - base) ? 1 : 0);
}

export const optionOf = (def: EventDef, key: string): EventOption | undefined => def.options.find((o) => o.key === key);
