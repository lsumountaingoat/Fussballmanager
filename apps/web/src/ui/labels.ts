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
