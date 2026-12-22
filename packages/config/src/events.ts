/**
 * Event Engine, Interviews und Rivalitäten. Quelle: Balancing Bible 16, Master 23 bis 26.
 * Jedes Ereignis hat Bedingungen und Gewichte aus der Lage (Merkmale), Antworten mit Konsequenzen und eine Standardantwort,
 * die gilt, wenn man nicht antwortet. Werte begründet in docs/01-entscheidungen.md, Etappe 7B.
 */

export type EventType = 'player' | 'media' | 'club' | 'transfer' | 'finance' | 'injury' | 'rivalry' | 'rare';
/** Auf wen sich ein Ereignis bezieht: einen Spieler, zwei Spieler, den Verein, einen Rivalen. */
export type EventScope = 'player' | 'pair' | 'club' | 'rival';

/** Folgen. Alle Werte wirken auf echte Spielwerte. `cash` und `transferBudget` sind Anteile am Jahresumsatz der Liga des Vereins. */
export interface EventEffects {
  readonly playerMorale?: number; readonly playerForm?: number; readonly playerFitness?: number; readonly playerValuePct?: number; readonly playerWagePct?: number; readonly playerIntegration?: number;
  readonly squadMorale?: number; readonly squadFitness?: number; readonly fans?: number; readonly board?: number; readonly cash?: number; readonly transferBudget?: number;
  readonly mediaRep?: number; readonly managerRep?: number; readonly xp?: number; readonly relationship?: number; readonly injuryDays?: number; readonly rivalry?: number;
}

export interface EventOption {
  readonly key: string;
  readonly label: string;
  readonly effects: EventEffects;
  /** Mit dieser Wahrscheinlichkeit misslingt die Antwort und `fail` gilt zusätzlich. */
  readonly risk?: { readonly chance: number; readonly fail: EventEffects; readonly text: string };
}

export type Condition = readonly [feature: string, op: '<' | '<=' | '>' | '>=' | '==', value: number];

export interface EventDef {
  readonly key: string;
  readonly type: EventType;
  readonly scope: EventScope;
  /** 1 bis 5. Ab `eventRules.stopFromSeverity` hält die Zeit an. */
  readonly severity: number;
  /** Relative Grundhäufigkeit unter den passenden Ereignissen der Woche. */
  readonly base: number;
  readonly when: readonly Condition[];
  /** Zusatzgewicht: min(Grenze, Merkmal * Faktor) wird zu 1 addiert. */
  readonly boost: readonly (readonly [feature: string, per: number, cap: number])[];
  readonly cooldownDays: number;
  readonly title: string;
  readonly text: string;
  readonly options: readonly EventOption[];
  /** Antwort, die gilt, wenn das Ereignis unbeantwortet verfällt. */
  readonly fallback: string;
  /** Nur zur Kenntnis: Folgen gelten sofort, es gibt nichts zu entscheiden. */
  readonly info?: boolean;
}

const o = (key: string, label: string, effects: EventEffects, risk?: EventOption['risk']): EventOption => (risk ? { key, label, effects, risk } : { key, label, effects });
const fail = (chance: number, text: string, effects: EventEffects): EventOption['risk'] => ({ chance, fail: effects, text });
const ev = (
  key: string, type: EventType, scope: EventScope, severity: number, base: number, when: readonly Condition[], boost: EventDef['boost'], title: string, text: string,
  options: readonly EventOption[], fallback: string, extra: { cooldownDays?: number; info?: boolean } = {},
): EventDef => ({ key, type, scope, severity, base, when, boost, cooldownDays: extra.cooldownDays ?? 60, title, text, options, fallback, ...(extra.info ? { info: true } : {}) });

export const eventRules = {
  /** 1 bis 3 Ereignisse pro Woche, im Mittel 2 (Bible 16.5), mal der Faktor der Saisonphase. */
  perWeek: { min: 1, max: 3 },
  /** Monat (1 bis 12) auf Faktor für die Zahl der Ereignisse. Sommerpause ruhiger. */
  phase: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 0.9, 6: 0.5, 7: 0.7, 8: 1.1, 9: 1, 10: 1, 11: 1, 12: 1 } as Record<number, number>,
  /** Mehr Transferereignisse während der Wechselfenster. */
  transferWindowFactor: 2,
  /** Interviewanfragen: Chance pro Woche (im Mittel 1 bis 2 im Monat). Seltene Ereignisse: Chance pro Woche (im Mittel 2 bis 4 je Saison). */
  mediaPerWeek: 0.35,
  rarePerWeek: 0.07,
  maxOpen: 8,
  expireDays: 7,
  /** Tage, in denen derselbe Spieler kein zweites Ereignis bekommt. */
  playerCooldownDays: 10,
  stopFromSeverity: 4,
  /** Wie stark Fähigkeiten des Managers die Folgen verstärken. */
  skill: { moraleGain: 1, reputationGain: 1, fanBoost: 10, conflictRelief: 1, pressureRelief: 1 },
  /** Einfluss auf Spielwerte: 1 Punkt Moral, Form usw. Grenzen der Werte gelten wie sonst. */
  /** Erst ab so vielen Spielen des Vereins zählt die Einsatzquote. */
  minMatchesForShare: 4,
  /** Gelten als Schlüsselspieler: die besten so vielen nach Stärke. */
  keyPlayers: 14,
  /** Spielerkürzel: Moral, Form und Fitness bleiben zwischen 0 und 100. */
  maxValue: 100,
} as const;

/** Interviews (Master 24): Tonlagen, Anlässe und ihre Folgen als [Medienruf, Fans, Moral, Vorstand]. */
export const interviewConfig = {
  tones: [
    { key: 'humble', label: 'Bescheiden und sachlich' },
    { key: 'confident', label: 'Selbstbewusst auftreten' },
    { key: 'provocative', label: 'Provozieren' },
    { key: 'evasive', label: 'Ausweichen' },
  ],
  /** Provokation geht mit dieser Wahrscheinlichkeit schief: Folgen werden verdoppelt und umgekehrt. */
  provocativeBackfire: 0.35,
  contexts: {
    seasonStart: { humble: [1, 1, 1, 1], confident: [2, 3, 2, 0], provocative: [3, 1, 0, -2], evasive: [-1, 0, 0, 0] },
    winStreak: { humble: [2, 2, 2, 1], confident: [2, 3, 3, 1], provocative: [3, 2, 1, -1], evasive: [-1, 0, 0, 0] },
    lossStreak: { humble: [1, 2, 0, 2], confident: [-2, -3, -2, -2], provocative: [1, -3, -3, -3], evasive: [-1, -1, 0, 0] },
    derby: { humble: [1, 0, 1, 1], confident: [1, 3, 3, 0], provocative: [3, 4, 4, -1], evasive: [-1, -1, 0, 0] },
    rumours: { humble: [1, 1, 0, 1], confident: [0, 1, 1, 0], provocative: [2, -1, -2, -2], evasive: [-2, 0, -1, 0] },
    conflict: { humble: [1, 0, 3, 2], confident: [0, 0, 0, 0], provocative: [1, -2, -4, -3], evasive: [-2, -1, -2, -1] },
    title: { humble: [2, 4, 3, 3], confident: [2, 5, 4, 2], provocative: [3, 3, 1, 0], evasive: [-1, 0, 0, 0] },
    dismissal: { humble: [1, 0, 0, 3], confident: [-1, 1, 1, -3], provocative: [2, 1, 1, -5], evasive: [-2, -2, -1, -2] },
    cupRun: { humble: [1, 2, 2, 1], confident: [2, 3, 3, 1], provocative: [3, 2, 1, -1], evasive: [-1, 0, 0, 0] },
    routine: { humble: [1, 1, 0, 1], confident: [1, 1, 1, 0], provocative: [2, 0, -1, -1], evasive: [0, 0, 0, 0] },
  },
} as const;
export type InterviewContext = keyof typeof interviewConfig.contexts;

/** Rivalitäten und Derbys (Master 25). */
export const rivalryConfig = {
  /** Ab dieser Stärke ist ein Spiel ein Derby. */
  derbyFrom: 40,
  /** Zuschlag auf die Moral beider Kader am Spieltag, mal Stärke/100. */
  moraleBonus: 4,
  /** Zusatz auf die Auslastung des Stadions, mal Stärke/100. */
  attendanceBonus: 0.12,
  /** Nach dem Derby: Fans des Siegers rauf, des Verlierers runter, mal Stärke/100. */
  fansWin: 4, fansLoss: -4,
  /** Jedes Derby macht die Rivalität stärker, ein Sieg des Aussenseiters noch mehr. */
  perDerby: 2, upsetBonus: 2,
  /** Jahresende: Stärke gleitet auf den Sockel der Herkunft zu, Rivalen in verschiedenen Ligen verlieren mehr. Regionale und historische Sockel liegen bei oder über der Derbygrenze, sonst starben alle Derbys nach rund 70 Saisons aus. */
  floor: { regional: 45, historical: 40, sporting: 8, event: 5 },
  yearlyDecay: 0.1, differentLeaguePenalty: 6,
  /** Entsteht neu, wenn zwei Vereine in zwei Saisons nacheinander in der gleichen Liga Nachbarn in der Spitze waren oder im Final standen. */
  newSporting: { startStrength: 30, maxPerClub: 3, titleRaceGap: 3, raise: 6 },
  removeBelow: 10,
} as const;

const P = 'player', Q = 'pair', C = 'club', R = 'rival';

/** Der Katalog: mindestens 60 Ereignisse, davon 8 seltene (Master 23 und 26). */
export const EVENT_DEFS: readonly EventDef[] = [
  // ───────── Spielerereignisse ─────────
  ev('playtimeComplaint', 'player', P, 2, 8, [['startShare', '<', 0.35], ['squadRank', '<=', 16], ['morale', '<', 66]], [['unhappy', 0.03, 2]], '{p} beklagt sich über die Spielzeit', '{p} spielt nur selten von Beginn an und möchte mehr Einsätze. Er wartet auf deine Antwort.',
    [o('promise', 'Mehr Spielzeit versprechen', { playerMorale: 7 }, fail(0.25, 'Das Versprechen blieb ohne Folgen und er ist enttäuscht.', { playerMorale: -9 })), o('explain', 'Die Rolle erklären', { playerMorale: 2 }), o('dismiss', 'Abweisen', { playerMorale: -6, squadMorale: -1 })], 'dismiss'),
  ev('contractTalks', 'player', P, 2, 5, [['contractMonths', '<=', 12], ['squadRank', '<=', 14]], [['trustContract', 0.02, 1]], '{p} möchte über den Vertrag reden', 'Der Vertrag von {p} läuft bald aus. Er will wissen, wie es weitergeht.',
    [o('talk', 'Gespräch zusagen', { playerMorale: 5 }), o('later', 'Auf später vertrösten', { playerMorale: -3 }), o('refuse', 'Ablehnen', { playerMorale: -8, squadMorale: -1 })], 'later'),
  ev('wantsMoreMoney', 'player', P, 2, 4, [['traitMoney', '>', 40], ['contractMonths', '>=', 6]], [['traitMoney', 0.01, 1]], '{p} fordert mehr Lohn', 'Der Berater von {p} verlangt eine Lohnerhöhung.',
    [o('raise', 'Lohn um 10 % erhöhen', { playerWagePct: 10, playerMorale: 8 }), o('bonus', 'Einmalige Prämie zahlen', { cash: -0.004, playerMorale: 4 }), o('decline', 'Ablehnen', { playerMorale: -6 })], 'decline'),
  ev('transferRequest', 'player', P, 3, 5, [['unhappy', '>=', 8], ['traitAmbitious', '>', 30]], [['unhappy', 0.03, 2]], '{p} will den Verein verlassen', '{p} ist unzufrieden und hat mit dem Gedanken an einen Wechsel gespielt.',
    [o('talk', 'Das Gespräch suchen', { playerMorale: 10 }, fail(0.35, 'Das Gespräch hat nichts geändert.', { playerMorale: -10 })), o('hold', 'Hart bleiben', { playerMorale: -8, playerForm: -4 }), o('allow', 'Wechsel erlauben', { playerMorale: 10, board: -2, playerValuePct: -5 })], 'hold'),
  ev('lateForTraining', 'player', P, 1, 6, [['traitDiscipline', '<', 45]], [['cold', 0.01, 1]], '{p} kommt zu spät zum Training', '{p} hat das Training verpasst und gibt keinen guten Grund an.',
    [o('fine', 'Busse verhängen', { cash: 0.001, playerMorale: -3, squadMorale: 1 }), o('warn', 'Verwarnen', { playerMorale: -1 }), o('ignore', 'Übergehen', { squadMorale: -2 })], 'ignore', { cooldownDays: 45 }),
  ev('playerOfMonth', 'player', P, 1, 6, [['form', '>', 72], ['morale', '>', 55]], [['hot', 0.04, 2]], '{p} ist Spieler des Monats', 'Die Presse hebt die Leistungen von {p} hervor.',
    [o('celebrate', 'Gross feiern', { playerMorale: 4, fans: 1, playerValuePct: 3 }), o('modest', 'Bescheiden bleiben', { playerMorale: 2, mediaRep: 1 })], 'modest'),
  ev('extraTraining', 'player', P, 1, 5, [['traitProfessional', '>', 50]], [], '{p} bittet um Extraeinheiten', '{p} will zusätzlich trainieren.',
    [o('grant', 'Erlauben', { playerForm: 3, playerFitness: -3 }), o('decline', 'Ablehnen', { playerMorale: -2 })], 'decline'),
  ev('parentNews', 'player', P, 1, 3, [], [], '{p} wird Vater', '{p} und seine Partnerin erwarten ein Kind. Er hat die Geburt in dieser Woche.',
    [o('daysOff', 'Freie Tage geben', { playerMorale: 8, playerFitness: 2 }), o('normal', 'Alles wie gewohnt', { playerMorale: 2 })], 'normal', { cooldownDays: 365 }),
  ev('personalProblem', 'player', P, 2, 5, [['traitSensitive', '>', 40], ['morale', '<', 60]], [['unhappy', 0.02, 1]], '{p} hat private Sorgen', '{p} wirkt abwesend und gedrückt.',
    [o('timeOff', 'Auszeit anbieten', { playerMorale: 6, playerForm: -2 }), o('professional', 'Professionalität verlangen', { playerMorale: -4 })], 'professional'),
  ev('homesick', 'player', P, 1, 6, [['signedDays', '<', 90], ['integration', '<', 70]], [['unintegrated', 0.03, 2]], '{p} hat Heimweh', '{p} hat sich noch nicht eingelebt.',
    [o('support', 'Unterstützen', { playerIntegration: 10, playerMorale: 4 }), o('ignore', 'Selbst klarkommen lassen', { playerIntegration: -4, playerMorale: -3 })], 'ignore', { cooldownDays: 90 }),
  ev('fearAfterInjury', 'player', P, 1, 5, [['returnedDays', '<=', 14]], [], '{p} zögert nach der Verletzung', '{p} ist zurück, hält sich aber in Zweikämpfen zurück.',
    [o('rest', 'Behutsam aufbauen', { playerForm: -1, playerFitness: 4 }), o('push', 'Schnell belasten', { playerForm: 3, playerFitness: -6 })], 'rest'),
  ev('socialMediaPost', 'player', P, 1, 5, [['traitEgo', '>', 35]], [['traitEgo', 0.01, 1]], '{p} sorgt mit einem Beitrag für Wirbel', '{p} hat in den sozialen Medien etwas geschrieben, das Fragen aufwirft.',
    [o('fine', 'Zurechtweisen', { playerMorale: -3, mediaRep: 1, squadMorale: 1 }), o('talk', 'Unter vier Augen klären', {}), o('ignore', 'Ignorieren', { mediaRep: -3, fans: -1 })], 'ignore'),
  ev('captainMeeting', 'player', P, 1, 5, [['isLeader', '>=', 1]], [], '{p} bittet um ein Treffen', 'Der Kapitän {p} spricht für die Mannschaft und hat Anliegen.',
    [o('listen', 'Zuhören', { squadMorale: 3 }), o('brushOff', 'Abwimmeln', { squadMorale: -2 })], 'brushOff'),
  ev('loyalStays', 'player', P, 1, 4, [['traitLoyal', '>', 55], ['contractMonths', '<=', 18], ['age', '>=', 28]], [], '{p} möchte beim Verein bleiben', '{p} hängt am Verein und signalisiert, dass er verlängern würde.',
    [o('talk', 'Gespräch führen', { playerMorale: 6, fans: 1 }), o('ignore', 'Abwarten', { playerMorale: -2 })], 'ignore'),
  ev('youngBreakout', 'player', P, 2, 5, [['age', '<=', 20], ['hot', '>', 0], ['startShare', '<', 0.5]], [['hot', 0.05, 2]], '{p} drängt in die Startelf', 'Der junge {p} überzeugt im Training und verlangt eine Chance.',
    [o('play', 'Minuten geben', { playerMorale: 8, playerForm: 3, playerValuePct: 5 }), o('wait', 'Geduld verlangen', { playerMorale: -2 })], 'wait'),
  ev('veteranMentor', 'player', P, 1, 4, [['age', '>=', 31], ['traitLeader', '>', 40], ['prospects', '>=', 1]], [], '{p} will junge Spieler anleiten', 'Der erfahrene {p} bietet sich als Mentor an.',
    [o('assign', 'Als Mentor einsetzen', { squadMorale: 2, board: 1 }), o('decline', 'Nicht nötig', {})], 'decline'),
  ev('awardNomination', 'player', P, 1, 4, [['squadRank', '<=', 3], ['fans', '>', 50]], [], '{p} ist für eine Auszeichnung nominiert', 'Die Liga nominiert {p} für den Preis des Jahres.',
    [o('attend', 'Zur Gala reisen lassen', { mediaRep: 2, playerMorale: 3, playerFitness: -1 }), o('stay', 'Beim Team lassen', { playerMorale: -1 })], 'stay', { cooldownDays: 200 }),
  ev('goalHunter', 'player', P, 1, 4, [['traitEgo', '>', 45], ['goalsSeason', '>=', 6]], [], '{p} jagt die eigene Torbilanz', '{p} sucht im Strafraum den Abschluss und lässt Mitspieler stehen.',
    [o('praise', 'Loben', { playerMorale: 5, squadMorale: -2 }), o('teamFirst', 'Teamgeist einfordern', { playerMorale: -4, squadMorale: 3 })], 'praise'),
  ev('teammateDispute', 'player', Q, 3, 6, [['relation', '<', -25]], [['hostility', 0.02, 2]], '{p} und {q} streiten sich', 'Zwischen {p} und {q} gab es Streit im Training.',
    [o('mediate', 'Vermitteln', { relationship: 10 }, fail(0.3, 'Der Streit ging weiter.', { relationship: -6, squadMorale: -2 })), o('punish', 'Beide bestrafen', { playerMorale: -5, relationship: 3, squadMorale: 2 }), o('ignore', 'Laufen lassen', { relationship: -6, squadMorale: -2 })], 'ignore', { cooldownDays: 45 }),
  ev('goodBond', 'player', Q, 1, 4, [['relation', '>', 60]], [], '{p} und {q} sind ein Gespann', '{p} und {q} verstehen sich blind und wünschen sich gemeinsame Einheiten.',
    [o('together', 'Gemeinsam trainieren lassen', { playerMorale: 3, squadMorale: 1 }), o('ignore', 'Nicht nötig', {})], 'ignore'),
  ev('trainingFight', 'player', Q, 4, 3, [['relation', '<', -40]], [['hostility', 0.02, 2]], '{p} und {q} gehen aufeinander los', 'Im Training ist es zwischen {p} und {q} handgreiflich geworden.',
    [o('punish', 'Beide bestrafen', { playerMorale: -6, squadMorale: 2, relationship: 4 }), o('peace', 'Friedensgespräch', { relationship: 8 }, fail(0.4, 'Die beiden sind nicht zu versöhnen.', { playerMorale: -8, squadMorale: -3})), o('ignore', 'Weghören', { squadMorale: -4, relationship: -8 })], 'ignore', { cooldownDays: 90 }),
  // Karriereziele (Master 13): Wer sein Ziel im Verein nicht erreicht, spricht es an.
  ev('goalHigherLeague', 'player', P, 2, 4, [['goal_higher_league', '<', 0], ['squadRank', '<=', 14]], [['unhappy', 0.03, 1]], '{p} will in einer höheren Liga spielen', '{p} sieht in diesem Verein keine Zukunft für sein Ziel, in der obersten Liga zu spielen.',
    [o('promise', 'Eine Perspektive aufzeigen', { playerMorale: 6 }, fail(0.3, 'Er glaubt nicht an das Versprechen.', { playerMorale: -7 })), o('explain', 'Geduld verlangen', { playerMorale: 1 }), o('dismiss', 'Abweisen', { playerMorale: -6 })], 'explain', { cooldownDays: 150 }),
  ev('goalTitle', 'player', P, 2, 4, [['goal_win_title', '<', 0], ['age', '>=', 28], ['squadRank', '<=', 14]], [['unhappy', 0.03, 1]], '{p} will Titel gewinnen', '{p} fürchtet, seine Karriere ohne Titel zu beenden, und fragt nach den Zielen des Vereins.',
    [o('promise', 'Grosse Ziele nennen', { playerMorale: 6 }, fail(0.35, 'Die Ziele wirken unglaubwürdig.', { playerMorale: -6 })), o('explain', 'Realistisch bleiben', { playerMorale: 0 })], 'explain', { cooldownDays: 150 }),
  ev('goalInternational', 'player', P, 2, 4, [['goal_international', '<', 0], ['squadRank', '<=', 10]], [['unhappy', 0.03, 1]], '{p} träumt vom internationalen Fussball', '{p} möchte in der Diamond oder Gold League spielen.',
    [o('promise', 'Qualifikation als Ziel setzen', { playerMorale: 5, board: -1 }), o('explain', 'Geduld verlangen', { playerMorale: 0 }), o('allow', 'Wechsel in Aussicht stellen', { playerMorale: 8, playerValuePct: 2 })], 'explain', { cooldownDays: 150 }),
  ev('goalHome', 'player', P, 1, 3, [['goal_home_club', '<', 0], ['age', '>=', 30]], [], '{p} denkt an die Rückkehr in die Heimat', '{p} möchte seine Karriere dort beenden, wo sie angefangen hat.',
    [o('talk', 'Ein Abschiedsgespräch führen', { playerMorale: 4 }), o('ignore', 'Nichts unternehmen', { playerMorale: -3 })], 'ignore', { cooldownDays: 200 }),
  ev('goalSalary', 'player', P, 2, 5, [['goal_more_salary', '<', 0], ['squadRank', '<=', 16]], [['unhappy', 0.02, 1]], '{p} findet sein Gehalt zu niedrig', '{p} vergleicht seinen Lohn mit dem, was er sich vorstellt.',
    [o('raise', 'Lohn um 8 % erhöhen', { playerWagePct: 8, playerMorale: 7 }), o('explain', 'Auf die Vertragslage verweisen', { playerMorale: -2 })], 'explain', { cooldownDays: 150 }),
  // ───────── Vereinsereignisse ─────────
  ev('fanProtest', 'club', C, 3, 6, [['fans', '<', 48]], [['fanLow', 0.04, 3], ['lossStreak', 0.3, 1]], 'Fans protestieren', 'Ein Teil der Anhänger demonstriert vor dem Stadion gegen die Lage im Verein.',
    [o('meet', 'Mit den Fans reden', { fans: 6, cash: -0.002, mediaRep: 1 }), o('statement', 'Stellungnahme abgeben', { fans: 2, mediaRep: -1 }), o('ignore', 'Ignorieren', { fans: -5, board: -2 })], 'ignore'),
  ev('boardMeeting', 'club', C, 3, 5, [['boardLow', '>', 0]], [['boardLow', 0.04, 3], ['finStrain', 0.5, 1]], 'Der Vorstand lädt zur Aussprache', 'Der Vorstand will über Geld und Ziele sprechen.',
    [o('cutCosts', 'Kosten senken', { cash: 0.006, squadMorale: -3, board: 4 }), o('patience', 'Um Geduld bitten', { board: 2 }, fail(0.4, 'Der Vorstand glaubt dir nicht.', { board: -4 })), o('pushBack', 'Widersprechen', { board: -4, mediaRep: 1 })], 'patience'),
  ev('sponsorOffer', 'club', C, 2, 5, [['reputation', '>', 25]], [['reputation', 0.01, 1]], 'Ein Sponsor meldet sich', 'Ein Unternehmen bietet einen neuen Vertrag an.',
    [o('accept', 'Annehmen', { cash: 0.02, fans: -1 }), o('negotiate', 'Nachverhandeln', { cash: 0.03 }, fail(0.4, 'Der Sponsor zieht sich zurück.', { cash: -0.02 })), o('decline', 'Ablehnen', { fans: 1, board: -1 })], 'decline'),
  ev('localMedia', 'club', C, 1, 5, [['ppg', '<', 1.2]], [['coldClub', 0.5, 1]], 'Die Lokalpresse kritisiert dich', 'Die Zeitung der Stadt fragt, ob du der Richtige bist.',
    [o('respond', 'Öffentlich antworten', { mediaRep: 1, fans: 1 }, fail(0.4, 'Die Antwort wird dir als Arroganz ausgelegt.', { mediaRep: -3 })), o('ignore', 'Schweigen', { mediaRep: -1 })], 'ignore'),
  ev('anniversary', 'club', C, 1, 3, [['month', '>=', 8]], [], 'Vereinsjubiläum', 'Der Verein feiert ein rundes Jubiläum.',
    [o('celebrate', 'Gross feiern', { cash: -0.003, fans: 5, squadMorale: 2 }), o('lowKey', 'Im Kleinen feiern', { fans: 1 })], 'lowKey', { cooldownDays: 300 }),
  ev('stadiumDamage', 'club', C, 2, 3, [], [], 'Sturmschaden am Stadion', 'Ein Sturm hat Teile der Tribüne beschädigt.',
    [o('repair', 'Sofort reparieren', { cash: -0.012, fans: 1 }), o('patch', 'Notdürftig flicken', { cash: -0.004, fans: -2 })], 'patch', { cooldownDays: 200 }),
  ev('merchBoom', 'club', C, 1, 5, [['winStreak', '>=', 3]], [['winStreak', 0.2, 1]], 'Fanartikel sind gefragt', 'Nach der Serie reissen die Fans dem Shop die Trikots aus den Händen.',
    [o('push', 'Nachbestellen und werben', { cash: 0.01, mediaRep: 1 }), o('keep', 'Bei der Menge bleiben', { fans: 2 })], 'keep', { cooldownDays: 90 }),
  ev('youthSuccess', 'club', C, 1, 3, [['youth', '>=', 1]], [], 'Ein Jugendspieler macht von sich reden', 'Die Presse lobt die Nachwuchsarbeit des Vereins.',
    [o('feature', 'Die Jugend in den Vordergrund stellen', { fans: 3, board: 2 }), o('quiet', 'Zurückhaltend bleiben', {})], 'quiet', { cooldownDays: 150 }),
  ev('ticketPrices', 'club', C, 2, 4, [['finStrain', '>=', 1]], [['finStrain', 0.4, 1]], 'Streit um die Eintrittspreise', 'Der Vorstand überlegt, die Preise zu erhöhen.',
    [o('raise', 'Preise erhöhen', { cash: 0.01, fans: -4 }), o('freeze', 'Preise halten', { fans: 3, board: -1 })], 'freeze', { cooldownDays: 120 }),
  ev('charityMatch', 'club', C, 1, 3, [], [], 'Wohltätigkeitsspiel', 'Eine Stiftung bittet um ein Freundschaftsspiel.',
    [o('host', 'Zusagen', { cash: -0.002, fans: 4, mediaRep: 2, squadMorale: 2, squadFitness: -2 }), o('decline', 'Absagen', { mediaRep: -1 })], 'decline', { cooldownDays: 200 }),
  ev('staffConflict', 'club', C, 2, 4, [], [], 'Unruhe im Trainerstab', 'Zwei Mitglieder des Stabs sind sich uneins.',
    [o('mediate', 'Vermitteln', { squadMorale: 2 }), o('backCoach', 'Den Cheftrainer stützen', { squadMorale: -1, board: 1 })], 'backCoach'),
  ev('kitDeal', 'club', C, 1, 3, [['reputation', '>', 20]], [], 'Ausrüster bietet neuen Vertrag', 'Der Ausrüster will die Zusammenarbeit neu regeln.',
    [o('accept', 'Annehmen', { cash: 0.008, fans: -1 }), o('decline', 'Ablehnen', {})], 'decline', { cooldownDays: 250 }),
  // ───────── Finanzen ─────────
  ev('cashCrunch', 'finance', C, 3, 6, [['finStrain', '>=', 2]], [['finStrain', 0.5, 2]], 'Die Kasse ist knapp', 'Die Rechnungen häufen sich und das Konto schrumpft.',
    [o('sellAsset', 'Vermögen verkaufen', { cash: 0.02, board: -3 }), o('askOwner', 'Die Eigentümer um Hilfe bitten', { cash: 0.012, board: -2 }), o('cutWages', 'Prämien streichen', { cash: 0.01, squadMorale: -4 })], 'askOwner'),
  ev('investorInterest', 'finance', C, 3, 2, [['finStrain', '>=', 2]], [], 'Ein Investor zeigt Interesse', 'Ein Geldgeber würde Geld einschiessen, will aber mitreden.',
    [o('accept', 'Annehmen', { cash: 0.04, board: 3, fans: -3 }), o('decline', 'Ablehnen', { board: -1 })], 'decline', { cooldownDays: 200 }),
  ev('bonusDemand', 'finance', C, 2, 4, [['winStreak', '>=', 3]], [], 'Die Mannschaft verlangt Prämien', 'Nach der Siegesserie fordert das Team eine Extraprämie.',
    [o('pay', 'Zahlen', { cash: -0.004, squadMorale: 5 }), o('refuse', 'Ablehnen', { squadMorale: -4 })], 'refuse', { cooldownDays: 120 }),
  ev('taxRefund', 'finance', C, 1, 2, [], [], 'Steuerrückerstattung', 'Der Verein erhält eine unerwartete Rückerstattung.',
    [o('ok', 'Zur Kenntnis nehmen', { cash: 0.004 })], 'ok', { info: true, cooldownDays: 300 }),
  ev('wageOverrun', 'finance', C, 2, 4, [['finStrain', '>=', 1]], [['finStrain', 0.3, 1]], 'Die Lohnsumme läuft aus dem Ruder', 'Der Finanzchef warnt vor der Lohnsumme.',
    [o('cap', 'Lohnstopp verhängen', { board: 3, squadMorale: -2 }), o('ignore', 'Weitermachen', { board: -3 })], 'ignore'),
  ev('budgetBoost', 'finance', C, 2, 3, [['board', '>', 65]], [], 'Der Vorstand gibt Spielraum', 'Der Vorstand ist zufrieden und gibt einen Teil des Gewinns frei.',
    [o('use', 'Ins Transferbudget stecken', { transferBudget: 0.02 }), o('save', 'Auf die Seite legen', { cash: 0.01 })], 'save', { cooldownDays: 150 }),
  // ───────── Transfers ─────────
  ev('rivalInterest', 'transfer', P, 2, 6, [['windowOpen', '>=', 1], ['squadRank', '<=', 5], ['contractMonths', '<=', 30]], [], 'Ein Konkurrent will {p}', 'Ein anderer Verein hat sich nach {p} erkundigt.',
    [o('reject', 'Klar abblocken', { playerMorale: 2 }), o('listen', 'Zuhören', { playerValuePct: 4, playerMorale: -1 }), o('tease', 'Preis hochtreiben', { playerValuePct: 6, mediaRep: 1, playerMorale: -3 })], 'reject', { cooldownDays: 90 }),
  ev('agentLeak', 'transfer', C, 1, 5, [['windowOpen', '>=', 1]], [], 'Berater streuen Gerüchte', 'Mehrere Berater stellen Spieler in der Presse an.',
    [o('deny', 'Dementieren', { mediaRep: 1 }), o('confirm', 'Bestätigen', { mediaRep: -1, squadMorale: -3 })], 'deny'),
  ev('scoutTip', 'transfer', C, 1, 5, [['windowOpen', '>=', 1]], [], 'Ein Scout meldet einen Tipp', 'Ein Scout hat einen Spieler gesehen, den man im Auge behalten sollte.',
    [o('follow', 'Dem Tipp nachgehen', { cash: -0.001, xp: 5 }), o('ignore', 'Weiterziehen', {})], 'ignore'),
  ev('freeAgentPitch', 'transfer', C, 1, 4, [['windowOpen', '>=', 1]], [], 'Ein Spieler ohne Verein bietet sich an', 'Ein erfahrener Spieler ohne Vertrag stellt sich vor.',
    [o('meet', 'Treffen', { xp: 4, mediaRep: 1 }), o('decline', 'Absagen', {})], 'decline'),
  ev('loanWish', 'transfer', P, 1, 5, [['startShare', '<', 0.2], ['age', '<=', 23], ['squadRank', '>=', 15]], [], '{p} möchte Spielpraxis', '{p} sieht kaum Einsätze und bittet um eine Leihe.',
    [o('allow', 'Verständnis zeigen', { playerMorale: 6, playerForm: 2 }), o('refuse', 'Ablehnen', { playerMorale: -4 })], 'refuse', { cooldownDays: 120 }),
  ev('releaseWorry', 'transfer', P, 2, 3, [['hasClause', '>=', 1], ['squadRank', '<=', 8]], [], 'Ausstiegsklausel von {p} wird Thema', 'Die Presse spekuliert über die Ausstiegsklausel von {p}.',
    [o('calm', 'Beruhigen', { mediaRep: 1 }), o('ignore', 'Schweigen', { playerMorale: -3, squadMorale: -1 })], 'ignore', { cooldownDays: 150 }),
  // ───────── Verletzungen ─────────
  ev('specialist', 'injury', P, 2, 8, [['injuryDays', '>=', 8]], [['injuryDays', 0.01, 1]], 'Spezialbehandlung für {p}', 'Ein Spezialist bietet eine Behandlung für {p} an.',
    [o('pay', 'Bezahlen', { cash: -0.003, injuryDays: -5 }), o('normal', 'Normale Behandlung', {})], 'normal', { cooldownDays: 30 }),
  ev('rushBack', 'injury', P, 3, 5, [['injuryDays', '>=', 7], ['squadRank', '<=', 12]], [], '{p} drängt auf eine frühe Rückkehr', '{p} will schneller zurück, als die Ärzte raten.',
    [o('rush', 'Früher einsetzen', { injuryDays: -4 }, fail(0.4, 'Ein Rückschlag verlängert die Pause.', { injuryDays: 10, playerMorale: -4 })), o('wait', 'Abwarten', { playerMorale: -1 })], 'wait', { cooldownDays: 30 }),
  ev('longRehab', 'injury', P, 2, 6, [['injuryDays', '>=', 40]], [], '{p} leidet unter der langen Pause', 'Die Reha zieht sich und {p} verliert den Mut.',
    [o('visit', 'Besuchen und aufbauen', { playerMorale: 8 }), o('leave', 'Den Ärzten überlassen', { playerMorale: -5 })], 'leave', { cooldownDays: 45 }),
  ev('medicalWarning', 'injury', C, 3, 4, [['injuredKey', '>=', 3]], [['injuredKey', 0.2, 1]], 'Die Ärzte warnen vor Überlastung', 'Zu viele Spieler fallen aus. Die Medizin fordert Ruhe.',
    [o('rest', 'Ruhe verordnen', { squadFitness: 4, squadMorale: -1 }), o('ignore', 'Weitermachen', { squadFitness: -3 })], 'ignore', { cooldownDays: 60 }),
  // ───────── Rivalität ─────────
  ev('derbyBuildUp', 'rivalry', R, 3, 8, [['derbyDays', '>=', 1], ['derbyDays', '<=', 7]], [['derbyIntensity', 0.01, 1]], 'Vor dem Derby gegen {rival}', 'Die Stadt spricht nur noch über das Derby gegen {rival}.',
    [o('motivate', 'Das Team heiss machen', { squadMorale: 5 }, fail(0.3, 'Der Druck war zu gross.', { squadMorale: -4 })), o('calm', 'Ruhe bewahren', { squadMorale: 1 }), o('fuel', 'Die Rivalität anheizen', { fans: 3, rivalry: 2, mediaRep: 1 })], 'calm', { cooldownDays: 14 }),
  ev('derbyTickets', 'rivalry', R, 1, 5, [['derbyDays', '>=', 1], ['derbyDays', '<=', 10]], [], 'Fanmarsch zum Derby gegen {rival}', 'Die Anhänger planen einen Marsch zum Stadion.',
    [o('support', 'Unterstützen', { fans: 3, cash: 0.002 }), o('stay', 'Raushalten', {})], 'stay', { cooldownDays: 30 }),
  ev('derbyWon', 'rivalry', R, 2, 9, [['derbyResult', '>', 0], ['derbyAgo', '<=', 3]], [], 'Derbysieg gegen {rival}', 'Die Stadt feiert den Sieg gegen {rival}.',
    [o('celebrate', 'Mit den Fans feiern', { fans: 3, squadMorale: 3, mediaRep: 1 }), o('humble', 'Bescheiden bleiben', { mediaRep: 2, squadMorale: 1 })], 'humble', { cooldownDays: 5 }),
  ev('derbyLost', 'rivalry', R, 2, 9, [['derbyResult', '<', 0], ['derbyAgo', '<=', 3]], [], 'Derbyniederlage gegen {rival}', 'Die Niederlage gegen {rival} schmerzt die Fans.',
    [o('console', 'Fans und Team aufbauen', { fans: 2, squadMorale: 2 }), o('anger', 'Wut zeigen', { squadMorale: -3, fans: 1, mediaRep: -1 })], 'console', { cooldownDays: 5 }),
  ev('rivalTaunt', 'rivalry', R, 1, 3, [['derbyIntensity', '>=', 40]], [['derbyIntensity', 0.01, 1]], '{rival} stichelt', 'Der Nachbar macht sich in der Presse über deinen Verein lustig.',
    [o('respond', 'Kontern', { fans: 2, rivalry: 3, mediaRep: 1 }), o('ignore', 'Ignorieren', {})], 'ignore', { cooldownDays: 120 }),
  // ───────── Interviews (Medien) ─────────
  ...([
    ['seasonStart', 'seasonStart', 'Interview zum Saisonstart', 'Die Zeitung will wissen, was du dir von der Saison versprichst.', [['month', '<=', 8], ['matchesPlayed', '<=', 3]], 9],
    ['winStreak', 'winStreak', 'Interview nach der Siegesserie', 'Nach den Siegen will die Presse dich sprechen.', [['winStreak', '>=', 3]], 7],
    ['lossStreak', 'lossStreak', 'Interview nach der Niederlagenserie', 'Die Presse fragt nach den Gründen für die Krise.', [['lossStreak', '>=', 3]], 9],
    ['derby', 'derby', 'Interview vor dem Derby', 'Vor dem Derby will das Lokalradio ein Wort von dir.', [['derbyDays', '>=', 1], ['derbyDays', '<=', 4]], 8],
    ['rumours', 'rumours', 'Interview zu Transfergerüchten', 'Die Presse fragt nach den Gerüchten um den Kader.', [['openOffers', '>=', 1]], 6],
    ['conflict', 'conflict', 'Interview zum Streit in der Kabine', 'Die Presse hat vom Streit in der Mannschaft Wind bekommen.', [['conflicts', '>=', 1]], 7],
    ['title', 'title', 'Interview zum Titel', 'Nach dem Titel steht die Presse Schlange.', [['champion', '>=', 1]], 12],
    ['dismissal', 'dismissal', 'Interview zu Entlassungsgerüchten', 'Die Presse fragt, ob deine Tage gezählt sind.', [['boardLow', '>', 6]], 8],
    ['cupRun', 'cupRun', 'Interview zum Pokallauf', 'Der Pokallauf macht dich zum gefragten Gesprächspartner.', [['cupDeep', '>=', 1]], 7],
    ['routine', 'routine', 'Interview zur Lage', 'Die Fachpresse bittet um ein Gespräch zur Lage des Vereins.', [['month', '>=', 1]], 3],
  ] as const).map(([key, ctx, title, text, when, base]) => ev(`interview_${key}`, 'media', C, 2, base, when as readonly Condition[], [], title, text,
    interviewConfig.tones.map((t) => o(t.key, t.label, interviewEffects(ctx, t.key))), 'evasive', { cooldownDays: ctx === 'routine' ? 18 : 40 })),
  // ───────── Seltene Ereignisse ─────────
  ev('rareTalent', 'rare', P, 4, 0.5, [['age', '<=', 18], ['prospectStrong', '>=', 1]], [], 'Ein Ausnahmetalent: {p}', 'Der unbekannte {p} (17 oder 18) macht im Training alle sprachlos. Scouts fragen schon an.',
    [o('promote', 'Sofort in den Kader holen', { playerMorale: 10, playerForm: 5, playerValuePct: 30, mediaRep: 2 }), o('protect', 'Behutsam aufbauen', { playerMorale: 4, playerValuePct: 15, board: 1 })], 'protect', { cooldownDays: 900 }),
  ev('rareGiantClub', 'rare', P, 4, 0.4, [['squadRank', '<=', 1], ['reputation', '<', 70]], [], 'Ein Grossverein will {p}', 'Ein europäischer Grossklub hat ein Angebot angekündigt, das alles übertrifft. {p} ist hin- und hergerissen.',
    [o('refuse', 'Nicht verhandeln', { playerMorale: -4, fans: 4, board: -2 }), o('sell', 'Auf das Geld eingehen', { cash: 0.06, fans: -6, playerMorale: 5, squadMorale: -3 }), o('stall', 'Hinhalten', { playerValuePct: 10, playerMorale: -2 })], 'stall', { cooldownDays: 900 }),
  ev('rareInvestor', 'rare', C, 4, 0.4, [['finStrain', '>=', 1]], [], 'Ein Investor übernimmt den Verein', 'Ein reicher Geldgeber kauft die Mehrheit am Verein.',
    [o('welcome', 'Willkommen heissen', { cash: 0.07, board: 4, fans: -4, transferBudget: 0.03 }), o('conditions', 'Bedingungen stellen', { cash: 0.04, board: 2, fans: 1 })], 'conditions', { cooldownDays: 900 }),
  ev('rareNational', 'rare', P, 3, 0.5, [['age', '>=', 20], ['age', '<=', 31], ['squadRank', '<=', 3]], [], '{p} wird Nationalspieler', '{p} wird erstmals für die Nationalmannschaft aufgeboten.',
    [o('ok', 'Gratulieren', { playerMorale: 10, playerValuePct: 10, fans: 3 })], 'ok', { info: true, cooldownDays: 900 }),
  ev('rareFarewell', 'rare', P, 3, 0.5, [['age', '>=', 35]], [], '{p} beendet die Karriere', '{p} hat entschieden, am Saisonende aufzuhören. Der Verein plant eine Verabschiedung.',
    [o('match', 'Abschiedsspiel organisieren', { fans: 6, cash: 0.002, squadMorale: 3 }), o('small', 'Kleine Feier', { fans: 2, playerMorale: 4 })], 'small', { cooldownDays: 900 }),
  ev('rareCupRun', 'rare', C, 3, 0.8, [['cupDeep', '>=', 1], ['tier', '>=', 2]], [], 'Märchen im Pokal', 'Dein Verein hat sich bis weit in den Pokal vorgekämpft. Das ganze Land spricht darüber.',
    [o('ok', 'Geniessen', { fans: 6, cash: 0.01, mediaRep: 2 })], 'ok', { info: true, cooldownDays: 400 }),
  ev('rareUnderdog', 'rare', C, 3, 0.8, [['position', '<=', 2], ['reputationRank', '>=', 0.5], ['matchesPlayed', '>=', 12]], [], 'Aussenseiter in der Spitze', 'Ein Verein aus dem Mittelfeld der Reputation führt die Tabelle an. Die Medien sprechen vom Wunder.',
    [o('ok', 'Geniessen', { fans: 5, board: 5, mediaRep: 2 })], 'ok', { info: true, cooldownDays: 400 }),
  ev('rareFavourite', 'rare', P, 3, 0.5, [['traitLoyal', '>', 40], ['tenureYears', '>=', 3], ['age', '>=', 25]], [], '{p} wird zum Publikumsliebling', 'Die Fans haben {p} ins Herz geschlossen: Sprechchöre, Trikots, Transparente.',
    [o('celebrate', 'Würdigen', { fans: 6, cash: 0.004, playerValuePct: 5, playerMorale: 6 }), o('lowKey', 'Gelassen bleiben', { fans: 2, playerMorale: 3 })], 'lowKey', { cooldownDays: 900 }),
];

/** Folgen eines Interviews aus der Tabelle: [Medienruf, Fans, Moral, Vorstand]. */
function interviewEffects(context: InterviewContext, tone: string): EventEffects {
  const row = interviewConfig.contexts[context][tone as 'humble'];
  return { mediaRep: row[0], fans: row[1], squadMorale: row[2], board: row[3] };
}
