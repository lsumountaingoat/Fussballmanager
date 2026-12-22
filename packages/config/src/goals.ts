/** Karriereziele der Spieler (Master 13): Wie sie Wechsel, Verträge und Zufriedenheit beeinflussen. */
export const goalConfig = {
  /** Gewicht des Ziels nach Priorität (1 = wichtig). */
  priorityWeight: { 1: 1, 2: 0.6, 3: 0.3 } as Record<number, number>,
  /** Punkte auf die Anziehungskraft eines Vertrags, wenn der Verein das Ziel erfüllt oder verfehlt (mal Prioritätsgewicht). */
  appeal: { met: 8, unmet: -10 },
  /** Moral pro Monat im Verein des Spielers: erfüllt, verfehlt (mal Prioritätsgewicht). */
  monthlyMorale: { met: 0.6, unmet: -1.2 },
  /** Einsatzquote, ab der das Ziel «Stammspieler» erfüllt oder verfehlt ist. */
  starter: { metShare: 0.55, unmetShare: 0.25, minMatches: 6 },
  /** Tabellenrang, bis zu dem das Ziel «Titel» als nah gilt, und Anteil der Tabelle, ab dem es als fern gilt. */
  title: { metPlace: 3, farShare: 0.5, minMatches: 8 },
  /** «Mehr Gehalt»: erfüllt, wenn das Gehalt mindestens diesen Anteil seiner Forderung erreicht. */
  salaryShare: 0.95,
  /** Ziele, die nach dem Erreichen als Nächstes passen, wenn die Wahl wieder dasselbe ergäbe. */
  followUp: {
    regular_starter: 'higher_league', higher_league: 'international', international: 'win_title', more_salary: 'win_title', win_title: 'international', home_club: 'retire', retire: 'retire',
  } as Record<string, string>,
} as const;
