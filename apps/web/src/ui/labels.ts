import type { ClubStrategy } from '@fm/config';

/** Deutsche Texte für interne Schlüssel. Die Schlüssel selbst erscheinen nie in der Oberfläche. */
export const PROFILE: Record<string, { title: string; effect: string }> = {
  tactician: { title: 'Taktiker', effect: 'Bessere taktische Analyse' },
  talentScout: { title: 'Talentsucher', effect: 'Genaueres Scouting' },
  motivator: { title: 'Motivator', effect: 'Mehr Moral und Teamchemie' },
  negotiator: { title: 'Verhandler', effect: 'Bessere Transfers und Verträge' },
  allrounder: { title: 'Allrounder', effect: 'Ausgeglichene Fähigkeiten' },
};
export const EXPERIENCE: Record<string, { title: string; effect: string }> = {
  none: { title: 'Quereinsteiger', effect: 'Kaum Ruf, keine XP' },
  assistant: { title: 'Assistenztrainer', effect: 'Etwas Ruf, 60 XP' },
  formerPro: { title: 'Ehemaliger Profi', effect: 'Mehr Ruf, 25 XP' },
};
export const PHILOSOPHY: Record<ClubStrategy, string> = {
  trainingClub: 'Ausbildungsverein', thrifty: 'Sparsamer Verein', ambitious: 'Ambitionierter Verein', traditional: 'Traditionsverein', wealthy: 'Wohlhabender Verein', international: 'International ausgerichteter Verein',
};
export const ROLE: Record<string, string> = { team_leader: 'Teamleader', leader: 'Führungsspieler', regular: 'Stammspieler', rotation: 'Rotation', backup: 'Ergänzung', talent: 'Talent' };
export const GOAL: Record<string, string> = { regular_starter: 'Stammspieler werden', higher_league: 'In einer höheren Liga spielen', international: 'International spielen', more_salary: 'Mehr verdienen', win_title: 'Einen Titel gewinnen', home_club: 'Beim Heimatverein spielen', retire: 'Karriere beenden' };
export const TRAIT: Record<string, string> = {
  ambitious: 'ehrgeizig', loyal: 'loyal', teamplayer: 'Teamplayer', egoistic: 'egoistisch', professional: 'professionell', sensitive: 'sensibel', leader: 'führungsstark', money_driven: 'geldorientiert', disciplined: 'diszipliniert', unpredictable: 'unberechenbar', grounded: 'bodenständig',
};
export const FACILITY: Record<string, string> = { youthAcademy: 'Jugendakademie', scoutingNetwork: 'Scoutingnetzwerk', trainingCentre: 'Trainingszentrum', medical: 'Medizin', coachingStaff: 'Trainerstab', stadium: 'Stadion' };
export const FINANCE_STATUS: Record<string, { label: string; tone: string }> = {
  veryStable: { label: 'sehr stabil', tone: 'text-primary' }, stable: { label: 'stabil', tone: 'text-primary' }, strained: { label: 'angespannt', tone: 'text-warn' }, critical: { label: 'kritisch', tone: 'text-danger' }, insolvent: { label: 'zahlungsunfähig', tone: 'text-danger' },
};
export const ORIGIN: Record<string, string> = { regional: 'Nachbarschaftsduell', historical: 'historische Rivalität', sporting: 'sportliche Rivalität', event: 'frischer Streit' };

const ordinal = (n: number | null): string => `${n ?? 0}.`;
export function objectiveText(type: string, target: number | null, money: (n: number) => string): string {
  switch (type) {
    case 'win_league': return 'Meister werden';
    case 'promotion': return 'Aufsteigen';
    case 'promotion_race': return `Um den Aufstieg spielen, mindestens ${ordinal(target)} Platz`;
    case 'international': return `International qualifizieren, mindestens ${ordinal(target)} Platz`;
    case 'top_half': return `Obere Tabellenhälfte, mindestens ${ordinal(target)} Platz`;
    case 'avoid_relegation': return `Klassenerhalt, mindestens ${ordinal(target)} Platz`;
    case 'cup_round': return `Im Pokal die ${ordinal(target)} Runde erreichen`;
    case 'wage_budget': return `Löhne unter ${money(target ?? 0)} pro Woche halten`;
    default: return type;
  }
}

export const FORMATION_NAME: Record<string, string> = { '4-4-2': '4-4-2', '4-3-3': '4-3-3', '4-2-3-1': '4-2-3-1', '4-1-4-1': '4-1-4-1', '3-5-2': '3-5-2', '3-4-3': '3-4-3', '5-3-2': '5-3-2' };
export const MENTALITY: Record<string, string> = { veryDefensive: 'Sehr defensiv', defensive: 'Defensiv', balanced: 'Ausgewogen', positive: 'Positiv', attacking: 'Offensiv', veryAttacking: 'Sehr offensiv' };
export const STYLE: Record<string, string> = { possession: 'Ballbesitz', gegenpressing: 'Gegenpressing', direct: 'Direktspiel', counter: 'Konter', wingPlay: 'Flügelspiel', balanced: 'Ausgewogen' };
export const INSTRUCTION: Record<string, { label: string; low: string; high: string }> = {
  pressing: { label: 'Pressing', low: 'abwartend', high: 'aggressiv' },
  defensiveLine: { label: 'Abwehrlinie', low: 'tief', high: 'hoch' },
  directness: { label: 'Passspiel', low: 'kurz', high: 'direkt' },
  tempo: { label: 'Tempo', low: 'ruhig', high: 'hoch' },
  width: { label: 'Breite', low: 'eng', high: 'breit' },
};
export const ATTRIBUTE: Record<string, string> = {
  passing: 'Passen', shooting: 'Schiessen', ballControl: 'Ballkontrolle', dribbling: 'Dribbling', crossing: 'Flanken', heading: 'Kopfball', tackling: 'Zweikampf', defensiveAwareness: 'Defensivverhalten',
  vision: 'Übersicht', decisions: 'Entscheidungen', positioning: 'Stellungsspiel', concentration: 'Konzentration', aggression: 'Aggressivität', leadership: 'Führung', teamwork: 'Teamwork', workRate: 'Einsatz',
  pace: 'Tempo', acceleration: 'Antritt', stamina: 'Ausdauer', strength: 'Kraft', jumping: 'Sprungkraft', agility: 'Beweglichkeit',
  gkReflexes: 'Reflexe', gkPositioning: 'Stellungsspiel (TW)', gkHandling: 'Fangsicherheit', gkOneOnOne: 'Eins gegen eins', gkDistribution: 'Abwurf und Abstoss', gkAerialAbility: 'Strafraumbeherrschung',
};
export const ATTRIBUTE_GROUP: Record<string, string> = { technical: 'Technik', mental: 'Mental', physical: 'Physis', goalkeeping: 'Torhüter' };
export const STATUS: Record<string, string> = { ok: 'fit', injured: 'verletzt', suspended: 'gesperrt', tired: 'müde' };
export const MESSAGE_CATEGORY: Record<string, string> = { general: 'Allgemein', transfers: 'Transfers', players: 'Spieler', media: 'Medien', board: 'Vorstand', scouting: 'Scouting', match_reports: 'Spielberichte', career: 'Karriere' };
export const COMPETITION_TYPE: Record<string, string> = { league: 'Liga', domestic_cup: 'Pokal' };
export const EVENT_TEXT: Record<string, string> = {
  chance: 'Grosse Chance', goal: 'Tor', penalty_goal: 'Tor per Elfmeter', penalty_miss: 'Elfmeter verschossen', yellow: 'Gelbe Karte', second_yellow: 'Gelb-Rot', red: 'Rote Karte', injury: 'Verletzung', substitution: 'Wechsel',
  tactical_change: 'Taktikänderung', half_time: 'Halbzeit', full_time: 'Spielende',
};
export const POSITION_GROUPS: readonly (readonly [string, readonly string[]])[] = [['Torhüter', ['TW']], ['Abwehr', ['IV', 'LV', 'RV', 'LAV', 'RAV']], ['Mittelfeld', ['ZDM', 'ZM', 'ZOM', 'LM', 'RM']], ['Sturm', ['LF', 'RF', 'ST']]];
export const GAMES = (n: number): string => `${n} ${n === 1 ? 'Spiel' : 'Spiele'}`;

export const TAG_LABEL: Record<string, string> = { talent: 'Talent', interesting: 'Interessant', great: 'Grosses Talent', super: 'Supertalent', exceptional: 'Aussergewöhnlich', generational: 'Generationstalent' };
export const AVAILABILITY: Record<string, string> = { free: 'vereinslos', preContract: 'Vorvertrag möglich', contract: 'unter Vertrag', abroad: 'Ausland' };
export const OFFER_TYPE: Record<string, string> = { permanent: 'Kauf', free: 'ablösefrei', pre_contract: 'Vorvertrag', loan: 'Leihe' };
export const OFFER_STATUS: Record<string, string> = { pending: 'wartet auf Antwort', negotiation: 'in Verhandlung', accepted: 'Verein einverstanden', rejected: 'abgelehnt', completed: 'abgeschlossen', cancelled: 'beendet' };
export const OFFER_NEEDS: Record<string, string> = { club: 'Der Verein hat ein Gegenangebot gemacht.', terms: 'Jetzt geht es um den Vertrag.', confirm: 'Der Spieler fordert mehr Lohn.', incoming: 'Ein Verein will einen deiner Spieler.' };
export const FINANCE_TYPE: Record<string, string> = {
  events: 'Ereignisse', investment: 'Investitionen',
  tv: 'Fernsehgelder', sponsoring: 'Sponsoring', merchandising: 'Fanartikel', prizeMoney: 'Preisgelder', tickets: 'Eintritte', transfers: 'Transfers', investor: 'Investor',
  playerWages: 'Spielerlöhne', staffWages: 'Löhne Stab', bonuses: 'Prämien', stadium: 'Stadion', scouting: 'Scouting', training: 'Training', youthAcademy: 'Jugendakademie', facilities: 'Anlagen', trainingCamp: 'Trainingslager', teamEvent: 'Teammassnahmen', owner: 'Ausschüttung Eigner', debt: 'Schuldendienst',
};

export const SKILL_CATEGORY: Record<string, string> = {
  tactics: 'Taktik', scouting: 'Scouting', transfers: 'Transfers', leadership: 'Führung', training: 'Training', economy: 'Wirtschaft', media: 'Medien',
};

/** Name und Wirkung jeder Skillstufe. Die Werte kommen aus der Konfiguration, hier steht nur der Text. */
export const SKILL_STAGE: Record<string, readonly (readonly [string, string])[]> = {
  tactics: [['Spielzüge einstudieren', 'Die Eingespieltheit mit einer Formation wächst schneller.'], ['Abgestimmte Abläufe', 'Die Teamchemie wirkt stärker im Spiel.'], ['Schneller Systemwechsel', 'Eine neue Formation beginnt mit mehr Eingespieltheit.'], ['Intensive Analyse', 'Die Spieler erholen sich in der Pause besser. Schaltet die Fähigkeit «Intensive Analyse» frei.'], ['Tiefenanalyse', 'Die Spielvorschau vergleicht die Mannschaftsteile mit dem Gegner.']],
  scouting: [['Geschultes Auge', 'Scoutberichte werden genauer.'], ['Effiziente Reisen', 'Scoutaufträge sind früher fertig.'], ['Blick für Potenzial', 'Die Spanne beim Potenzial wird kleiner.'], ['Grösseres Netz', 'Aufträge finden mehr Spieler.'], ['Talentindikatoren', 'Berichte zeigen Spielraum nach oben und verbleibende Entwicklungszeit.']],
  transfers: [['Verhandlungsgeschick', 'Verkäufer akzeptieren etwas tiefere Ablösen.'], ['Lohngespräche', 'Spieler verlangen etwas weniger Lohn.'], ['Geduld bei Gegenangeboten', 'Verkäufer machen auch bei tieferen Geboten ein Gegenangebot.'], ['Überzeugungskraft', 'Spieler finden deinen Verein attraktiver. Schaltet die Fähigkeit «Überzeugungsarbeit» frei.'], ['Marktkenntnis', 'Du siehst, in welcher Spanne ein Verein verkauft.']],
  leadership: [['Positive Stimmung', 'Moral steigt nach guten Spielen stärker.'], ['Kabinenansprache', 'Teamchemie wächst schneller. Schaltet die Fähigkeit «Ansprache» frei.'], ['Streit schlichten', 'Negative Beziehungen lösen sich schneller.'], ['Integration', 'Neue Spieler leben sich schneller ein. Schaltet die Fähigkeit «Aussprache» frei.'], ['Harte Entscheide', 'Spieler auf der Bank nehmen Entscheide weniger übel.']],
  training: [['Besseres Training', 'Spieler deines Vereins entwickeln sich etwas schneller.'], ['Gezielte Förderung', 'Einzeltraining wirkt stärker.'], ['Vorbeugung', 'Weniger Verletzungen im Training.'], ['Regeneration', 'Spieler erholen sich schneller.'], ['Jugendförderung', 'Junge Spieler entwickeln sich schneller.']],
  economy: [['Haushaltsplanung', 'Das Transferbudget wächst.'], ['Vertragsgeschick', 'Handgelder werden günstiger.'], ['Sponsorenpflege', 'Mehr Sponsoreneinnahmen.'], ['Finanzprognose', 'Die Finanzseite zeigt den Kontostand in 13 Wochen.'], ['Krisenkredit', 'Der Verein bekommt mehr Kredit.']],
  media: [['Medienpräsenz', 'Die Reputation wächst schneller.'], ['Druck abfangen', 'Niederlagen drücken die Moral weniger.'], ['Fannähe', 'Mehr Zuschauer in deinem Stadion.'], ['Geduld des Vorstands', 'Der Vorstand gibt dir mehr Zeit.'], ['Vertrauen des Vorstands', 'Der Vorstand traut dir mehr zu.']],
};

export const ABILITY: Record<string, { name: string; text: string }> = {
  motivationSpeech: { name: 'Ansprache', text: 'Hebt die Moral aller gesunden Spieler. Garantiert keinen Sieg.' },
  intensiveAnalysis: { name: 'Intensive Analyse', text: 'Erhöht die Teamchemie für die nächsten Spiele.' },
  conflictTalk: { name: 'Aussprache', text: 'Entschärft negative Beziehungen im Kader.' },
  transferPersuasion: { name: 'Überzeugungsarbeit', text: 'Spieler finden deinen Verein eine Woche lang attraktiver. Garantiert keinen Transfer.' },
};

export const FOCUS_NAME: Record<string, string> = {
  stamina: 'Ausdauer', strength: 'Kraft', speed: 'Geschwindigkeit', technique: 'Technik', passing: 'Passspiel', finishing: 'Abschluss', defence: 'Defensive', setPieces: 'Standards', tactics: 'Taktik', chemistry: 'Teamchemie', recovery: 'Regeneration',
};
export const INTENSITY_NAME: Record<string, string> = { low: 'Niedrig', normal: 'Normal', high: 'Hoch' };
export const WEEKDAY_NAME = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const MEASURE_NAME: Record<string, { name: string; text: string }> = {
  jointTraining: { name: 'Gemeinsames Training', text: 'Eine Einheit, die alle zusammen bestreiten.' },
  teamEvent: { name: 'Teamevent', text: 'Ein Abend ausserhalb des Platzes. Hebt die Stimmung.' },
  conflictTalk: { name: 'Konfliktgespräch', text: 'Du sprichst den schlechtesten Streit im Kader an. Es kann auch schiefgehen.' },
  integration: { name: 'Neuzugang integrieren', text: 'Hilft den am wenigsten integrierten Spielern, sich einzuleben.' },
};
export const ACTIVITY_NAME: Record<string, string> = { training_camp: 'Trainingslager', joint_training: 'Gemeinsames Training', team_event: 'Teamevent', conflict_talk: 'Konfliktgespräch', captain_change: 'Kapitänswechsel', integration: 'Integration' };
export const CHEMISTRY_PART: Record<string, string> = { relationships: 'Beziehungen', integration: 'Integration und gemeinsame Spielzeit', hierarchy: 'Hierarchie', morale: 'Moral', familiarity: 'Eingespieltheit' };

export const COURSE_KIND: Record<string, { name: string; text: string }> = {
  basic: { name: 'Grundlagen', text: 'eine Woche' }, seminar: { name: 'Fachseminar', text: 'zwei Wochen' }, intensive: { name: 'Intensivkurs', text: 'vier Wochen' }, expert: { name: 'Expertenlehrgang', text: 'acht Wochen' },
};
export const FIT: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'info' | 'quiet' }> = {
  tooLow: { label: 'zu hoch gegriffen', tone: 'bad' }, fits: { label: 'passt', tone: 'info' }, strong: { label: 'starker Kandidat', tone: 'good' }, overqualified: { label: 'zu erfahren für den Verein', tone: 'warn' },
};
export const OFFER_ORIGIN: Record<string, string> = { application: 'Antwort auf deine Bewerbung', club: 'Der Verein hat sich bei dir gemeldet' };
export const RISK: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' }> = {
  safe: { label: 'Der Vorstand ist zufrieden.', tone: 'good' }, watched: { label: 'Der Vorstand beobachtet dich genau.', tone: 'warn' }, danger: { label: 'Deine Stelle ist gefährdet.', tone: 'bad' },
};
