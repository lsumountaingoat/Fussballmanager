import { boardConfig, jobConfig } from '@fm/config';
import { levelForXp } from '@fm/engine';
import type { SimulationContext } from '../simulation/context.ts';
import { userManager } from '../simulation/manager.ts';
import { assess, facts, reasonsOf, sackThreshold } from '../simulation/board.ts';
import { fitOf, qualificationOf, requirementOf, salaryOffer, vacancyAge, vacantClubs } from '../simulation/jobs.ts';
import { courses, type CourseInfo } from '../simulation/education.ts';
import { clubTag, type ClubTag } from './matchday.ts';

export interface ObjectiveLine {
  readonly type: string;
  readonly importance: number;
  readonly targetValue: number | null;
  readonly status: string;
}

export interface BoardView {
  readonly club: ClubTag;
  readonly board: number;
  readonly fan: number;
  /** Wie nahe der Vorstand an einer Entlassung ist: sicher, beobachtet, gefaehrdet. */
  readonly risk: 'safe' | 'watched' | 'danger';
  readonly protectedMatchesLeft: number;
  readonly objectives: readonly ObjectiveLine[];
  readonly reasons: readonly string[];
  readonly factors: { readonly place: number; readonly form: number; readonly fan: number; readonly finance: number; readonly trust: number };
}

export function boardView(sim: SimulationContext): BoardView | null {
  if (sim.userClubId === 0) return null;
  const a = assess(sim, sim.userClubId, facts(sim));
  if (!a) return null;
  const threshold = sackThreshold(sim, sim.userClubId);
  const risk = a.board < threshold + 8 ? 'danger' : a.board < boardConfig.warnBelow ? 'watched' : 'safe';
  const objectives = sim.store.world.club_objective.filter((o) => o.clubId === sim.userClubId && o.seasonId === sim.seasonId)
    .sort((x, y) => y.importance - x.importance || x.objectiveId - y.objectiveId)
    .map((o) => ({ type: o.type, importance: o.importance, targetValue: o.targetValue, status: o.status }));
  return {
    club: clubTag(sim, sim.userClubId), board: Math.round(a.board), fan: Math.round(a.fan), risk,
    protectedMatchesLeft: Math.max(0, boardConfig.protectedMatches - a.matchesInTenure),
    objectives, reasons: reasonsOf(a), factors: a.components,
  };
}

export interface VacancyView {
  readonly club: ClubTag;
  readonly leagueName: string;
  readonly reputation: number;
  readonly requirement: number;
  readonly salary: number;
  readonly verdict: 'tooLow' | 'fits' | 'strong' | 'overqualified';
  readonly days: number;
  readonly applied: boolean;
}

export interface OfferLine {
  readonly offerId: number;
  readonly club: ClubTag;
  readonly leagueName: string;
  readonly origin: string;
  readonly salary: number;
  readonly expiresOn: string;
  readonly verdict: 'tooLow' | 'fits' | 'strong' | 'overqualified';
}

export interface ApplicationLine { readonly offerId: number; readonly club: ClubTag; readonly answerOn: string }

export interface JobsView {
  readonly hasClub: boolean;
  readonly level: number;
  readonly reputation: number;
  readonly qualification: number;
  readonly funds: number;
  readonly offers: readonly OfferLine[];
  readonly applications: readonly ApplicationLine[];
  readonly vacancies: readonly VacancyView[];
  readonly maxApplications: number;
  readonly activeCourse: { readonly key: string; readonly category: string; readonly kind: string; readonly endDate: string; readonly xp: number } | null;
  readonly courses: readonly CourseInfo[];
}

const leagueNameOf = (sim: SimulationContext, clubId: number): string => {
  const id = sim.store.club.get(clubId)!.leagueId;
  return sim.store.world.league.find((l) => l.leagueId === id)?.name ?? '';
};

export function jobsView(sim: SimulationContext): JobsView | null {
  const manager = userManager(sim);
  if (!manager) return null;
  const world = sim.store.world;
  const offers = world.job_offer.filter((o) => o.managerId === manager.managerId && o.status === 'open')
    .map((o) => ({ offerId: o.jobOfferId, club: clubTag(sim, o.clubId), leagueName: leagueNameOf(sim, o.clubId), origin: o.origin, salary: o.weeklySalary, expiresOn: o.expiresOn, verdict: fitOf(sim, manager, o.clubId).verdict }));
  const applications = world.job_offer.filter((o) => o.managerId === manager.managerId && o.status === 'applied').map((o) => ({ offerId: o.jobOfferId, club: clubTag(sim, o.clubId), answerOn: o.expiresOn }));
  const applied = new Set(world.job_offer.filter((o) => o.managerId === manager.managerId && (o.status === 'applied' || o.status === 'open')).map((o) => o.clubId));
  const vacancies = sim.userClubId !== 0 ? [] : vacantClubs(sim).map((clubId) => ({
    club: clubTag(sim, clubId), leagueName: leagueNameOf(sim, clubId), reputation: sim.store.club.get(clubId)!.reputation,
    requirement: Math.round(requirementOf(sim, clubId)), salary: salaryOffer(sim, clubId), verdict: fitOf(sim, manager, clubId).verdict, days: vacancyAge(sim, clubId), applied: applied.has(clubId),
  })).sort((a, b) => b.reputation - a.reputation);
  const active = world.manager_education.find((e) => e.managerId === manager.managerId && e.status === 'active');
  const [category, kind] = active ? active.courseKey.split(':') : ['', ''];
  return {
    hasClub: sim.userClubId !== 0, level: levelForXp(manager.totalXp), reputation: Math.round(manager.reputation), qualification: Math.round(qualificationOf(sim, manager)), funds: manager.privateFunds,
    offers, applications, vacancies, maxApplications: jobConfig.maxApplications,
    activeCourse: active ? { key: active.courseKey, category: category!, kind: kind!, endDate: active.endDate, xp: active.xpGained } : null,
    courses: courses(sim),
  };
}
