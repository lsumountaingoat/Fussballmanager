/**
 * Zehn automatische Manager spielen je N Saisons in derselben Welt (Testplan Abschnitt 6, Bible 22.2).
 * Je einer pro Skillkategorie, ein ausgewogener, ein passiver und ein absichtlich schlechter.
 * Aufruf: npm run simulate:managers -- [Saisons] [Seed] [Typ,Typ,...]
 */
import { SKILL_CATEGORIES, type SkillCategory } from '@fm/config';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { createSave, GameSession, checkWorld, financeOf, makeOffer, marketSearch, openOffers, standardTerms, submitTerms, windowOpen, checkRenewal, matchPlayer, renewContract, renewalView, setLineup, standingOf } from '@fm/game';
import { skillView } from '../packages/game/src/play/skills.ts';
import { acceptOffer, apply, vacantClubs } from '../packages/game/src/simulation/jobs.ts';
import { groupCounts } from '../packages/game/src/simulation/transfers.ts';
import { unlockSkill, userManager } from '../packages/game/src/simulation/manager.ts';
import { LEAGUES, squadPlanningConfig, SQUAD_GROUPS, type SquadGroup } from '@fm/config';

const seasons = Number(process.argv[2] ?? 10);
const seed = process.argv[3] ?? 'manager';
const only = process.argv[4]?.split(',');

type Kind = SkillCategory | 'balanced' | 'passive' | 'bad';
const KINDS: Kind[] = [...SKILL_CATEGORIES, 'balanced', 'passive', 'bad'];

interface Result { kind: Kind; seasons: number; sacked: number; unemployedDays: number; titles: number; promotions: number; relegations: number; bestTier: number; finalTier: number; level: number; points: number[]; squads: number[]; error?: string }

function play(kind: Kind): Result {
  const career = { seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'tactician', experience: 'assistant' } } as const;
  const db = openNodeDatabase();
  const session = new GameSession(createSave(db, loadMigrations(), { saveId: `m-${kind}`, name: kind, createdAt: '2026-01-01T00:00:00Z', career }), db);
  const ctx = session.sim;
  const result: Result = { kind, seasons: 0, sacked: 0, unemployedDays: 0, titles: 0, promotions: 0, relegations: 0, bestTier: 9, finalTier: 9, level: 1, points: [], squads: [] };
  let round = 0;
  let lastClub = ctx.userClubId;
  let lastTier = ctx.leagueOf(lastClub)?.tier ?? 9;
  const end = `${2026 + seasons}-07-01`;
  while (session.date < end) {
    const day = session.date;
    // Wöchentlich (Montag): Skillpunkte, Verträge, Stellensuche
    if (new Date(`${day}T00:00:00Z`).getUTCDay() === 1) {
      if (kind !== 'passive' && kind !== 'bad') spendSkills(ctx, kind, () => round++);
      if (ctx.userClubId !== 0 && kind !== 'passive') { renewExpiring(ctx); fillSquad(ctx); }
      if (ctx.userClubId === 0) searchJob(ctx);
      else if (kind === 'bad') worstLineup(ctx);
    }
    if (day.slice(5) === '06-29' && ctx.userClubId !== 0) {
      const league = ctx.leagueOf(ctx.userClubId);
      const mine = league ? standingOf(ctx, LEAGUES.find((l) => l.key === league.key)!).find((r) => r.clubId === ctx.userClubId) : undefined;
      if (mine) { result.points.push(mine.position); if (mine.position === 1) result.titles += 1; }
    }
    if (day.slice(5) === '06-29' && ctx.userClubId !== 0) result.squads.push((ctx.store.squad.get(ctx.userClubId) ?? []).length);
    const before = ctx.userClubId;
    const { stop } = session.advance(1);
    if (stop?.type === 'match') {
      if (kind === 'bad') worstLineup(ctx);
      session.quickMatch();
    }
    if (stop?.type === 'job') { try { acceptOffer(ctx, stop.offerId); } catch { /* verfallen */ } }
    if (ctx.userClubId === 0) result.unemployedDays += 1;
    if (before !== 0 && ctx.userClubId === 0) result.sacked += 1;
    if (day.slice(5) === '06-30') result.seasons += 1;
    if (ctx.userClubId !== 0) {
      const tier = ctx.leagueOf(ctx.userClubId)?.tier ?? 9;
      if (ctx.userClubId === lastClub && day.slice(5) === '07-01') {
        if (tier < lastTier) result.promotions += 1;
        if (tier > lastTier) result.relegations += 1;
      }
      if (day.slice(5) === '07-01') lastTier = tier;
      lastClub = ctx.userClubId;
      result.bestTier = Math.min(result.bestTier, tier);
      result.finalTier = tier;
    }
  }
  result.level = skillView(ctx).level;
  const problems = checkWorld(ctx.store.world, session.date);
  if (problems.length > 0) result.error = `checkWorld: ${problems.slice(0, 2).join(' | ')}`;
  return result;
}

function spendSkills(ctx: GameSession['sim'], kind: Kind, next: () => number): void {
  for (let guard = 0; guard < 8; guard++) {
    const view = skillView(ctx);
    if (view.points <= 0) return;
    const wanted: SkillCategory = kind === 'balanced' ? SKILL_CATEGORIES[next() % SKILL_CATEGORIES.length]! : (kind as SkillCategory);
    const cat = view.categories.find((c) => c.category === wanted)!;
    const stage = cat.stages.find((s) => !s.unlocked);
    if (!stage) { if (kind !== 'balanced') return; continue; }
    try { unlockSkill(ctx, wanted, stage.stage); } catch { return; }
  }
}

function renewExpiring(ctx: GameSession['sim']): void {
  const limit = new Date(`${ctx.date}T00:00:00Z`); limit.setUTCMonth(limit.getUTCMonth() + 8);
  for (const c of [...(ctx.store.squad.get(ctx.userClubId) ?? [])]) {
    if (c.endDate > limit.toISOString().slice(0, 10)) continue;
    try {
      const terms = renewalView(ctx, c.playerId).suggested;
      if (checkRenewal(ctx, c.playerId, terms).kind === 'accepted') renewContract(ctx, c.playerId, terms);
    } catch { /* Lohnbudget voll oder nicht möglich: überspringen */ }
  }
}

/** Kaderpflege wie ein umsichtiger Mensch: Im offenen Fenster fehlende Positionsgruppen mit den besten Vereinslosen füllen. */
function fillSquad(ctx: GameSession['sim']): void {
  if (!windowOpen(ctx.date)) return;
  const club = ctx.userClubId;
  const squad = ctx.store.squad.get(club) ?? [];
  if (squad.length >= 24 || openOffers(ctx).filter((o) => o.buyingClubId === club).length >= 3) return;
  const counts = groupCounts(ctx, club);
  const needs = (Object.keys(squadPlanningConfig.targets) as SquadGroup[]).map((g) => ({ g, gap: squadPlanningConfig.targets[g] - counts[g] })).filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap);
  const manager = userManager(ctx)!;
  for (const need of needs.slice(0, 2)) {
    const pool = SQUAD_GROUPS[need.g] as readonly string[];
    const { rows } = marketSearch(ctx, manager.managerId, { contract: 'free', sort: 'overall', limit: 40 });
    const pick = rows.filter((r) => pool.includes(r.position) && r.availability === 'free').at(0);
    if (!pick) continue;
    try {
      const offer = makeOffer(ctx, club, pick.playerId, 0, 'free');
      submitTerms(ctx, offer.offerId, standardTerms(ctx, pick.playerId, club));
    } catch { /* Budget, Limit oder Fenster: später nochmals */ }
  }
  void financeOf;
}

function searchJob(ctx: GameSession['sim']): void {
  const open = ctx.store.world.job_offer.filter((o) => o.status === 'open').sort((a, b) => b.weeklySalary - a.weeklySalary)[0];
  if (open) { try { acceptOffer(ctx, open.jobOfferId); return; } catch { /* verfallen */ } }
  const vacancies = vacantClubs(ctx).sort((a, b) => ctx.store.club.get(b)!.reputation - ctx.store.club.get(a)!.reputation);
  for (const id of vacancies.slice(0, 3)) { try { apply(ctx, id); } catch { /* Bewerbungslimit */ } }
}

/** Der absichtlich schlechte Manager: stellt jede Woche die elf schwächsten Spieler auf, die Besten sitzen draussen. */
const badErrors = new Set<string>();
function worstLineup(ctx: GameSession['sim']): void {
  const squad = (ctx.store.squad.get(ctx.userClubId) ?? []).map((c) => c.playerId).filter((id) => !ctx.injuries.has(id));
  const sorted = squad.sort((x, y) => matchPlayer(ctx, x).overall - matchPlayer(ctx, y).overall);
  if (sorted.length < 11) return;
  try { setLineup(ctx, sorted.slice(0, 11), sorted.slice(11, 18)); } catch (e) { badErrors.add(String(e)); }
}

const kinds = KINDS.filter((k) => !only || only.includes(k));
const results: Result[] = [];
for (const kind of kinds) {
  const t = Date.now();
  try { results.push(play(kind)); } catch (e) { results.push({ kind, seasons: 0, sacked: 0, unemployedDays: 0, titles: 0, promotions: 0, relegations: 0, bestTier: 9, finalTier: 9, level: 0, points: [], squads: [], error: String(e instanceof Error ? e.stack : e).slice(0, 400) }); }
  const r = results.at(-1)!;
  console.log(`${kind.padEnd(11)} ${((Date.now() - t) / 1000).toFixed(0)} s  Saisons ${r.seasons}  Entlassen ${r.sacked}  ohne Verein ${r.unemployedDays} Tage  Titel ${r.titles}  Auf ${r.promotions}/Ab ${r.relegations}  bestes Niveau ${r.bestTier}  Ende Niveau ${r.finalTier}  Level ${r.level}  Plätze ${r.points.join(',')}  Kader ${r.squads.join(',')}${r.error ? `  FEHLER ${r.error}` : ''}`);
}
const warnings: string[] = [];
for (const r of results) if (r.error) warnings.push(`${r.kind}: ${r.error}`);
const skilled = results.filter((r) => SKILL_CATEGORIES.includes(r.kind as SkillCategory));
if (skilled.length > 0) {
  const titles = skilled.map((r) => r.titles);
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const avgPlace = skilled.map((r) => mean(r.points));
  console.log(`Spezialisierungen: Titel ${titles.join('/')}, mittlerer Rang ${avgPlace.map((x) => x.toFixed(1)).join('/')}`);
}
console.log(warnings.length === 0 ? 'Keine Warnungen.' : `${warnings.length} Warnungen.`);
for (const w of warnings) console.log(`  ! ${w}`);
if (badErrors.size > 0) console.log(`  ! Aufstellung des schlechten Managers: ${[...badErrors].join('; ')}`);
