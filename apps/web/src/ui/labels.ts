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
  tv: 'Fernsehgelder', sponsoring: 'Sponsoring', merchandising: 'Fanartikel', prizeMoney: 'Preisgelder', tickets: 'Eintritte', transfers: 'Transfers', investor: 'Investor',
  playerWages: 'Spielerlöhne', staffWages: 'Löhne Stab', bonuses: 'Prämien', stadium: 'Stadion', scouting: 'Scouting', training: 'Training', youthAcademy: 'Jugendakademie', facilities: 'Anlagen', trainingCamp: 'Trainingslager', owner: 'Ausschüttung Eigner', debt: 'Schuldendienst',
};
