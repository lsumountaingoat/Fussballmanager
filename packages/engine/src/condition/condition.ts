import { chemistryConfig, fitnessConfig, matchConfig } from '@fm/config';
import { clamp, mean, round } from '../core/math.ts';

/** Erholung an einem Tag. Ältere Spieler brauchen länger (Bible 6). */
export function recover(fitness: number, age: number, medicalLevel: number): number {
  const c = fitnessConfig;
  const gain = Math.max(1.2, c.recoveryPerDay + c.recoveryPerMedicalLevel * medicalLevel - Math.max(0, age - 30) * c.recoveryLossPerYearOver30);
  return round(Math.min(c.max, fitness + gain), 1);
}

/** Neue Form nach einem Spieltag des Vereins. `rating` = null für Spieler ohne nennenswerten Einsatz. */
export function nextForm(form: number, rating: number | null): number {
  const f = matchConfig.form;
  if (rating === null) return round(form + (f.neutral - form) * f.idleReversion, 1);
  const target = clamp(f.neutral + (rating - matchConfig.playerRating.base) * f.perRatingPoint, 0, 100);
  return round(form + (target - form) * f.weight, 1);
}

/** Einfache Moral nach einem Spiel: Resultat, Einsatz im Vergleich zur Rolle, dazu ein Zug zur Mitte. */
export function nextMorale(morale: number, outcome: 'win' | 'draw' | 'loss', minutes: number, role: string): number {
  const m = chemistryConfig.morale;
  const expectation = m.roleExpectation[role as keyof typeof m.roleExpectation] ?? 0.4;
  const playing = minutes >= 60 ? m.played : minutes > 0 ? m.played / 2 : m.benched * expectation;
  return round(clamp(morale + m[outcome] * (minutes > 0 ? 1 : 0.5) + playing + (m.neutral - morale) * m.reversion, 0, 100), 1);
}

export interface ChemistryInput {
  /** Summe aller gespeicherten Beziehungen im Kader und Kadergrösse. */
  readonly relationshipSum: number;
  readonly squadSize: number;
  /** Integration der Spieler: wächst mit jedem gemeinsamen Spiel. */
  readonly integration: readonly number[];
  readonly morale: readonly number[];
  /** Führungsqualität von Kapitän und Führungsspielern. */
  readonly leadership: readonly number[];
  readonly familiarity: number;
}

/** Bestandteile der Teamchemie, je 0 bis 100, mit dem Gewicht aus Bible 7.2. */
export function chemistryParts(input: ChemistryInput): { relationships: number; integration: number; hierarchy: number; morale: number; familiarity: number } {
  const pairs = Math.max(1, (input.squadSize * (input.squadSize - 1)) / 2);
  return {
    relationships: clamp(58 + (input.relationshipSum / pairs) * 5, 0, 100),
    integration: mean(input.integration),
    hierarchy: input.leadership.length === 0 ? 30 : clamp(mean(input.leadership) + 8, 0, 100),
    morale: mean(input.morale),
    familiarity: input.familiarity,
  };
}

/** Wohin die Teamchemie strebt (Gewichte aus Bible 7.2). Gemeinsame Minuten stecken in der Integration. */
export function chemistryTarget(input: ChemistryInput): number {
  const w = chemistryConfig.weights;
  const p = chemistryParts(input);
  return (p.relationships * w.relationships + p.integration * (w.sharedMinutes + w.integration) * 0.85 + p.hierarchy * w.hierarchy + p.morale * w.morale + p.familiarity * w.tacticalFamiliarity) / 100;
}

export function nextChemistry(current: number, target: number): number {
  const step = chemistryConfig.maxChangePerMatch;
  return round(clamp(current + clamp((target - current) * 0.12, -step, step), 0, 100), 1);
}
