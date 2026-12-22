import { competitionConfig, LEAGUES, type CountryKey } from '@fm/config';

export type SlotType = 'diamondDirect' | 'diamondQualifying' | 'goldCup' | 'goldDirect' | 'goldQualifying';
export type SlotAllocation = Record<SlotType, number>;

/** Reihenfolge, in der ein Land über dem Limit Plätze abgibt. Den Platz des Pokalsiegers behält jedes Land. */
const GIVE_UP_ORDER = ['goldQualifying', 'goldDirect', 'diamondQualifying', 'diamondDirect'] as const;

export const totalSlots = (slots: SlotAllocation): number => Object.values(slots).reduce((a, b) => a + b, 0);

export function internationalLimit(country: CountryKey): number {
  const top = LEAGUES.find((league) => league.country === country && league.tier === 1)!;
  return Math.floor(top.clubs * competitionConfig.international.maxShareOfTopLeague);
}

/**
 * Verteilt die Startplätze nach Koeffizientenrang. Liegt ein Land über der Obergrenze, wandern seine
 * schwächsten Plätze an das bestplatzierte Land mit freier Kapazität. Die Summe je Platztyp bleibt gleich.
 */
export function allocateInternationalSlots(ranking: readonly CountryKey[]): Map<CountryKey, SlotAllocation> {
  const { slotsByRank } = competitionConfig.international;
  if (ranking.length !== slotsByRank.length) throw new Error('Rangliste und Platzverteilung sind verschieden lang.');
  const result = new Map<CountryKey, SlotAllocation>(ranking.map((country, i) => [country, { ...slotsByRank[i]! }]));

  const surplus: SlotType[] = [];
  for (const country of ranking) {
    const slots = result.get(country)!;
    for (const type of GIVE_UP_ORDER) {
      while (totalSlots(slots) > internationalLimit(country) && slots[type] > 0) {
        slots[type] -= 1;
        surplus.push(type);
      }
    }
  }
  // Wertvollste Plätze zuerst vergeben.
  for (const type of surplus.reverse()) {
    const receiver = ranking.find((country) => totalSlots(result.get(country)!) < internationalLimit(country));
    if (!receiver) throw new Error('Zu wenig Erstligisten für die internationalen Startplätze.');
    result.get(receiver)![type] += 1;
  }
  return result;
}
