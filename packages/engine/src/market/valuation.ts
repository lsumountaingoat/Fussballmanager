import { transferConfig, worldConfig } from '@fm/config';

/** Lineare Zwischenwerte einer aufsteigenden Stützpunkttabelle. */
export function interpolate(table: ReadonlyArray<readonly [x: number, y: number]>, x: number): number {
  const first = table[0]!;
  const last = table.at(-1)!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  const i = table.findIndex(([px]) => px >= x);
  const [x0, y0] = table[i - 1]!;
  const [x1, y1] = table[i]!;
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** Rundet auf zwei bis drei führende Stellen, damit Beträge glaubwürdig aussehen. */
export function roundMoney(amount: number): number {
  let step = 1;
  while (amount / step >= 1000) step *= 10;
  return Math.round(amount / step) * step;
}

/**
 * Marktwert aus Overall, Alter und Restlaufzeit (Bible 12.2-12.5). Das verborgene Potenzial fliesst
 * bewusst nicht ein; den begrenzten Einfluss über Leistung und Reputation ergänzt Etappe 5.
 */
export function marketValue(overall: number, age: number, contractMonths: number): number {
  const base = overall < 40 ? (25_000 * Math.max(5, overall - 20)) / 20 : interpolate(transferConfig.baseValueByOverall, overall);
  const ageFactor = transferConfig.ageMultipliers.find((band) => age <= band.maxAge)!.factor;
  const contract = interpolate(transferConfig.contractMultipliers.map((m) => [m.months, m.factor] as const), contractMonths);
  return roundMoney(base * ageFactor * contract);
}

/** Üblicher Wochenlohn in CHF. `leagueFactor` kommt aus der Liga des Vereins. */
export function typicalWage(overall: number, age: number, leagueFactor: number): number {
  const ageFactor = age <= 19 ? 0.6 : age <= 21 ? 0.8 : age >= 33 ? 0.9 : 1;
  return Math.max(100, roundMoney(interpolate(worldConfig.weeklyWageByOverall, overall) * ageFactor * leagueFactor));
}
