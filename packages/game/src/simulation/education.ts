import { COURSE_CATEGORIES, educationConfig as cfg, type CourseCategory, type CourseKind } from '@fm/config';
import { levelForXp, type ManagerEducationRow } from '@fm/engine';
import { addDays, weekday, type SimulationContext } from './context.ts';
import { awardXp, userManager } from './manager.ts';
import { postMessage } from './messages.ts';

export class EducationError extends Error {}

const KINDS = Object.keys(cfg.kinds) as CourseKind[];
const keyOf = (category: string, kind: string): string => `${category}:${kind}`;
const seasonOf = (date: string): number => (date.slice(5) >= '07-01' ? Number(date.slice(0, 4)) : Number(date.slice(0, 4)) - 1);

const mine = (sim: SimulationContext): ManagerEducationRow[] => {
  const id = userManager(sim)?.managerId;
  return sim.store.world.manager_education.filter((e) => e.managerId === id);
};

/** XP aus Kursen dieser Saison, geplante der laufenden Kurse eingeschlossen. */
export function courseXpThisSeason(sim: SimulationContext): number {
  return mine(sim).filter((e) => e.status !== 'cancelled' && seasonOf(e.startDate) === seasonOf(sim.date)).reduce((s, e) => s + e.xpGained, 0);
}

/** Faktor für Wiederholungen des gleichen Kurses in den letzten 365 Tagen. */
function repeatFactor(sim: SimulationContext, key: string): number {
  const since = addDays(sim.date, -cfg.repeat.windowDays);
  const n = mine(sim).filter((e) => e.courseKey === key && e.status === 'completed' && e.endDate >= since).length;
  return Math.max(cfg.repeat.floor, cfg.repeat.factor ** n);
}

export interface CourseInfo {
  readonly key: string; readonly category: CourseCategory; readonly kind: CourseKind; readonly weeks: number; readonly cost: number; readonly xp: number; readonly minLevel: number;
  readonly blocked: string | null;
}

/** Kurse, die der Manager jetzt belegen könnte, mit der XP, die er heute dafür bekäme. */
export function courses(sim: SimulationContext): CourseInfo[] {
  const manager = userManager(sim);
  if (!manager) return [];
  const level = levelForXp(manager.totalXp);
  const active = mine(sim).some((e) => e.status === 'active');
  const left = Math.max(0, cfg.seasonXpCap - courseXpThisSeason(sim));
  const list: CourseInfo[] = [];
  for (const category of COURSE_CATEGORIES) {
    for (const kind of KINDS) {
      const k = cfg.kinds[kind];
      const key = keyOf(category, kind);
      const base = Math.round(k.xp * repeatFactor(sim, key));
      const xp = Math.min(base, left);
      const recent = mine(sim).find((e) => e.courseKey === key && e.status === 'completed' && e.endDate >= addDays(sim.date, -cfg.repeat.minGapDays));
      const blocked = sim.userClubId !== 0 ? 'Weiterbildung ist nur ohne Verein möglich.'
        : active ? 'Du besuchst schon einen Kurs.'
        : level < k.minLevel ? `Dafür brauchst du Level ${k.minLevel}.`
        : manager.privateFunds < k.cost ? 'Dein Erspartes reicht nicht.'
        : recent ? `Diesen Kurs hast du gerade erst besucht (wieder ab ${addDays(recent.endDate, cfg.repeat.minGapDays).slice(8)}.${addDays(recent.endDate, cfg.repeat.minGapDays).slice(5, 7)}.).`
        : left <= 0 ? 'Aus Kursen gibt es in dieser Saison keine XP mehr.' : null;
      list.push({ key, category, kind, weeks: k.weeks, cost: k.cost, xp, minLevel: k.minLevel, blocked });
    }
  }
  return list;
}

export function startCourse(sim: SimulationContext, category: string, kind: string): ManagerEducationRow {
  const info = courses(sim).find((c) => c.category === category && c.kind === kind);
  if (!info) throw new EducationError('Diesen Kurs gibt es nicht.');
  if (info.blocked) throw new EducationError(info.blocked);
  const manager = userManager(sim)!;
  manager.privateFunds -= info.cost;
  sim.store.touch('manager', manager);
  return sim.store.insert('manager_education', { educationId: sim.store.nextId('manager_education'), managerId: manager.managerId, courseKey: info.key, category, startDate: sim.date, endDate: addDays(sim.date, info.weeks * 7), cost: info.cost, xpGained: info.xp, status: 'active' });
}

export function cancelCourse(sim: SimulationContext): void {
  const active = mine(sim).find((e) => e.status === 'active');
  if (!active) throw new EducationError('Du besuchst keinen Kurs.');
  active.status = 'cancelled'; active.xpGained = 0;
  sim.store.touch('manager_education', active);
}

/** Täglich: Kurse schliessen ab. */
export function processCourses(sim: SimulationContext): void {
  for (const e of mine(sim)) {
    if (e.status !== 'active' || e.endDate > sim.date) continue;
    e.status = 'completed';
    sim.store.touch('manager_education', e);
    awardXp(sim, `course:${e.educationId}`, e.xpGained, e.category);
    postMessage(sim, { category: 'career', sender: 'Weiterbildung', subject: 'Kurs abgeschlossen', body: `Du hast ${e.xpGained} XP erhalten.`, importance: 2 });
  }
}

/** Wöchentlich: Ein Teil des Gehalts bleibt als Erspartes. */
export function savings(sim: SimulationContext): void {
  if (sim.userClubId === 0 || weekday(sim.date) !== 1) return;
  const manager = userManager(sim);
  const tenure = sim.store.world.manager_tenure.find((t) => t.managerId === manager?.managerId && t.endDate === null);
  if (!manager || !tenure) return;
  manager.privateFunds += Math.round(tenure.weeklySalary * cfg.savingsShare);
  sim.store.touch('manager', manager);
}

/** Wer einen Verein annimmt, bricht einen laufenden Kurs ab. */
export function dropActiveCourse(sim: SimulationContext): void {
  const active = mine(sim).find((e) => e.status === 'active');
  if (active) { active.status = 'cancelled'; active.xpGained = 0; sim.store.touch('manager_education', active); }
}
