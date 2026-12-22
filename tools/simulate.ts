/**
 * Langzeitlauf mit Bericht und Warnungen (T-24, T-35, T-36, T-40 bis T-49).
 * Aufruf: npm run simulate -- [Saisons] [Seed] [--save]
 */
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COUNTRIES, COUNTRY_START, LEAGUES, NATIONS } from '@fm/config';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { generateWorld, leaguesOf, mean, talentGroups } from '@fm/engine';
import { ageOn, checkSeason, checkWorld, createSave, simulatorFor, Simulator } from '@fm/game';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const seasons = Number(args[0] ?? 30);
const seed = args[1] ?? 'langzeit';
const withFile = process.argv.includes('--save');
const warnings: string[] = [];
const warn = (text: string): void => { warnings.push(text); console.log(`  ! ${text}`); };

const directory = withFile ? mkdtempSync(join(tmpdir(), 'fm-')) : null;
const db = directory ? openNodeDatabase(join(directory, 'save.sqlite')) : null;
let simulator: Simulator;
if (db) {
  const career = { seed, leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'talentScout', experience: 'assistant' } } as const;
  simulator = simulatorFor(createSave(db, loadMigrations(), { saveId: 's', name: 'Langzeit', createdAt: '2026-01-01T00:00:00Z', career }));
} else simulator = new Simulator({ world: generateWorld(seed), seed, gameDate: '2026-07-01', clubId: 0 });

const { world } = simulator;
const startPros = world.contract.length;
let startRivalries = 0;
let lastSacked = 0;
const sackedHistory: number[] = [];
const champions = new Map<string, Set<number>>();
const talents = new Map<string, number>();
let lowerCupWinners = 0;
let cups = 0;
let slowest = 0;
let goalsTotal = 0;
let matchesTotal = 0;
const eliteHistory: number[] = [];
const rescueHistory: number[] = [];
const marketLog: string[] = [];
const coefficientLeaders: string[] = [];
const tierSums = new Map<string, number[]>();
const nationKey = new Map(world.country.map((c) => [c.countryId, c.key]));

for (let i = 0; i < seasons; i++) {
  const year = 2026 + i;
  const started = performance.now();
  let saving = 0;
  const save = (): void => { const t = performance.now(); if (db) simulator.save(db); else simulator.discardChanges(); saving += performance.now() - t; };
  const injured: number[] = [];
  const tierBefore = new Map(world.club.map((c) => [c.clubId, c.leagueId === null ? 99 : LEAGUES[c.leagueId - 1]!.tier]));
  simulator.advanceUntil(`${year + 1}-06-30`, ({ date }) => {
    save();
    if (date.endsWith('-15') && date.slice(5) > '09' || date.slice(5) < '05-20' && date.endsWith('-15')) injured.push(simulator.context.injuries.size / 264);
  });
  for (const p of checkSeason(world, year)) warn(`${year}: ${p}`);

  // Markt und Finanzen der Saison, bevor der Saisonwechsel die Zeilen aus dem Speicher nimmt.
  const moves = new Map<string, number>();
  let fees = 0;
  for (const t of world.transfer) { moves.set(t.type, (moves.get(t.type) ?? 0) + 1); if (t.type === 'permanent') fees += t.fee; }
  const rescues = new Set(world.finance_entry.filter((e) => e.type === 'investor' && e.seasonId === year).map((e) => e.clubId)).size;
  const statuses = new Map<string, number>();
  for (const f of world.club_finance) statuses.set(f.status, (statuses.get(f.status) ?? 0) + 1);
  const squadSizes = [...simulator.context.store.squad.values()].map((q) => q.length);
  const bought = moves.get('permanent') ?? 0;
  marketLog.push(`   Markt: ${bought} Käufe (Σ ${(fees / 1e6).toFixed(0)} Mio.), ${moves.get('pre_contract') ?? 0} Vorverträge, ${moves.get('free') ?? 0} ablösefrei, ${moves.get('contract_termination') ?? 0} Entlassungen, ${moves.get('loan') ?? 0} Leihen; Rettungen ${rescues}; Kader ${Math.min(...squadSizes)}–${Math.max(...squadSizes)}; Finanzlage ${[...statuses].map(([k, v]) => `${k} ${v}`).join(', ')}`);
  if (i >= 1 && bought < 20) warn(`T-86 ${year}: nur ${bought} Käufe auf dem Transfermarkt`);
  if (i >= 1 && (moves.get('loan') ?? 0) < 10) warn(`T-95 ${year}: nur ${moves.get('loan') ?? 0} Leihen`);
  const leagueClubs = world.club.filter((c) => c.leagueId !== null).length;
  const sacked = world.manager_tenure.filter((t) => t.endReason === 'sacked' && t.endDate !== null && t.endDate > `${year}-06-30`.replace(String(year), String(year - 1)) && t.endDate <= `${year + 1}-06-30`).length;
  const vacant = world.club.filter((c) => c.leagueId !== null && !world.manager_tenure.some((t) => t.clubId === c.clubId && t.endDate === null)).length;
  const jobless = world.manager.filter((m) => m.isUser !== 1 && m.careerStatus === 'unemployed').length;
  lastSacked = sacked;
  marketLog.push(`   Trainer: ${sacked} Entlassungen von ${leagueClubs} Vereinen, ${vacant} Stellen offen, ${jobless} arbeitslose Trainer`);
  if (i >= 1 && sacked > leagueClubs * 0.2) warn(`T-118 ${year}: ${sacked} Trainerentlassungen bei ${leagueClubs} Vereinen`);
  sackedHistory.push(sacked);
  // Einzelne Jahre schwanken stark (Streuung rund 6 bei Mittel 15): Die Untergrenze gilt für den Schnitt von drei Jahren.
  const recentSacked = sackedHistory.slice(-3);
  if (i >= 3 && recentSacked.reduce((a, b) => a + b, 0) / recentSacked.length < leagueClubs * 0.03) warn(`T-118 ${year}: im Schnitt nur ${(recentSacked.reduce((a, b) => a + b, 0) / recentSacked.length).toFixed(1)} Trainerentlassungen in drei Jahren bei ${leagueClubs} Vereinen`);
  if (i >= 1 && vacant > 8) warn(`T-119 ${year}: ${vacant} Stellen sind offen`);
  if (i >= 1 && jobless < 5) warn(`T-119 ${year}: nur ${jobless} arbeitslose Trainer im Markt`);
  const intl = ['diamond_league', 'gold_league'].map((type) => {
    const c = world.competition.find((x) => x.type === type)!;
    const e = world.competition_season.find((x) => x.competitionId === c.competitionId && x.seasonId === year)!;
    if (e.winnerClubId === null) warn(`T-120 ${year}: ${c.name} hat keinen Sieger`);
    return world.club.find((x) => x.clubId === e.winnerClubId)?.countryId;
  });
  const coefficient = world.country.filter((c) => c.hasLeagues === 1).map((c) => ({ key: c.key, last: world.country_coefficient.find((r) => r.countryId === c.countryId && r.seasonId === year - 1)?.points ?? 0, five: world.country_coefficient.filter((r) => r.countryId === c.countryId && r.seasonId >= year - 5 && r.seasonId < year).reduce((a, r) => a + r.points, 0) })).sort((a, b) => b.five - a.five);
  marketLog.push(`   International: Sieger aus ${intl.map((id) => world.country.find((c) => c.countryId === id)?.key).join(' und ')}; Koeffizient (5 Saisons) ${coefficient.map((c) => `${c.key} ${c.five.toFixed(0)} (${c.last.toFixed(1)})`).join(', ')}`);
  coefficientLeaders.push(coefficient[0]!.key);
  if (i >= 1) for (const c of coefficient) if (c.last < 1 || c.last > 45) warn(`T-121 ${year - 1}: Koeffizient ${c.key} ${c.last} liegt ausserhalb von 1 bis 45`);
  // 7B: Rivalitäten und Ereignisse
  const rivalries = world.club_rivalry;
  if (rivalries.some((r) => r.clubAId >= r.clubBId || r.intensity < 10 || r.intensity > 100)) warn(`T-142 ${year}: Rivalität ausserhalb der Grenzen`);
  if (i === 0) startRivalries = rivalries.length;
  else if (rivalries.length < startRivalries * 0.5 || rivalries.length > startRivalries * 2) warn(`T-142 ${year}: ${rivalries.length} Rivalitäten, am Anfang ${startRivalries}`);
  const derbies = rivalries.filter((r) => r.intensity >= 40).length;
  if (derbies < 4) warn(`T-142 ${year}: nur ${derbies} Derbys in der Welt`);
  if (withFile) {
    const mine = world.event.filter((e) => e.createdOn >= `${year}-07-01` && e.createdOn < `${year + 1}-07-01` && e.clubId === simulator.context.userClubId);
    const interviews = mine.filter((e) => e.type === 'media').length;
    const rare = mine.filter((e) => e.type === 'rare').length;
    marketLog.push(`   Ereignisse: ${mine.length} (Interviews ${interviews}, selten ${rare}, Arten ${new Set(mine.map((e) => e.dedupeKey.split(':')[0])).size})`);
    if (simulator.context.userClubId !== 0) {
      if (mine.length < 40 || mine.length > 200) warn(`T-143 ${year}: ${mine.length} Ereignisse im Jahr`);
      if (interviews < 6 || interviews > 40) warn(`T-143 ${year}: ${interviews} Interviews im Jahr`);
      if (rare > 8) warn(`T-143 ${year}: ${rare} seltene Ereignisse im Jahr`);
      if (world.event.filter((e) => e.status === 'open').length > 8) warn(`T-143 ${year}: mehr als 8 offene Ereignisse`);
    }
  }
  // 7C: Einrichtungen und Ziele
  const levels = world.club_facility.map((f) => f.level);
  const meanLevel = levels.reduce((x, y) => x + y, 0) / levels.length;
  if (meanLevel < 2 || meanLevel > 7) warn(`T-151 ${year}: mittlere Stufe der Einrichtungen ${meanLevel.toFixed(2)}`);
  if (i >= 1 && levels.filter((l) => l >= 10).length > levels.length * 0.15) warn(`T-151 ${year}: zu viele Einrichtungen auf Stufe 10`);
  const withGoal = new Set(world.player_career_goal.filter((g) => g.status === 'active').map((g) => g.playerId));
  const without = world.contract.filter((c) => c.status === 'active' && !withGoal.has(c.playerId)).length;
  if (without > world.contract.length * 0.08) warn(`T-152 ${year}: ${without} Profis ohne Karriereziel`);
  marketLog.push(`   Einrichtungen Ø ${meanLevel.toFixed(2)}, Ziele erreicht ${world.player_career_goal.filter((g) => g.status === 'reached').length}, ohne Ziel ${without}`);
  if (rescues > world.club.length * 0.06) warn(`T-87 ${year}: ${rescues} Vereine mussten gerettet werden`);
  if (i >= 5 && (statuses.get('veryStable') ?? 0) < world.club.length * 0.1) warn(`T-88 ${year}: kaum Vereine mit sehr stabilen Finanzen`);
  rescueHistory.push(rescues);

  const stateOf = simulator.context.store.state;
  const averages = new Map<string, number>();
  for (const key of COUNTRIES) {
    const countryId = world.country.find((c) => c.key === key)!.countryId;
    for (const league of [...leaguesOf(key), null]) {
      const clubs = world.club.filter((c) => c.countryId === countryId && c.leagueId === (league ? LEAGUES.indexOf(league) + 1 : null));
      const value = mean(clubs.flatMap((c) => simulator.context.store.squad.get(c.clubId)!.map((p) => stateOf.get(p.playerId)!.overall)));
      const name = league?.key ?? `${key}-R`;
      averages.set(name, value);
      tierSums.set(name, [...(tierSums.get(name) ?? []), value]);
    }
  }
  const pros = world.contract.filter((c) => c.status === 'active').map((c) => c.playerId);
  const elite = pros.filter((id) => stateOf.get(id)!.overall >= 90).length;
  const best = Math.max(...pros.map((id) => stateOf.get(id)!.overall));
  const ages = pros.map((id) => ageOn(simulator.context.store.player.get(id)!.dateOfBirth, `${year + 1}-06-30`));
  const played = world.match.filter((m) => m.status === 'played');
  const leagueStages = new Set(world.competition_stage.filter((s) => s.type === 'table').map((s) => s.stageId));
  const league = played.filter((m) => leagueStages.has(m.stageId));
  const goals = mean(league.map((m) => m.homeGoals! + m.awayGoals!));
  const share = (test: (d: number) => boolean): string => ((100 * league.filter((m) => test(m.homeGoals! - m.awayGoals!)).length) / league.length).toFixed(0);
  goalsTotal += goals * league.length;
  matchesTotal += league.length;
  const topScorer = Math.max(...world.player_season_stats.map((s) => s.goals));
  const spread: string[] = [];

  const report = simulator.advanceDay();
  save();
  if (!report.seasonEnded) throw new Error('Saisonende verpasst');
  for (const p of checkWorld(world, simulator.date)) warn(`${year + 1}: ${p}`);

  const entries = world.competition_season.filter((s) => s.seasonId === year);
  for (const entry of entries) {
    const c = world.competition.find((x) => x.competitionId === entry.competitionId)!;
    if (c.type === 'league') {
      champions.set(c.key, (champions.get(c.key) ?? new Set()).add(entry.winnerClubId!));
      const table = world.final_standing.filter((f) => f.competitionSeasonId === entry.competitionSeasonId).sort((a, b) => a.position - b.position);
      if (c.key.endsWith('-1')) spread.push(`${table[0]!.points}–${table.at(-1)!.points}`);
    }
    if (c.type === 'domestic_cup') { cups += 1; if (tierBefore.get(entry.winnerClubId!)! > 1) lowerCupWinners += 1; }
  }
  for (const p of world.player) {
    if (!p.generationKey.startsWith(`youth:${year + 1}:`) && !p.generationKey.startsWith(`abroad:${year + 1}:`)) continue;
    if (simulator.context.store.potential.get(p.playerId)!.hiddenPotential >= 81) talents.set(nationKey.get(p.nationalityId)!, (talents.get(nationKey.get(p.nationalityId)!) ?? 0) + 1);
  }
  const seconds = (performance.now() - started) / 1000;
  slowest = Math.max(slowest, seconds);
  const proCount = world.contract.filter((c) => c.status === 'active').length;
  if (Math.abs(proCount / startPros - 1) > 0.05) warn(`${year + 1}: ${proCount} Profis statt ${startPros}`);
  eliteHistory.push(elite);
  if (elite > 25) warn(`T-41 ${year}: ${elite} Spieler mit Overall 90+`);
  if (eliteHistory.length >= 10) { const window = mean(eliteHistory.slice(-10)); if (window > 15) warn(`T-41 ${year}: im Schnitt der letzten zehn Saisons ${window.toFixed(1)} Spieler mit Overall 90+`); }
  for (const value of injured.length > 0 ? [mean(injured)] : []) if (value < 1 || value > 3) warn(`T-35 ${year}: ${value.toFixed(1)} Verletzte pro Kader`);
  if (goals < 2.4 || goals > 3) warn(`T-30 ${year}: ${goals.toFixed(2)} Tore pro Spiel`);
  if (seconds > 60) warn(`T-48 ${year}: ${seconds.toFixed(0)} s`);
  console.log(
    `${year}/${String((year + 1) % 100).padStart(2, '0')} ${seconds.toFixed(1)}s (Speichern ${(saving / 1000).toFixed(1)}s)  Tore ${goals.toFixed(2)}  ${share((d) => d > 0)}/${share((d) => d === 0)}/${share((d) => d < 0)}  Verletzte/Kader ${mean(injured).toFixed(1)}`,
    ` 90+: ${elite} (max ${best})  Alter ${mean(ages).toFixed(1)}  Torschütze ${topScorer}  Punkte ${spread.join(' ')}  Profis ${proCount}  frei ${world.player.filter((p) => p.careerStatus === 'free_agent').length}`,
  );
  console.log(`   Trainer: ${lastSacked} Entlassungen`);
  console.log(marketLog.at(-1));
  console.log(`   Overall ${[...averages].map(([k, v]) => `${k.replace('england', 'E').replace('germany', 'D').replace('switzerland', 'CH').replace('spain', 'ES')} ${v.toFixed(1)}`).join('  ')}`);
}

console.log(`\nBericht nach ${seasons} Saisons, Seed ${seed}`);
console.log(`Tore pro Ligaspiel: ${(goalsTotal / matchesTotal).toFixed(2)}`);
for (const key of COUNTRIES) {
  const start = COUNTRY_START[key];
  for (const league of [...leaguesOf(key), null]) {
    const name = league?.key ?? `${key}-R`;
    const value = mean(tierSums.get(name)!.slice(-10));
    const target = (league ? start.leagues[league.tier - 1]! : start.reserve).overall;
    console.log(`  ${name.padEnd(14)} Ø Overall letzte 10 Saisons ${value.toFixed(1)}, Ziel ${target}${league ? `, ${champions.get(name)!.size} verschiedene Meister` : ''}`);
    if (Math.abs(value - target) > 3) warn(`T-40 ${name}: ${value.toFixed(1)} statt ${target}`);
    if (league && seasons >= 30 && champions.get(name)!.size < 5) warn(`T-45 ${name}: nur ${champions.get(name)!.size} verschiedene Meister`);
  }
}
const eliteMean = mean(eliteHistory.slice(-10));
console.log(`Spieler mit Overall 90+: im Schnitt ${eliteMean.toFixed(1)}, höchstens ${Math.max(...eliteHistory)}`);
if (eliteMean < 1 || eliteMean > 15) warn(`T-41: im Schnitt ${eliteMean.toFixed(1)} Spieler mit Overall 90+`);
if (seasons >= 30 && lowerCupWinners > cups * 0.15) warn(`T-36: ${lowerCupWinners} von ${cups} Pokalsiegern aus unteren Ligen`);
console.log(`Pokalsieger aus unteren Ligen: ${lowerCupWinners} von ${cups}`);
const expected = new Map<string, number>();
for (const g of talentGroups()) expected.set(g.nation.key, (expected.get(g.nation.key) ?? 0) + (g.players * (g.shares.veryTalented + g.shares.exceptional + g.shares.generational) * seasons) / 100);
console.log('Neue Talente mit Potenzial 81+ (erwartet):', [...expected].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${NATIONS.find((n) => n.key === k)!.name} ${talents.get(k) ?? 0} (${v.toFixed(0)})`).join(', '));
console.log(`Rettungen je Saison im Mittel: ${mean(rescueHistory).toFixed(1)} von ${world.club.length} Vereinen`);
console.log(`Langsamste Saison: ${slowest.toFixed(1)} s`);
if (db && directory) {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  const broken = db.all('PRAGMA foreign_key_check').length;
  if (broken > 0) warn(`${broken} ungültige Verweise in der Datei`);
  const megabytes = statSync(join(directory, 'save.sqlite')).size / 1e6;
  console.log(`Spielstand: ${megabytes.toFixed(1)} MB`);
  if (megabytes > 120) warn(`T-47: ${megabytes.toFixed(0)} MB`);
  db.close();
  rmSync(directory, { recursive: true });
}
console.log(`Koeffizientenführer über die Saisons: ${[...new Set(coefficientLeaders)].join(', ')}`);
console.log(warnings.length === 0 ? 'Keine Warnungen.' : `${warnings.length} Warnungen.`);
process.exitCode = warnings.length === 0 ? 0 : 1;
