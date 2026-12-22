/** Zeigt Kennzahlen einer erzeugten Welt. Aufruf: npm run inspect:world [-- seed] */
import { COUNTRIES, COUNTRY_START, playerConfig } from '@fm/config';
import { generateWorld, leaguesOf, WORLD_TABLES } from '@fm/engine';

const seed = process.argv[2] ?? 'demo';
const started = performance.now();
const world = generateWorld(seed);
console.log(`Seed «${seed}», erzeugt in ${(performance.now() - started).toFixed(0)} ms`);
console.log(WORLD_TABLES.filter((t) => world[t].length > 0).map((t) => `${t} ${world[t].length}`).join(', '), '\n');

const state = new Map(world.player_state.map((s) => [s.playerId, s]));
const potential = new Map(world.player_potential.map((p) => [p.playerId, p.hiddenPotential]));
const player = new Map(world.player.map((p) => [p.playerId, p]));
const country = new Map(world.country.map((c) => [c.countryId, c]));
const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;
const year = 2026;
const age = (id: number): number => { const b = player.get(id)!.dateOfBirth; return year - Number(b.slice(0, 4)) - (b.slice(5) > '07-01' ? 1 : 0); };

for (const key of COUNTRIES) {
  for (const league of [...leaguesOf(key), null]) {
    const row = league ? world.league.find((l) => l.key === league.key)! : null;
    const countryId = world.country.find((c) => c.key === key)!.countryId;
    const clubs = world.club.filter((c) => c.countryId === countryId && c.leagueId === (row?.leagueId ?? null));
    const ids = new Set(clubs.map((c) => c.clubId));
    const contracts = world.contract.filter((c) => ids.has(c.clubId));
    const perClub = clubs.map((c) => mean(contracts.filter((x) => x.clubId === c.clubId).map((x) => state.get(x.playerId)!.overall)));
    const target = league ? COUNTRY_START[key].leagues[league.tier - 1]!.overall : COUNTRY_START[key].reserve.overall;
    const wages = mean(clubs.map((c) => contracts.filter((x) => x.clubId === c.clubId).reduce((s, x) => s + x.weeklySalary, 0)));
    const best = Math.max(...contracts.map((x) => state.get(x.playerId)!.overall));
    console.log(`${(row?.name ?? 'Reserve').padEnd(14)} ${key.padEnd(12)} ${String(clubs.length).padStart(2)} Vereine  Ø ${mean(perClub).toFixed(1)} (Ziel ${target})  ${Math.min(...perClub).toFixed(0)}-${Math.max(...perClub).toFixed(0)}  bester ${best}  Lohnsumme/Woche ${Math.round(wages).toLocaleString('de-CH')}`);
  }
}
const pros = world.contract.map((c) => c.playerId);
const share = (n: number, of: number): string => `${((100 * n) / of).toFixed(1)} %`;
console.log('\nAlter:', playerConfig.ageDistribution.map((b) => `${b.min}-${b.max} ${share(pros.filter((p) => age(p) >= b.min && age(p) <= b.max).length, pros.length)} (Ziel ${b.share})`).join(', '));
console.log('Potenzial der Profis:', playerConfig.potentialClasses.map((c) => `${c.label} ${share(pros.filter((p) => potential.get(p)! >= c.min && potential.get(p)! <= c.max).length, pros.length)}`).join(', '));
console.log('Profis mit Potenzial 90+:', pros.filter((p) => potential.get(p)! >= 90).length, ' mit Overall 80+:', pros.filter((p) => state.get(p)!.overall >= 80).length, ' 90+:', pros.filter((p) => state.get(p)!.overall >= 90).length);
console.log('Potenzial 81+ nach Alter:', [17, 18, 19, 20, 21, 22, 24, 26, 28, 30].map((a) => { const g = pros.filter((p) => age(p) === a); return `${a}: ${g.filter((p) => potential.get(p)! >= 81).length}/${g.length}`; }).join('  '));
const top = new Map<string, number>();
const stars = world.player.filter((p) => potential.get(p.playerId)! >= 85);
for (const p of stars) { const n = country.get(p.nationalityId)!.name; top.set(n, (top.get(n) ?? 0) + 1); }
console.log(`Alle mit Potenzial 85+ (${stars.length}):`, [...top].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, c]) => `${n} ${c}`).join(', '));
const market = world.market_youth.map((m) => m.playerId);
console.log(`Neue 18-Jährige: ${market.length}, Overall ${Math.min(...market.map((p) => state.get(p)!.overall))}-${Math.max(...market.map((p) => state.get(p)!.overall))}, Potenzial 61+: ${market.filter((p) => potential.get(p)! >= 61).length}`);
console.log('\nBeispielvereine:', world.club.filter((_, i) => i % 13 === 0).map((c) => `${c.name} (${c.shortName})`).join(', '));
console.log('\nBeispielspieler:', world.player.filter((_, i) => i % 431 === 0).map((p) => `${p.firstName} ${p.lastName} ${country.get(p.nationalityId)!.code}`).join(', '));
