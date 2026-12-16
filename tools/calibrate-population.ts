/**
 * Grobes Populationsmodell: prüft, ob Jugend, Entwicklung, Alterung und Rücktritte über Jahrzehnte
 * im Gleichgewicht bleiben und aus welchen Ländern die Talente kommen. Vereinfacht auf drei Attributgruppen pro Spieler, ohne Transfers und Finanzen.
 * Aufruf: npm run calibrate:population [-- bible]   («bible» = Potenzialverteilung aus Bible 4.3)
 */
import { COUNTRIES, gameBalanceConfig as cfg, LEAGUES, type AttributeGroup } from '@fm/config';
import { createRng, pickWeighted, seasonalChange, selectMarketYouth, talentGroups, type Rng, type TalentGroup } from '@fm/engine';

type Group = Exclude<AttributeGroup, 'goalkeeping'>;
const GROUP_WEIGHT: Record<Group, number> = { technical: 0.45, mental: 0.2, physical: 0.35 };
const GROUPS = Object.keys(GROUP_WEIGHT) as Group[];
const SQUAD = 24;
const YEARS = 60;

interface P { age: number; potential: number; values: Record<Group, number>; limits: Record<Group, number>; env: number; overall: number; share: number; nation: string; origin: TalentGroup['origin'] }

const bible = process.argv.includes('bible');
const bibleShare = { average: 40, solid: 28, aboveAverage: 18, veryTalented: 9, exceptional: 4, generational: 1 };
const groups = talentGroups();
const groupWeights = new Map<TalentGroup, number>(groups.map((g) => [g, g.players]));

const normal = (rng: Rng): number => rng.normal();
const overallOf = (p: P): number => GROUPS.reduce((sum, g) => sum + p.values[g] * GROUP_WEIGHT[g], 0);

function youth(rng: Rng): P {
  const group = pickWeighted(groupWeights, rng);
  const shares = bible ? bibleShare : group.shares;
  let roll = rng.next() * 100;
  const cls = cfg.player.potentialClasses.find((c) => (roll -= shares[c.key]) < 0) ?? cfg.player.potentialClasses[0];
  const potential = rng.int(cls.min, cls.max);
  const start = cfg.world.youthStart.base + potential * cfg.world.youthStart.perPotential + normal(rng) * cfg.world.youthStart.spread;
  const offsets = GROUPS.map(() => normal(rng) * 3);
  const mean = GROUPS.reduce((sum, g, i) => sum + offsets[i]! * GROUP_WEIGHT[g], 0);
  const values = {} as P['values'];
  const limits = {} as P['limits'];
  GROUPS.forEach((g, i) => {
    limits[g] = Math.min(100, potential + offsets[i]! - mean);
    values[g] = Math.min(limits[g], start + offsets[i]! - mean);
  });
  const p: P = { age: cfg.development.youthIntakeAge, potential, values, limits, env: Math.min(1.35, Math.max(0.65, 1 + normal(rng) * 0.15)), overall: 0, share: 0.3, nation: group.nation.name, origin: group.origin };
  p.overall = overallOf(p);
  return p;
}

const tiers = new Map<number, number>();
for (const league of LEAGUES) tiers.set(league.tier, (tiers.get(league.tier) ?? 0) + league.clubs);
tiers.set(5, COUNTRIES.length * cfg.competition.reserveClubsPerCountry);
const clubs = [...tiers.values()].reduce((a, b) => a + b, 0);
const proSlots = clubs * SQUAD + cfg.player.extraPool.freeAgentsAtStart;
/** Akademien (mittlere Stufe 3-4) plus Auslandstalente. */
const intake = Math.round(groups.reduce((sum, g) => sum + g.players, 0));

function run(seed: string) {
  const rng = createRng(seed, 'population');
  let pros: P[] = [];
  let academy: P[] = [];
  const rows: string[] = [];
  const finals: { tier: number[]; ninety: number; pot90: number; pot95: number; age: number; needed: number; released: number; market: number; marketGood: number; marketGreat: number; marketElite: number }[] = [];
  for (let year = 0; year < YEARS; year++) {
    for (let i = 0; i < intake; i++) academy.push(youth(rng));
    for (const p of [...pros, ...academy]) {
      for (const g of GROUPS) {
        p.values[g] += seasonalChange({ age: p.age, group: g, value: p.values[g], limit: p.limits[g], training: p.env, playingTimeShare: p.share, morale: 1, professionalism: 1 });
        p.values[g] = Math.max(1, p.values[g]);
      }
      p.age += 1;
      p.overall = overallOf(p);
    }
    const before = pros.length;
    pros = pros.filter((p) => !rng.chance(cfg.development.retirement.find((b) => p.age <= b.maxAge)!.probability));
    const retired = before - pros.length;
    const graduates = academy.filter((p) => p.age >= cfg.development.youthDecisionAge);
    academy = academy.filter((p) => p.age < cfg.development.youthDecisionAge);
    // Vereine behalten, wer heute gut ist oder als jung und entwicklungsfähig gilt (mit Schätzfehler).
    const score = (p: P): number => p.overall + Math.max(0, 24 - p.age) * 0.12 * (p.potential - p.overall) + normal(rng) * 3;
    const ranked = [...pros, ...graduates].map((p) => ({ p, s: score(p) })).sort((a, b) => b.s - a.s);
    pros = ranked.slice(0, proSlots).map((r) => r.p);
    const kept = new Set(pros);
    const released = graduates.filter((p) => p.origin === 'abroad' || !kept.has(p));
    const market = selectMarketYouth(released.map((p, playerId) => ({ playerId, overall: p.overall, origin: p.origin })), createRng(seed, 'market', year));
    const marketPlayers = market.playerIds.map((id) => released[id]!);

    // Nach Stärke (mit Streuung) auf die Stufen verteilen, Spielzeit nach Rang im Kader.
    const order = pros.map((p) => ({ p, s: p.overall + normal(rng) * 3 })).sort((a, b) => b.s - a.s).map((r) => r.p);
    let index = 0;
    const averages: number[] = [];
    for (const [, count] of [...tiers].sort((a, b) => a[0] - b[0])) {
      const group = order.slice(index, index + count * SQUAD);
      index += count * SQUAD;
      averages.push(group.reduce((s, p) => s + p.overall, 0) / Math.max(1, group.length));
      for (const p of group) p.share = [0.95, 0.75, 0.5, 0.3, 0.12, 0.03][Math.floor(rng.next() * 6)]!;
    }
    for (const p of order.slice(index)) p.share = 0;
    const stat = {
      tier: averages,
      ninety: pros.filter((p) => p.overall >= 89.5).length,
      pot90: pros.filter((p) => p.potential >= 90).length,
      pot95: pros.filter((p) => p.potential >= 95).length,
      age: pros.reduce((s, p) => s + p.age, 0) / pros.length,
      needed: retired,
      released: graduates.filter((p) => !kept.has(p)).length,
      market: marketPlayers.length,
      marketGood: marketPlayers.filter((p) => p.potential >= 61).length,
      marketElite: marketPlayers.filter((p) => p.potential >= 81).length,
      marketGreat: marketPlayers.filter((p) => p.potential >= 71).length,
    };
    if (year >= 30) finals.push(stat);
    if (year % 10 === 9) rows.push(`Jahr ${String(year + 1).padStart(2)}  Profis ${pros.length}  Ø OVR je Stufe ${averages.map((a) => a.toFixed(1)).join(' / ')}  90+: ${stat.ninety}  Potenzial 90+: ${stat.pot90}`);
  }
  return { finals, rows, pros };
}

const results = ['alpha', 'beta', 'gamma'].map(run);
console.log(results[0]!.rows.join('\n'));
const all = results.flatMap((r) => r.finals);
const avg = (f: (s: (typeof all)[number]) => number): number => all.reduce((s, x) => s + f(x), 0) / all.length;
console.log(`\nMittel Jahre 31-${YEARS}, 3 Seeds, ${clubs} Vereine, ${proSlots} Profis, ${intake} Jugendspieler pro Saison`);
console.log('Ø OVR je Stufe:', [0, 1, 2, 3, 4].map((i) => avg((s) => s.tier[i]!).toFixed(1)).join(' / '), ' Ziel:', Object.values(cfg.player.tierAverageOverall).join(' / '));
console.log('Schwankung Stufe 1:', Math.min(...all.map((s) => s.tier[0]!)).toFixed(1), '-', Math.max(...all.map((s) => s.tier[0]!)).toFixed(1));
console.log('Spieler mit OVR 90+:', avg((s) => s.ninety).toFixed(1), ' Maximum:', Math.max(...all.map((s) => s.ninety)));
console.log('Profis mit Potenzial 90+:', avg((s) => s.pot90).toFixed(0), ' davon 95+:', avg((s) => s.pot95).toFixed(1));
console.log('Ø Alter:', avg((s) => s.age).toFixed(1), ' Rücktritte pro Saison:', avg((s) => s.needed).toFixed(0));
console.log('18-Jährige ohne Profivertrag pro Saison:', avg((s) => s.released).toFixed(0), ' Minimum:', Math.min(...all.map((s) => s.released)));
console.log('Davon neu auf dem Markt:', avg((s) => s.market).toFixed(0), ' Minimum:', Math.min(...all.map((s) => s.market)), ' mit Potenzial 61+:', avg((s) => s.marketGood).toFixed(1), ' mit 71+:', avg((s) => s.marketGreat).toFixed(1), ' mit 81+:', avg((s) => s.marketElite).toFixed(2));
const pros = results.flatMap((r) => r.pros);
console.log('Alter der Profis in %:', cfg.player.ageDistribution.map((b) => `${b.min}-${b.max}: ${((100 * pros.filter((p) => p.age >= b.min && p.age <= b.max).length) / pros.length).toFixed(0)} (Ziel ${b.share})`).join(', '));
console.log('Potenzialklassen der Profis in %:', cfg.player.potentialClasses.map((c) => `${c.label} ${((100 * pros.filter((p) => p.potential >= c.min && p.potential <= c.max).length) / pros.length).toFixed(1)}`).join(', '));
const byAge = [18, 20, 22, 24, 26, 28, 30, 32, 34, 36].map((a) => { const g = pros.filter((p) => p.age === a); return `${a}: ${(g.reduce((s, p) => s + p.overall, 0) / g.length).toFixed(0)}`; });
console.log('Ø OVR nach Alter:', byAge.join('  '));

const perDecade = new Map<string, { top: number; elite: number }>();
for (const g of groups) {
  const row = perDecade.get(g.nation.name) ?? { top: 0, elite: 0 };
  const elite = g.shares.exceptional + g.shares.generational;
  row.elite += (g.players * 10 * elite) / 100;
  row.top += (g.players * 10 * (elite + g.shares.veryTalented)) / 100;
  perDecade.set(g.nation.name, row);
}
if (!bible) {
  console.log('\nErwartete neue Talente pro zehn Saisons (Potenzial 81+ / davon 90+):');
  for (const [name, row] of [...perDecade].sort((a, b) => b[1].top - a[1].top).slice(0, 24)) console.log(`  ${name.padEnd(16)} ${row.top.toFixed(1).padStart(6)} / ${row.elite.toFixed(1)}`);
  const stars = pros.filter((p) => p.overall >= 80);
  const count = new Map<string, number>();
  for (const p of stars) count.set(p.nation, (count.get(p.nation) ?? 0) + 1);
  console.log(`Spieler mit OVR 80+ am Ende: ${[...count].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, c]) => `${n} ${((100 * c) / stars.length).toFixed(0)} %`).join(', ')}`);
}
