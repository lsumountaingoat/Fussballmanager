/** BoardConfig, JobConfig und EducationConfig: Vorstand, Entlassung, Stellenmarkt, Weiterbildung. Quelle: Balancing Bible 10 und 19.4, Master 34. */

export const boardConfig = {
  /** Vertrauen des Vorstands (0 bis 100) bewegt sich jede Woche ein Stück auf einen Zielwert zu. */
  weekly: { share: 0.22, maxStep: 3, minMatches: 3, rampMatches: 10 },
  /** Zielwert des Vertrauens: Grundwert plus Abstand zum Saisonziel, Form, Fans und Finanzen. */
  target: {
    base: 55,
    /** Punkte je Tabellenplatz besser oder schlechter als das Ziel. */
    perPlaceAhead: 2.2, perPlaceBehind: 2.8, placeLimit: [-34, 24] as readonly [number, number],
    /** Punkte je Punkt Differenz im Schnitt der letzten fünf Spiele zum erwarteten Schnitt. */
    perPointOfForm: 11, formMatches: 5, formLimit: 18,
    /** Anteil des Fanvertrauens, das auf den Vorstand durchschlägt (Abweichung von 50). */
    fanShare: 0.25,
    finance: { veryStable: 3, stable: 0, strained: -7, critical: -16, insolvent: -26 } as Record<string, number>,
    /** Erwarteter Punkteschnitt je Spiel: Meisterschaftsanwärter 2.2, Abstiegskandidat 0.9. */
    expectedPoints: { best: 2.2, worst: 0.9 },
  },
  fan: {
    share: 0.3, maxStep: 4, perPlaceAhead: 1.6, perPlaceBehind: 1.8, perPointOfForm: 14, base: 55,
    /** Treue: je volles Jahr im Amt ein Bonus auf das Fanvertrauen, bis zu dieser Grenze (Bible 19.3). */
    loyaltyPerYear: 1.5, loyaltyMax: 7,
  },
  warnBelow: 36,
  /** Unterhalb entlassen Vereine, sofern die Schutzzeit vorbei ist. Der Skill «Geduld des Vorstands» senkt die Schwelle. */
  sackBelow: 20,
  /** Schutz nach Amtsantritt: so viele Pflichtspiele lang gibt es keine Entlassung. */
  protectedMatches: 8,
  /** Nach der Entlassung startet der Nachfolger mit diesem Vertrauen. */
  newManagerConfidence: 55,
  /** Zu Saisonbeginn kehrt das Vertrauen zur Mitte zurück: neu = 50 + (alt - 50) * dieser Anteil. */
  seasonCarry: 0.6,
  /** Saisonziele am Saisonende: Wirkung auf das Vertrauen je nach Wichtigkeit (1 bis 5). */
  objective: { reachedPerImportance: 1.6, missedPerImportance: 2.6 },
  /** Wie viel Punkte der Skill «Vertrauen des Vorstands» (Hebel 0.1 = 10 %) auf den Zielwert gibt. */
  trustSkillPoints: 40,
  /** Abstieg aus der Liga drückt das Vertrauen zusätzlich. */
  relegationPenalty: 14,
} as const;

export const jobConfig = {
  /** Stellen bleiben mindestens so viele Tage offen, bevor die KI besetzt (dazwischen entscheidet der Zufall bis `hireWindow`). */
  hireDelay: 10, hireWindow: 20,
  offer: { validDays: 14, perWeekBase: 0.25, perVacancyLimit: 3, maxOpen: 4 },
  /** Anforderung eines Vereins an die Reputation des Managers: Vereinsruf mal Faktor. */
  requirement: { factor: 0.62, minimum: 8 },
  /** Wer deutlich über der Anforderung liegt, wird von kleinen Vereinen (Ruf unter `smallClubRep`) oft abgelehnt. */
  overqualified: { margin: 22, smallClubRep: 45, rejectChance: 0.6 },
  /** Chance auf ein Angebot je Stelle und Woche, nach Passung (Reputation des Managers minus Anforderung). */
  fit: { tooLow: -8, good: 6 },
  /** Saisonphase: Faktor auf die Wahrscheinlichkeit von Angeboten nach Monat (1 bis 12). */
  phase: { 1: 1.0, 2: 0.8, 3: 0.8, 4: 0.8, 5: 0.9, 6: 1.3, 7: 1.5, 8: 1.3, 9: 0.9, 10: 0.9, 11: 0.9, 12: 1.0 } as Record<number, number>,
  /** Antwort auf eine Bewerbung nach so vielen Tagen. */
  applicationReplyDays: [3, 7] as readonly [number, number],
  maxApplications: 3,
  /** Gehalt: Faktor auf die Formel der Welterzeugung. */
  salary: { base: 600, perRepSquared: 1.6 },
  /** Reputation, die ein neuer Verein dem Manager zutraut: Skills und Erfahrung zählen (Punkte je Level und je Skillstufe). */
  qualification: { perLevel: 1.2, perSkillStage: 0.5 },
  /** Nach der Entlassung ohne Gehalt: tägliche Lebenshaltungskosten sind nicht modelliert. Ersparnisse sinken nur durch Kurse. */
} as const;

export const COURSE_CATEGORIES = ['tactics', 'scouting', 'leadership', 'training', 'economy', 'media'] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export const educationConfig = {
  /** Vier Kursarten (Bible 10.3): Dauer in Tagen, Kosten, XP, Mindestlevel des Managers. */
  kinds: {
    basic: { weeks: 1, cost: 1500, xp: 20, minLevel: 1 },
    seminar: { weeks: 2, cost: 4000, xp: 55, minLevel: 2 },
    intensive: { weeks: 4, cost: 9000, xp: 140, minLevel: 4 },
    expert: { weeks: 8, cost: 20000, xp: 360, minLevel: 7 },
  },
  /** Der gleiche Kurs bringt bei Wiederholung weniger: Faktor je Wiederholung in den letzten 365 Tagen, mindestens so viel. */
  repeat: { factor: 0.5, floor: 0.1, windowDays: 365, minGapDays: 30 },
  /** Höchstens so viel XP aus Kursen pro Saison. */
  seasonXpCap: 600,
  /** Weiterbildung läuft nur ohne Verein (Zeit). Vom Gehalt bleibt dieser Anteil als Ersparnis. */
  savingsShare: 0.5,
} as const;
export type CourseKind = keyof typeof educationConfig.kinds;
