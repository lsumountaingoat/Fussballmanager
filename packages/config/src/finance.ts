/** FinanceConfig. Quelle: Balancing Bible 13. Begründung und Kalibrierung: docs/01-entscheidungen.md, Etappe 5. */
import type { ClubStrategy } from './world.ts';

export interface LeagueIncome {
  /** Durchschnittlicher Jahresumsatz eines Vereins dieser Liga in CHF. */
  readonly revenue: number;
  /** Skaliert die Ticketeinnahmen aus Auslastung mal Eintrittspreis. */
  readonly ticketScale: number;
}

export const financeConfig = {
  weeksPerYear: 52,
  /** Heimspiele eines Reservevereins, die ausserhalb der Simulation gespielt werden. */
  reserveHomeMatches: 15,
  /** Anteile am Ligaumsatz. Die Tickets ergeben sich aus Zuschauern und Preis, nicht aus einem Anteil. */
  shares: { tv: 0.27, sponsoring: 0.27, merchandising: 0.07, prizeMoney: 0.07 },
  sponsoringExponent: 1.6,
  merchandisingExponent: 1.2,
  /** Zuschauer = Kapazität mal Auslastung. */
  attendance: { base: 0.36, perReputation: 0.0058, perAtmosphere: 0.0016, perOpponentReputation: 0.0012, min: 0.3, max: 1 },
  /** Preisgeld je Tabellenplatz: Faktor für den Ersten, der Letzte bekommt `lastFactor`, dazwischen linear. */
  prizeFactors: { first: 1.7, last: 0.35 },
  /** Prämie für eine erreichte Pokalrunde als Anteil des Ligaumsatzes, mal Rundennummer. */
  cupRoundPrize: 0.004,
  /** Preisgelder der Diamond und Gold League als Anteil des Ligaumsatzes. Die Diamond League zahlt mehr als das Doppelte der Gold League. */
  internationalPrize: {
    diamond: { participation: 0.05, win: 0.012, draw: 0.004, group: 0.02, quarter: 0.03, semi: 0.04, final: 0.05, title: 0.08 },
    gold: { participation: 0.015, win: 0.004, draw: 0.0013, group: 0.006, quarter: 0.01, semi: 0.013, final: 0.017, title: 0.03 },
  },
  /** Kosten für Einrichtungen: Anteil des Ligaumsatzes je Stufe und Jahr. Das Stadion kostet je Sitzplatz. */
  facilityCostShare: 0.0032,
  stadiumCostPerSeat: 22,
  /** Prämien der KI-Vereine als Anteil der Lohnsumme. Der Mensch zahlt die tatsächlich vereinbarten. */
  aiBonusShare: 0.04,
  leagues: {
    'england-1': { revenue: 32_680_000, ticketScale: 0.261 },
    'england-2': { revenue: 9_900_000, ticketScale: 0.137 },
    'england-3': { revenue: 4_440_000, ticketScale: 0.154 },
    'england-4': { revenue: 2_460_000, ticketScale: 0.183 },
    'england-reserve': { revenue: 1_320_000, ticketScale: 0.737 },
    'germany-1': { revenue: 19_240_000, ticketScale: 0.178 },
    'germany-2': { revenue: 7_650_000, ticketScale: 0.127 },
    'germany-3': { revenue: 3_790_000, ticketScale: 0.15 },
    'germany-reserve': { revenue: 1_740_000, ticketScale: 0.46 },
    'switzerland-1': { revenue: 7_270_000, ticketScale: 0.259 },
    'switzerland-2': { revenue: 3_070_000, ticketScale: 0.34 },
    'switzerland-reserve': { revenue: 1_270_000, ticketScale: 1.042 },
    'spain-1': { revenue: 22_700_000, ticketScale: 0.199 },
    'spain-2': { revenue: 6_180_000, ticketScale: 0.146 },
    'spain-3': { revenue: 3_040_000, ticketScale: 0.203 },
    'spain-reserve': { revenue: 1_500_000, ticketScale: 0.516 },
  } as Record<string, LeagueIncome>,
  /** Finanzstatus aus (Konto - Schulden) geteilt durch die Jahresausgaben. */
  status: { veryStable: 0.35, stable: 0.08, strained: -0.15 },
  /** Anteil des erwarteten Jahresumsatzes, den ein Verein als Lohnbudget freigibt. */
  wageShare: { trainingClub: 0.56, thrifty: 0.5, ambitious: 0.74, traditional: 0.68, wealthy: 0.72, international: 0.72 } satisfies Record<ClubStrategy, number>,
  /** Anteil des freien Geldes, der als Transferbudget freigegeben wird. */
  transferShare: { trainingClub: 0.3, thrifty: 0.25, ambitious: 0.6, traditional: 0.4, wealthy: 0.6, international: 0.55 } satisfies Record<ClubStrategy, number>,
  /** Anteil des Geldes über der Rücklage, der zu Saisonbeginn Schulden tilgt. */
  debtRepayShare: 0.25,
  /** Überschuss über `capShare` Jahresausgaben fliesst zu `share` an die Eigentümer. Ohne diese Senke würde sich das Geld der ganzen Welt anhäufen. */
  surplus: { capShare: 0.9, share: 0.4 },
  /** Rücklage in Anteilen der Jahresausgaben, die nicht in Transfers fliesst. */
  reserveShare: 0.1,
  /** Statusfolgen für das Transferbudget. */
  transferBudgetByStatus: { veryStable: 1, stable: 1, strained: 0.4, critical: 0, insolvent: 0 },
  /** Wird ein Verein zahlungsunfähig, springt ein Investor ein. Er deckt die Lücke und schreibt sie als Schulden an. */
  rescue: { balanceShareOfOutflow: 0.06, reputationPenalty: 2, transferBanDays: 365 },
  /** Kreditrahmen in Anteilen der Jahresausgaben. */
  creditLimitShare: 0.15,
  /** Wochen der Kontoprognose (Manager-Skill Wirtschaft Stufe 4). */
  forecastWeeks: 13,
} as const;
