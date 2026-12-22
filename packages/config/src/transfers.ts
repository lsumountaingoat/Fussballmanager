/** Verhandlungen und KI-Markt. Quelle: Balancing Bible 12 und 18. Begründung: docs/01-entscheidungen.md, Etappe 5. */
import type { ClubStrategy } from './world.ts';

export interface StrategyMarket {
  /** Mehr als dieses Vielfache des Marktwerts zahlt der Verein nicht. */
  readonly maxPremium: number;
  /** Bevorzugtes Alter und wie stark Abweichungen zählen (Punkte pro Jahr). */
  readonly preferredAge: number;
  readonly agePenalty: number;
  /** Gewicht des geschätzten Potenzials bei jungen Spielern. */
  readonly potentialWeight: number;
  /** Wie viele Niveaupunkte über seinem Stamm ein Zugang mindestens sein soll. */
  readonly upgradeMargin: number;
  /** Chance pro Woche im Fenster, dass der Verein am Markt aktiv wird. */
  readonly activity: number;
  /** Wie stark der Preis abschreckt: Anteil des Transferbudgets, den ein Kauf höchstens verbrauchen darf. */
  readonly maxBudgetShare: number;
  /** Bevorzugt Vereinslose. */
  readonly prefersFree: boolean;
}

export const negotiationConfig = {
  /** Tage, die ein Angebot gilt. */
  validityDays: 7,
  maxRounds: 3,
  /** Mindestpreis des Verkäufers als Faktor auf den Marktwert. */
  seller: {
    byRole: { team_leader: 1.4, leader: 1.3, regular: 1.2, rotation: 1.0, backup: 0.85, talent: 1.15 } as Record<string, number>,
    /** Zusätzlich je Rang in der eigenen Positionsgruppe: Der beste seiner Gruppe ist schwerer zu haben. */
    bestOfGroup: 0.1,
    /** Verkäufer in Geldnot geben ihre Spieler günstiger ab. */
    byFinance: { veryStable: 1, stable: 1, strained: 0.92, critical: 0.8, insolvent: 0.7 } as Record<string, number>,
    /** Unzufriedene Spieler gehen leichter. */
    unhappyMorale: 40,
    unhappyFactor: 0.85,
    /** Ausverkauf: Unter dieser Gruppengrösse verkauft kein Verein ohne Ersatz. */
    minGroupAfterSale: 1,
  },
  /** Ab diesem Anteil des Mindestpreises antwortet der Verkäufer mit einem Gegenangebot statt mit Nein. */
  counterThreshold: 0.78,
  /** Das Gegenangebot liegt dieser Anteil des Wegs zwischen Angebot und Mindestpreis. */
  counterShare: 0.85,
  /** Gehaltsvorstellung: Streuung der Persönlichkeit um das übliche Gehalt. */
  wageDemandSpread: [0.92, 1.18] as const,
  player: {
    /** Ab diesem Wert nimmt der Spieler an, darunter fordert er nach, unter `rejectBelow` lehnt er ab. */
    acceptAt: 100,
    rejectBelow: 82,
    /** Punkte je Niveaupunkt, den der Verein über dem Spieler liegt (Gewinn) beziehungsweise darunter (Verlust). */
    levelGain: 1.2,
    levelLoss: 3.2,
    /** Wer nicht zur Stammelf gehören würde, verlangt mehr. */
    benchPenalty: 12,
    /** Punkte je Prozent Handgeld im Verhältnis zum Jahresgehalt, begrenzt. */
    signingBonusWeight: 0.35,
    signingBonusCap: 8,
    /** Loyale Spieler lassen ihren Verein ungern. */
    loyaltyPenalty: 0.12,
    /** Abzug, wenn er ein Angebot als Mitglied eines Konkurrenten bekommt, nie. Reserviert. */
    longContractYouth: 3,
  },
  /** Vertragslaufzeit in Jahren: erlaubt. */
  years: { min: 1, max: 5 },
  /** Prämien und Handgeld als Anteil des Wochenlohns, höchstens. */
  maxAppearanceBonusShare: 0.5,
  maxSigningBonusWeeks: 26,
  /** Ablösefreie Vorverträge sind in den letzten Monaten vor Vertragsende möglich. */
  preContractMonths: 6,
  /** Moral der Mitspieler sinkt, wenn ein deutlich schwächerer Neuzugang mehr verdient. */
  wageStructure: { overallGap: 3, salaryRatio: 1.25, moralePenalty: 4 },
  /** Anteil der Ablöse, der ins Transferbudget des Verkäufers zurückfliesst. */
  sellerReinvest: 0.5,
  /** Ein Spieler mit Ausstiegsklausel kann zu diesem Preis ohne Zustimmung des Vereins kaufen. */
  releaseClauseOverridesClub: true,
} as const;

export const aiMarketConfig = {
  /** Wochentag der Marktaktivität der KI (0 = Sonntag). */
  weekday: 3,
  /** Pro Verein höchstens so viele Zugänge pro Fenster. */
  maxIncomingPerWindow: 3,
  /** Pro Woche kommen höchstens so viele Vereine zum Zug. Begrenzt das Marktvolumen. */
  maxDealsPerWeek: 18,
  /** Anteil des freien Lohnbudgets, den ein KI-Verein am Markt ausschöpft (Rest bleibt für Bonus, Personal, Unterhalt). */
  wageRoomUse: 0.6,
  /** Kandidaten, die ein Verein näher prüft. */
  candidatesPerSearch: 12,
  /** Gesuchter Overall relativ zum Niveau des Vereins. */
  levelWindow: [-3, 4] as const,
  /** Ausserhalb der Fenster verpflichten Vereine nur noch Vereinslose, mit dieser Chance pro Woche. */
  freeAgentChance: 0.2,
  /** Gegenangebote des Menschen nimmt ein KI-Verein bis zu diesem Vielfachen des Marktwerts an. */
  counterPremium: 1.3,
  /** Wie viele der Spieler im Wunschkader der KI zu einer Position fehlen dürfen, bevor sie handelt. */
  strategies: {
    trainingClub: { maxPremium: 1.3, preferredAge: 21, agePenalty: 1.1, potentialWeight: 0.9, upgradeMargin: 0, activity: 0.5, maxBudgetShare: 0.5, prefersFree: false },
    thrifty: { maxPremium: 1.15, preferredAge: 27, agePenalty: 0.5, potentialWeight: 0.2, upgradeMargin: 1, activity: 0.35, maxBudgetShare: 0.35, prefersFree: true },
    ambitious: { maxPremium: 1.5, preferredAge: 25, agePenalty: 0.6, potentialWeight: 0.4, upgradeMargin: 1, activity: 0.7, maxBudgetShare: 0.8, prefersFree: false },
    traditional: { maxPremium: 1.35, preferredAge: 28, agePenalty: 0.4, potentialWeight: 0.25, upgradeMargin: 1, activity: 0.5, maxBudgetShare: 0.6, prefersFree: false },
    wealthy: { maxPremium: 1.6, preferredAge: 26, agePenalty: 0.5, potentialWeight: 0.35, upgradeMargin: 2, activity: 0.65, maxBudgetShare: 0.7, prefersFree: false },
    international: { maxPremium: 1.55, preferredAge: 25, agePenalty: 0.5, potentialWeight: 0.5, upgradeMargin: 2, activity: 0.6, maxBudgetShare: 0.7, prefersFree: false },
  } satisfies Record<ClubStrategy, StrategyMarket>,
} as const;

/** Leihe und Vertragsverlängerung. Begründung: docs/01-entscheidungen.md, Etappe 5b. */
export const loanConfig = {
  /** Rollen, die der Stammverein verleiht. Wichtige Spieler bleiben. */
  lendableRoles: ['backup', 'rotation', 'talent'] as readonly string[],
  /** Anteil des Lohns, den der Leihverein zahlt, zur Auswahl. */
  wageShares: [50, 75, 100] as readonly number[],
  /** Höchstens so viele Leihspieler pro Verein gleichzeitig, rein und raus. */
  maxIn: 3,
  maxOut: 3,
  /** Der Spieler sagt zur Leihe zu ab diesem Wert (bei Wechseln 100): Er bleibt ja gebunden. */
  playerAcceptAt: 70,
  /** KI: Pro Woche im Fenster höchstens so viele Leihen, und nur Vereine, die suchen. */
  ai: { maxPerWeek: 6, maxPerWindowAndClub: 2, youngMaxAge: 23 },
  /** Leihe läuft immer bis zum 30. Juni der Saison. */
  endsOn: '06-30',
  /** Vertragsverlängerung: Wer noch mehr als `earlyMonths` Vertrag hat, will einen Aufschlag (Punkte Attraktivität). */
  renewal: { earlyMonths: 24, earlyPenalty: 8 },
} as const;
