import { calendarConfig, type LeagueConfig } from '@fm/config';
import { matchdayCount } from './league-structure.ts';

const DAY = 86_400_000;
const iso = (time: number): string => new Date(time).toISOString().slice(0, 10);

/** Samstag zwischen dem 22. und 28. Juli, als UTC-Zeit. So endet Woche 44 spätestens am 1. Juni. */
function firstSaturday(startYear: number): number {
  let day = Date.UTC(startYear, 6, 28);
  while (new Date(day).getUTCDay() !== 6) day -= DAY;
  return day;
}

export function weekendDate(startYear: number, week: number): string {
  return iso(firstSaturday(startYear) + week * 7 * DAY);
}

export function midweekDate(startYear: number, week: number): string {
  return iso(firstSaturday(startYear) + (week * 7 + 4) * DAY);
}

/** Alle Spieldaten einer Liga in Reihenfolge, ein Datum je Spieltag. */
export function leagueMatchDates(league: LeagueConfig, startYear: number): string[] {
  const breakEnd = calendarConfig.winterBreakEndsAtWeek;
  const inBreak = (week: number): boolean => week >= breakEnd - league.winterBreakWeeks && week < breakEnd;
  const needed = matchdayCount(league);

  const weekends: number[] = [];
  for (let week = league.startWeek; week < calendarConfig.weeks; week++) if (!inBreak(week)) weekends.push(week);

  const missing = Math.max(0, needed - weekends.length);
  const midweeks = calendarConfig.leagueMidweeks.filter((week) => week >= league.startWeek && !inBreak(week));
  if (missing > midweeks.length) throw new Error(`${league.key}: ${needed} Spieltage passen nicht in die Saison.`);

  // Englische Wochen gleichmässig über die Saison verteilen.
  const chosen = Array.from({ length: missing }, (_, i) => midweeks[Math.floor(((i + 0.5) * midweeks.length) / missing)]!);
  // Überzählige Wochenenden bleiben als spielfreie Wochenenden über die Saison verteilt.
  const surplus = Math.max(0, weekends.length - needed);
  const free = new Set(Array.from({ length: surplus }, (_, i) => Math.floor(((i + 0.5) * weekends.length) / surplus)));
  const played = weekends.filter((_, i) => !free.has(i));
  return [...played.map((w) => weekendDate(startYear, w)), ...chosen.map((w) => midweekDate(startYear, w))].sort();
}

export function cupDates(roundCount: number, startYear: number): string[] {
  const weeks = calendarConfig.cupMidweeks;
  if (roundCount > weeks.length) throw new Error('Zu wenig Pokaltermine.');
  return weeks.slice(weeks.length - roundCount).map((week) => midweekDate(startYear, week));
}

export function internationalDates(startYear: number): string[] {
  return calendarConfig.internationalMidweeks.map((week) => midweekDate(startYear, week));
}
