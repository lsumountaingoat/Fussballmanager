/** Kaderpflege der KI-Vereine. Vorläufig ohne Ablösen; Etappe 5 ergänzt Budgets und Verhandlungen. */
import type { Position } from './player.ts';

export const SQUAD_GROUPS = {
  goalkeeper: ['TW'],
  centreBack: ['IV'],
  leftBack: ['LV', 'LAV'],
  rightBack: ['RV', 'RAV'],
  centralMidfield: ['ZDM', 'ZM', 'ZOM'],
  leftWing: ['LM', 'LF'],
  rightWing: ['RM', 'RF'],
  striker: ['ST'],
} as const satisfies Record<string, readonly Position[]>;
export type SquadGroup = keyof typeof SQUAD_GROUPS;

export const squadPlanningConfig = {
  /** Wunschkader, Summe 24. */
  targets: { goalkeeper: 3, centreBack: 4, leftBack: 2, rightBack: 2, centralMidfield: 6, leftWing: 2, rightWing: 2, striker: 3 } satisfies Record<SquadGroup, number>,
  /** Stammspieler je Gruppe in einer Mannschaft mit elf Spielern. */
  starters: { goalkeeper: 1, centreBack: 2, leftBack: 1, rightBack: 1, centralMidfield: 3, leftWing: 1, rightWing: 1, striker: 2 } satisfies Record<SquadGroup, number>,
  /** Weniger Spieler als hier darf eine Gruppe nach einem Verkauf nicht haben. */
  minimumAfterSale: { goalkeeper: 2, centreBack: 3, leftBack: 1, rightBack: 1, centralMidfield: 4, leftWing: 1, rightWing: 1, striker: 2 } satisfies Record<SquadGroup, number>,
  /** Nachverpflichtungen während des Sommers, damit neue 18-Jährige am 1. Juli wirklich frei sind (E-18). */
  lateSigningDates: ['07-20', '08-12', '08-30'],
  lateSigningChance: 0.35,
  /** Wunschniveau eines Vereins = Ligastärke + (Reputation - Ligareputation) / reputationPerPoint. */
  reputationPerPoint: 3.2,
  /** Wie weit ein Spieler unter dem Niveau liegen darf: Stammkraft, Ergänzung, Notlage. */
  tolerance: { normal: 5, relaxed: 10 },
  /**
   * Wer deutlich besser ist als der Verein, sagt ab und sucht weiter oder geht ins Ausland. Gilt bis zu diesem Overall,
   * darüber finden selbst die grössten Vereine niemanden Besseren. `noise`: manche Spieler sind anspruchsvoller als andere.
   * Ohne diese Streuung würden die Vereine in feste Schichten zerfallen und immer dieselben Meister werden.
   */
  refusal: { pointsAboveLevel: 2, belowOverall: 70, noise: 1.5 },
  /** Anziehungskraft eines Angebots in Niveaupunkten. */
  attraction: { noise: 2.6, ownClub: 2.5, homeCountry: 1.5, loyaltyPerPoint: 0.03 },
  /** So viel zählt geschätztes Potenzial bei jungen Spielern, je Jahr unter 24. */
  youthValue: { maxAge: 24, perYear: 0.12 },
  /** Fehler der Vereine bei der Einschätzung, sinkt mit dem Scoutingnetzwerk. */
  judgementError: { base: 7, perScoutingLevel: 0.45 },
  /** Chance je Stufe des Scoutingnetzwerks, ein Auslandstalent zu kennen. */
  abroadKnownPerLevel: 0.05,
  contractYears: [
    { maxAge: 21, years: [3, 4] },
    { maxAge: 27, years: [2, 4] },
    { maxAge: 31, years: [2, 3] },
    { maxAge: 99, years: [1, 2] },
  ],
  /** Reputation bewegt sich pro Saison um diesen Anteil zum Wert, den Liga und Tabellenplatz nahelegen. */
  reputationDrift: 0.22,
  reputationSpanInLeague: 11,
  titleReputation: 1,
  /** Zufällige Schwankung des Rufs pro Saison. */
  reputationNoise: 3,
  staffRetirementAge: 66,
} as const;

/** Ruf, den ein Tabellenplatz nahelegt. `share` 0 = Erster, 1 = Letzter. */
export const reputationTarget = (leagueReputation: number, share: number): number => leagueReputation + squadPlanningConfig.reputationSpanInLeague * (1 - 2 * share);
