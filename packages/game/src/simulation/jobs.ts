import { jobConfig as cfg, SKILL_CATEGORIES } from '@fm/config';
import { levelForXp, round, roundMoney, type JobOfferRow, type ManagerRow } from '@fm/engine';
import { addDays, type SimulationContext } from './context.ts';
import { endTenure } from './board.ts';
import { dropActiveCourse } from './education.ts';
import { postMessage } from './messages.ts';
import { wageFactorOf } from './transfers.ts';
import { userManager } from './manager.ts';

export class JobError extends Error {}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Vereine ohne Trainer, die im Spielbetrieb stehen. */
export function vacantClubs(sim: SimulationContext): number[] {
  const employed = new Set(sim.store.world.manager_tenure.filter((t) => t.endDate === null).map((t) => t.clubId));
  return sim.store.world.club.filter((c) => c.leagueId !== null && !employed.has(c.clubId)).map((c) => c.clubId).sort((a, b) => a - b);
}

/** Tage seit dem Ende der letzten Amtszeit. Ohne bekannte Amtszeit gilt die Stelle als lange offen. */
export function vacancyAge(sim: SimulationContext, clubId: number): number {
  const ends = sim.store.world.manager_tenure.filter((t) => t.clubId === clubId && t.endDate !== null).map((t) => t.endDate!).sort();
  const last = ends.at(-1);
  return last === undefined ? 999 : Math.max(0, Math.round((Date.parse(sim.date) - Date.parse(last)) / 86_400_000));
}

export const requirementOf = (sim: SimulationContext, clubId: number): number => Math.max(cfg.requirement.minimum, sim.store.club.get(clubId)!.reputation * cfg.requirement.factor);

/** Was ein Verein dem Manager zutraut: Reputation, beim Spieler dazu Level und Skills. */
export function qualificationOf(sim: SimulationContext, manager: ManagerRow): number {
  if (manager.isUser !== 1) return manager.reputation;
  const stages = sim.skillStages;
  const total = SKILL_CATEGORIES.reduce((s, c) => s + stages[c], 0);
  return manager.reputation + (levelForXp(manager.totalXp) - 1) * cfg.qualification.perLevel + total * cfg.qualification.perSkillStage;
}

export function salaryOffer(sim: SimulationContext, clubId: number): number {
  return roundMoney(cfg.salary.base + sim.store.club.get(clubId)!.reputation ** 2 * cfg.salary.perRepSquared * wageFactorOf(sim, clubId));
}

/** Passung des Managers zur Stelle: Differenz zur Anforderung und die Haltung des Vereins. */
export function fitOf(sim: SimulationContext, manager: ManagerRow, clubId: number): { diff: number; verdict: 'tooLow' | 'fits' | 'strong' | 'overqualified' } {
  const diff = qualificationOf(sim, manager) - requirementOf(sim, clubId);
  const small = sim.store.club.get(clubId)!.reputation < cfg.overqualified.smallClubRep;
  const verdict = diff < cfg.fit.tooLow ? 'tooLow' : diff > cfg.overqualified.margin && small ? 'overqualified' : diff > cfg.fit.good ? 'strong' : 'fits';
  return { diff: round(diff, 1), verdict };
}

const hasTenure = (sim: SimulationContext, clubId: number): boolean => sim.store.world.manager_tenure.some((t) => t.clubId === clubId && t.endDate === null);

function startTenure(sim: SimulationContext, manager: ManagerRow, clubId: number, salary: number): void {
  const { store } = sim;
  store.insert('manager_tenure', { tenureId: store.nextId('manager_tenure'), managerId: manager.managerId, clubId, startDate: sim.date, endDate: null, weeklySalary: salary, endReason: null });
  manager.careerStatus = 'employed';
  store.touch('manager', manager);
  const season = store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === sim.seasonId);
  if (season) { season.boardConfidence = 55; store.touch('club_season', season); }
  for (const o of store.world.job_offer) if (o.clubId === clubId && (o.status === 'open' || o.status === 'applied') && o.managerId !== manager.managerId) { o.status = 'expired'; store.touch('job_offer', o); }
}

/** Die KI besetzt offene Stellen mit arbeitslosen Trainern, die zum Verein passen. */
export function hireManagers(sim: SimulationContext): void {
  if (sim.date.slice(8) !== '01' && new Date(`${sim.date}T00:00:00Z`).getUTCDay() !== 1) return;
  const { store } = sim;
  const pool = store.world.manager.filter((m) => m.isUser !== 1 && m.careerStatus === 'unemployed');
  for (const clubId of vacantClubs(sim)) {
    const age = vacancyAge(sim, clubId);
    if (age < cfg.hireDelay) continue;
    // Wer dem Spieler gerade ein Angebot gemacht hat, wartet auf die Antwort.
    if (sim.userClubId === 0 && store.world.job_offer.some((o) => o.clubId === clubId && o.status === 'open' && o.expiresOn >= sim.date)) continue;
    if (!sim.rng('hire', sim.date, clubId).chance(clamp((age - cfg.hireDelay + 7) / cfg.hireWindow, 0, 1))) continue;
    const need = requirementOf(sim, clubId) + 3;
    const candidate = [...pool].sort((a, b) => Math.abs(a.reputation - need) - Math.abs(b.reputation - need) || a.managerId - b.managerId)[0];
    if (!candidate) continue;
    pool.splice(pool.indexOf(candidate), 1);
    startTenure(sim, candidate, clubId, salaryOffer(sim, clubId));
  }
}

const openOffers = (sim: SimulationContext): JobOfferRow[] => sim.store.world.job_offer.filter((o) => o.status === 'open');

/** Angebote, die abgelaufen oder überholt sind, enden. */
function expireOffers(sim: SimulationContext): void {
  for (const o of sim.store.world.job_offer) {
    if ((o.status !== 'open' && o.status !== 'applied') || (o.expiresOn >= sim.date && !hasTenure(sim, o.clubId))) continue;
    if (o.status === 'applied') continue;
    o.status = 'expired';
    sim.store.touch('job_offer', o);
  }
}

/** Antworten auf Bewerbungen. */
function answerApplications(sim: SimulationContext): void {
  const { store } = sim;
  const manager = userManager(sim)!;
  for (const o of store.world.job_offer) {
    if (o.status !== 'applied' || o.expiresOn > sim.date) continue;
    const clubName = store.club.get(o.clubId)!.name;
    const fit = fitOf(sim, manager, o.clubId);
    const rng = sim.rng('application', o.jobOfferId);
    let reply: string | null = null;
    if (hasTenure(sim, o.clubId)) reply = 'Die Stelle ist inzwischen besetzt.';
    else if (fit.verdict === 'tooLow') reply = 'Deine Reputation und Erfahrung reichen für diese Stelle nicht.';
    else if (fit.verdict === 'overqualified' && rng.chance(cfg.overqualified.rejectChance)) reply = 'Der Verein sieht seine Ambitionen und dein Gehalt nicht zusammenpassen.';
    if (reply) {
      o.status = 'rejected'; store.touch('job_offer', o);
      postMessage(sim, { category: 'career', sender: clubName, subject: `Absage von ${clubName}`, body: reply, importance: 2 });
    } else {
      o.status = 'open'; o.expiresOn = addDays(sim.date, cfg.offer.validDays); o.weeklySalary = salaryOffer(sim, o.clubId); store.touch('job_offer', o);
      postMessage(sim, { category: 'career', sender: clubName, subject: `${clubName} lädt dich ein`, body: `Der Verein bietet dir die Stelle an (${o.weeklySalary.toLocaleString('de-CH')} CHF pro Woche). Das Angebot gilt bis ${o.expiresOn.slice(8)}.${o.expiresOn.slice(5, 7)}.`, importance: 3 });
    }
  }
}

/** Wöchentlich: Vereine machen dem arbeitslosen Spieler Angebote, je nach Passung, Stellen und Saisonphase. */
function makeOffers(sim: SimulationContext): void {
  const { store } = sim;
  const manager = userManager(sim)!;
  if (openOffers(sim).length >= cfg.offer.maxOpen) return;
  const month = Number(sim.date.slice(5, 7));
  const phase = cfg.phase[month] ?? 1;
  let made = 0;
  for (const clubId of vacantClubs(sim)) {
    if (made >= cfg.offer.perVacancyLimit) break;
    if (store.world.job_offer.some((o) => o.clubId === clubId && (o.status === 'open' || o.status === 'applied'))) continue;
    const fit = fitOf(sim, manager, clubId);
    if (fit.verdict === 'tooLow' || fit.verdict === 'overqualified') continue;
    const chance = clamp(cfg.offer.perWeekBase * phase * (fit.verdict === 'strong' ? 1.4 : 1), 0, 1);
    if (!sim.rng('job-offer', sim.date, clubId).chance(chance)) continue;
    createOffer(sim, clubId, 'club');
    made += 1;
  }
}

function createOffer(sim: SimulationContext, clubId: number, origin: 'club' | 'application'): JobOfferRow {
  const manager = userManager(sim)!;
  const row = sim.store.insert('job_offer', { jobOfferId: sim.store.nextId('job_offer'), managerId: manager.managerId, clubId, origin, weeklySalary: salaryOffer(sim, clubId), createdOn: sim.date, expiresOn: addDays(sim.date, cfg.offer.validDays), status: 'open' });
  const name = sim.store.club.get(clubId)!.name;
  postMessage(sim, { category: 'career', sender: name, subject: `Angebot von ${name}`, body: `${name} sucht einen Trainer und bietet dir ${row.weeklySalary.toLocaleString('de-CH')} CHF pro Woche. Das Angebot gilt bis ${row.expiresOn.slice(8)}.${row.expiresOn.slice(5, 7)}.`, importance: 3 });
  return row;
}

/** E-04: Wer aus der untersten Liga abgestiegen ist, bekommt sicher ein Angebot aus einer unteren Liga. */
export function guaranteeOffer(sim: SimulationContext): void {
  const { store } = sim;
  if (openOffers(sim).length > 0) return;
  const lowest = Math.max(...store.world.league.map((l) => l.divisionLevel));
  const lowLeagues = new Set(store.world.league.filter((l) => l.divisionLevel === lowest).map((l) => l.leagueId));
  const candidates = store.world.club.filter((c) => c.leagueId !== null && lowLeagues.has(c.leagueId)).sort((a, b) => a.reputation - b.reputation || a.clubId - b.clubId);
  const vacant = candidates.find((c) => !hasTenure(sim, c.clubId));
  const club = vacant ?? candidates[0];
  if (!club) return;
  if (!vacant) endTenure(sim, club.clubId, 'sacked', 'Der Trainer hat den Verein verlassen.');
  createOffer(sim, club.clubId, 'club');
}

/** Täglich: Bewerbungen beantworten, Angebote verfallen lassen, am Wochenanfang neue machen und Stellen besetzen. */
export function jobsDay(sim: SimulationContext): void {
  hireManagers(sim);
  if (sim.userClubId !== 0 || !userManager(sim)) return;
  expireOffers(sim);
  answerApplications(sim);
  if (new Date(`${sim.date}T00:00:00Z`).getUTCDay() === 1) makeOffers(sim);
}

export function apply(sim: SimulationContext, clubId: number): JobOfferRow {
  if (sim.userClubId !== 0) throw new JobError('Du hast schon einen Verein.');
  const { store } = sim;
  if (!vacantClubs(sim).includes(clubId)) throw new JobError('Diese Stelle ist nicht frei.');
  const active = store.world.job_offer.filter((o) => o.status === 'applied');
  if (active.length >= cfg.maxApplications) throw new JobError(`Du kannst dich höchstens bei ${cfg.maxApplications} Vereinen gleichzeitig bewerben.`);
  if (store.world.job_offer.some((o) => o.clubId === clubId && (o.status === 'applied' || o.status === 'open'))) throw new JobError('Bei diesem Verein läuft schon eine Bewerbung oder ein Angebot.');
  const [lo, hi] = cfg.applicationReplyDays;
  const wait = sim.rng('apply', sim.date, clubId).int(lo, hi);
  return store.insert('job_offer', { jobOfferId: store.nextId('job_offer'), managerId: userManager(sim)!.managerId, clubId, origin: 'application', weeklySalary: 0, createdOn: sim.date, expiresOn: addDays(sim.date, wait), status: 'applied' });
}

export function withdrawApplication(sim: SimulationContext, jobOfferId: number): void {
  const o = sim.store.world.job_offer.find((x) => x.jobOfferId === jobOfferId && x.status === 'applied');
  if (!o) throw new JobError('Diese Bewerbung gibt es nicht.');
  o.status = 'declined'; sim.store.touch('job_offer', o);
}

export function declineOffer(sim: SimulationContext, jobOfferId: number): void {
  const o = sim.store.world.job_offer.find((x) => x.jobOfferId === jobOfferId && x.status === 'open');
  if (!o) throw new JobError('Dieses Angebot gibt es nicht mehr.');
  o.status = 'declined'; sim.store.touch('job_offer', o);
}

/** Nimmt ein Angebot an: neuer Verein, XP und Skills bleiben. */
export function acceptOffer(sim: SimulationContext, jobOfferId: number): void {
  if (sim.userClubId !== 0) throw new JobError('Du hast schon einen Verein.');
  const { store } = sim;
  const o = store.world.job_offer.find((x) => x.jobOfferId === jobOfferId && x.status === 'open');
  if (!o || o.expiresOn < sim.date) throw new JobError('Dieses Angebot gibt es nicht mehr.');
  if (hasTenure(sim, o.clubId)) { o.status = 'expired'; store.touch('job_offer', o); throw new JobError('Die Stelle ist inzwischen besetzt.'); }
  const manager = userManager(sim)!;
  o.status = 'accepted'; store.touch('job_offer', o);
  startTenure(sim, manager, o.clubId, o.weeklySalary);
  for (const x of store.world.job_offer) if (x.managerId === manager.managerId && (x.status === 'open' || x.status === 'applied')) { x.status = 'declined'; store.touch('job_offer', x); }
  dropActiveCourse(sim);
  sim.assignUserClub(o.clubId);
  postMessage(sim, { category: 'career', sender: 'Karriere', subject: `Neuer Verein: ${store.club.get(o.clubId)!.name}`, body: 'Erfahrung und Skills nimmst du mit. Der Vorstand gibt dir eine Schutzzeit von einigen Spielen.', importance: 3 });
}
