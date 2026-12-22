import { EVENT_DEFS, eventRules as rules, financeConfig, interviewConfig, type EventDef, type EventEffects } from '@fm/config';
import { drawWeighted, eventCount, mergeEffects, scaleEffects, weightOf, type EventRow, type Features, type PlayerStateRow } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { addDays, weekday, type SimulationContext } from './context.ts';
import { economyOf, financeOf, post } from './finance.ts';
import { awardXp, userManager } from './manager.ts';
import { postMessage, type NewMessage } from './messages.ts';
import { lastDerby, nextDerby, rivalryOf } from './rivalries.ts';
import { standingOf } from './competitions.ts';
import { goalViews } from './goals.ts';
import { windowOpen } from './transfers.ts';
import { LEAGUES } from '@fm/config';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const round1 = (v: number): number => Math.round(v * 10) / 10;
const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const STATUS_STRAIN: Record<string, number> = { veryStable: 0, stable: 0, strained: 1, critical: 2, insolvent: 3 };
const TRAITS: Record<string, string> = {
  traitMoney: 'money_driven', traitAmbitious: 'ambitious', traitDiscipline: 'disciplined', traitProfessional: 'professional', traitEgo: 'egoistic', traitSensitive: 'sensitive', traitLoyal: 'loyal', traitLeader: 'leader',
};
const MESSAGE_CATEGORY: Record<string, NewMessage['category']> = { player: 'players', injury: 'players', media: 'media', club: 'board', finance: 'board', transfer: 'transfers', rivalry: 'media', rare: 'general' };
const DEFS = new Map(EVENT_DEFS.map((d) => [d.key, d]));

/** Wer oder was im Ereignis vorkommt. */
interface Subject { readonly playerIds: readonly number[]; readonly rivalClubId: number | null }

/** Was das Ereignis im Posteingang und im Protokoll festhält. */
interface Stored { readonly fallback: string; readonly subject: Subject; readonly options: readonly { key: string; label: string; effects: EventEffects; risk?: { chance: number; fail: EventEffects; text: string } }[] }

const parse = (e: EventRow): Stored => JSON.parse(e.options) as Stored;
export const defKeyOf = (e: EventRow): string => e.dedupeKey.split(':')[0]!;
const nameOf = (sim: SimulationContext, id: number): string => { const p = sim.store.player.get(id); return p ? `${p.firstName} ${p.lastName}` : 'Unbekannt'; };

const finances = (sim: SimulationContext, clubId: number): number => financeConfig.leagues[economyOf(sim, clubId).leagueKey]!.revenue;

// ───────── Lage ─────────

interface ClubFacts { readonly f: Record<string, number>; readonly derbyRival: number | null; readonly lastRival: number | null }

function clubFacts(sim: SimulationContext, clubId: number): ClubFacts {
  const { store } = sim;
  const club = store.club.get(clubId)!;
  const season = store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === sim.seasonId);
  const squad = store.squad.get(clubId) ?? [];
  const f: Record<string, number> = {};
  f.month = Number(sim.date.slice(5, 7));
  f.fans = season?.fanConfidence ?? 50;
  f.board = season?.boardConfidence ?? 50;
  f.boardLow = Math.max(0, 50 - f.board);
  f.fanLow = Math.max(0, 48 - f.fans);
  f.finStrain = STATUS_STRAIN[financeOf(sim, clubId).status] ?? 0;
  f.reputation = club.reputation;
  f.windowOpen = windowOpen(sim.date) ? 1 : 0;
  // Ergebnisse dieser Saison, älteste zuerst.
  const played = store.world.match.filter((m) => m.status === 'played' && m.homeGoals !== null && (m.homeClubId === clubId || m.awayClubId === clubId)).sort((a, b) => (a.matchDate < b.matchDate ? -1 : a.matchDate > b.matchDate ? 1 : a.matchId - b.matchId));
  const points: number[] = played.map((m) => { const mine = m.homeClubId === clubId ? m.homeGoals! - m.awayGoals! : m.awayGoals! - m.homeGoals!; return mine > 0 ? 3 : mine === 0 ? 1 : 0; });
  f.matchesPlayed = played.length;
  const recent = points.slice(-5);
  f.ppg = recent.length < 3 ? 1.5 : recent.reduce((a, b) => a + b, 0) / recent.length;
  f.coldClub = Math.max(0, 1.2 - f.ppg);
  let win = 0; let loss = 0;
  for (let i = points.length - 1; i >= 0 && points[i] === 3; i--) win++;
  for (let i = points.length - 1; i >= 0 && points[i] === 0; i--) loss++;
  f.winStreak = win; f.lossStreak = loss;
  // Tabelle
  const league = sim.leagueOf(clubId);
  f.tier = league?.tier ?? 0;
  if (league && store.world.league.some((l) => l.key === league.key)) {
    const config = LEAGUES.find((l) => l.key === league.key)!;
    const table = standingOf(sim, config);
    const row = table.find((r) => r.clubId === clubId);
    f.position = row && row.matchesPlayed > 0 ? row.position : 0;
    const peers = store.world.club.filter((c) => c.leagueId === club.leagueId).sort((a, b) => b.reputation - a.reputation || a.clubId - b.clubId);
    f.reputationRank = peers.length > 1 ? peers.findIndex((c) => c.clubId === clubId) / (peers.length - 1) : 0;
  } else { f.position = 0; f.reputationRank = 0; }
  f.openOffers = store.world.transfer_offer.filter((o) => (o.status === 'pending' || o.status === 'negotiation') && o.sellingClubId === clubId).length;
  const inClub = new Set(squad.map((c) => c.playerId));
  f.conflicts = store.world.player_relationship.filter((r) => r.value < -40 && inClub.has(r.playerAId) && inClub.has(r.playerBId)).length;
  f.champion = sim.date.slice(5) <= '07-14' && store.world.club_honour.some((h) => h.clubId === clubId && h.type === 'league_title' && h.seasonYear === sim.seasonId - 1) ? 1 : 0;
  // Pokal: gewonnene K.-o.-Runden dieser Saison
  const cups = new Set(store.world.competition_season.filter((cs) => cs.seasonId === sim.seasonId && store.world.competition.find((c) => c.competitionId === cs.competitionId)?.type === 'domestic_cup').map((cs) => cs.competitionSeasonId));
  let wins = 0;
  for (const tie of sim.ties.values()) if (tie.winnerClubId === clubId && cups.has(sim.stages.get(tie.stageId)?.competitionSeasonId ?? -1)) wins++;
  f.cupDeep = wins >= 3 ? 1 : 0;
  const ranked = [...squad].sort((a, b) => store.state.get(b.playerId)!.overall - store.state.get(a.playerId)!.overall || a.playerId - b.playerId);
  const key = ranked.slice(0, rules.keyPlayers);
  f.injuredKey = key.filter((c) => sim.injuries.has(c.playerId)).length;
  f.youth = squad.filter((c) => { const p = store.player.get(c.playerId)!; return ageOn(p.dateOfBirth, sim.date) <= 19 && store.state.get(c.playerId)!.form > 60; }).length;
  const next = nextDerby(sim, clubId);
  const last = lastDerby(sim, clubId);
  f.derbyDays = next?.days ?? 0; f.derbyIntensity = next?.intensity ?? 0;
  f.derbyResult = last?.result ?? 0; f.derbyAgo = last?.ago ?? 999;
  return { f, derbyRival: next?.rivalId ?? null, lastRival: last && last.ago <= 3 ? last.rivalId : null };
}

function playerFacts(sim: SimulationContext, clubId: number, playerId: number, rank: number): Record<string, number> {
  const { store } = sim;
  const p = store.player.get(playerId)!;
  const s: PlayerStateRow = store.state.get(playerId)!;
  const contract = store.contractOf.get(playerId)!;
  const clubMatches = sim.clubMatches.get(clubId) ?? 0;
  const minutes = sim.minutes.get(playerId) ?? 0;
  const f: Record<string, number> = {};
  f.age = ageOn(p.dateOfBirth, sim.date);
  f.squadRank = rank;
  f.morale = s.morale; f.form = s.form; f.integration = s.integration;
  f.startShare = clubMatches < rules.minMatchesForShare ? 1 : Math.min(1, minutes / (90 * clubMatches));
  f.unhappy = Math.round(Math.max(0, 60 - s.morale) / 4 + (f.startShare < 0.3 && rank <= 12 ? 4 : 0));
  f.contractMonths = Math.max(0, Math.round(daysBetween(sim.date, contract.endDate) / 30.4));
  f.signedDays = Math.max(0, daysBetween(contract.startDate, sim.date));
  f.tenureYears = f.signedDays / 365;
  f.hot = Math.max(0, s.form - 72); f.cold = Math.max(0, 45 - s.form);
  f.unintegrated = Math.max(0, 70 - s.integration);
  f.hasClause = contract.releaseClause !== null ? 1 : 0;
  const injury = sim.injuries.get(playerId);
  f.injuryDays = injury ? Math.max(0, daysBetween(sim.date, injury.returnDate)) : 0;
  const healed = store.world.player_injury.filter((i) => i.playerId === playerId && i.status === 'healed').map((i) => i.returnDate).sort().at(-1);
  f.returnedDays = healed ? Math.max(0, daysBetween(healed, sim.date)) : 999;
  f.goalsSeason = store.world.player_season_stats.filter((r) => r.playerId === playerId && r.seasonId === sim.seasonId).reduce((a, r) => a + r.goals, 0);
  f.isLeader = store.club.get(clubId)!.captainId === playerId ? 1 : 0;
  f.prospectStrong = 0;
  for (const [name, trait] of Object.entries(TRAITS)) f[name] = store.world.player_trait.find((t) => t.playerId === playerId && t.trait === trait)?.strength ?? 0;
  for (const g of goalViews(sim, playerId)) f[`goal_${g.type}`] = g.state === 'met' ? 1 : g.state === 'unmet' ? -1 : 0;
  const pot = store.potential.get(playerId);
  f.prospectStrong = pot && f.age <= 18 && pot.hiddenPotential >= 85 ? 1 : 0;
  f.prospects = (store.squad.get(clubId) ?? []).filter((c) => ageOn(store.player.get(c.playerId)!.dateOfBirth, sim.date) <= 21).length;
  return f;
}

// ───────── Erzeugung ─────────

interface Candidate { readonly def: EventDef; readonly subject: Subject; readonly weight: number; readonly reason: string }

/** Letztes Datum je Ereignisart und Gegenstand, und je Spieler. Beides aus den gespeicherten Ereignissen. */
function history(sim: SimulationContext): { byKey: Map<string, string>; byPlayer: Map<number, string> } {
  const byKey = new Map<string, string>(); const byPlayer = new Map<number, string>();
  const eventById = new Map(sim.store.world.event.map((e) => [e.eventId, e]));
  for (const e of sim.store.world.event) {
    const [key, subject] = e.dedupeKey.split(':');
    const id = `${key}:${subject}`;
    if ((byKey.get(id) ?? '') < e.createdOn) byKey.set(id, e.createdOn);
  }
  for (const ep of sim.store.world.event_player) {
    const e = eventById.get(ep.eventId);
    if (e && (byPlayer.get(ep.playerId) ?? '') < e.createdOn) byPlayer.set(ep.playerId, e.createdOn);
  }
  return { byKey, byPlayer };
}

const subjectKey = (s: Subject): string => (s.playerIds.length > 0 ? s.playerIds.join('-') : s.rivalClubId !== null ? `c${s.rivalClubId}` : 'club');

function candidates(sim: SimulationContext, clubId: number, pool: (def: EventDef) => boolean): Candidate[] {
  const { store } = sim;
  const club = clubFacts(sim, clubId);
  const squad = store.squad.get(clubId) ?? [];
  const ranked = [...squad].sort((a, b) => store.state.get(b.playerId)!.overall - store.state.get(a.playerId)!.overall || a.playerId - b.playerId);
  const players = new Map<number, Record<string, number>>(ranked.map((c, i) => [c.playerId, playerFacts(sim, clubId, c.playerId, i + 1)]));
  const { byKey, byPlayer } = history(sim);
  const out: Candidate[] = [];
  const inClub = new Set(squad.map((c) => c.playerId));
  for (const def of EVENT_DEFS) {
    if (!pool(def)) continue;
    const found: Candidate[] = [];
    const add = (subject: Subject, features: Features): void => {
      let w = weightOf(def, features);
      if (w <= 0) return;
      const last = byKey.get(`${def.key}:${subjectKey(subject)}`);
      if (last !== undefined && daysBetween(last, sim.date) < def.cooldownDays) return;
      if (subject.playerIds.some((id) => { const d = byPlayer.get(id); return d !== undefined && daysBetween(d, sim.date) < rules.playerCooldownDays; })) return;
      if (def.type === 'transfer' && club.f.windowOpen === 1) w *= rules.transferWindowFactor;
      found.push({ def, subject, weight: w, reason: def.when.map(([n]) => n).join(', ') });
    };
    if (def.scope === 'club') add({ playerIds: [], rivalClubId: null }, club.f);
    else if (def.scope === 'rival') {
      const rival = def.key.startsWith('derbyWon') || def.key.startsWith('derbyLost') ? club.lastRival : club.derbyRival ?? club.lastRival;
      if (rival !== null) add({ playerIds: [], rivalClubId: rival }, club.f);
    } else if (def.scope === 'player') for (const c of squad) add({ playerIds: [c.playerId], rivalClubId: null }, { ...club.f, ...players.get(c.playerId)! });
    else for (const r of store.world.player_relationship) {
      if (!inClub.has(r.playerAId) || !inClub.has(r.playerBId)) continue;
      add({ playerIds: [r.playerAId, r.playerBId], rivalClubId: null }, { ...club.f, ...players.get(r.playerAId)!, relation: r.value, hostility: Math.max(0, -r.value) });
    }
    // Jedes Ereignis zählt gleich viel, egal, wie viele Spieler zutreffen.
    for (const c of found) out.push({ ...c, weight: c.weight / found.length });
  }
  return out;
}

const fill = (sim: SimulationContext, text: string, subject: Subject): string => text
  .replace('{p}', subject.playerIds[0] !== undefined ? nameOf(sim, subject.playerIds[0]) : '')
  .replace('{q}', subject.playerIds[1] !== undefined ? nameOf(sim, subject.playerIds[1]) : '')
  .replace('{rival}', subject.rivalClubId !== null ? sim.store.club.get(subject.rivalClubId)!.name : '');

function create(sim: SimulationContext, clubId: number, c: Candidate, probability: number): EventRow {
  const { store } = sim;
  const { def, subject } = c;
  const stored: Stored = { fallback: def.fallback, subject, options: def.options.map((o) => ({ key: o.key, label: o.label, effects: o.effects, ...(o.risk ? { risk: o.risk } : {}) })) };
  const row = store.insert('event', {
    eventId: store.nextId('event'), dedupeKey: `${def.key}:${subjectKey(subject)}:${sim.date}`, type: def.type, triggerReason: c.reason, probability: clamp(probability, 0, 1), severity: def.severity,
    title: fill(sim, def.title, subject), description: fill(sim, def.text, subject), createdOn: sim.date, expiresOn: def.info ? null : addDays(sim.date, rules.expireDays), clubId, managerId: userManager(sim)?.managerId ?? null,
    relatedOfferId: null, relatedMatchId: null, options: JSON.stringify(stored), status: 'open', chosenOption: null, outcome: null, resolvedOn: null,
  });
  for (const playerId of subject.playerIds) store.insert('event_player', { eventId: row.eventId, playerId });
  const first = subject.playerIds[0];
  const message = postMessage(sim, {
    category: MESSAGE_CATEGORY[def.type] ?? 'general', sender: def.type === 'media' ? 'Medienabteilung' : def.type === 'finance' || def.type === 'club' ? 'Geschäftsführung' : def.type === 'injury' ? 'Medizinische Abteilung' : 'Ereignis',
    subject: row.title, body: row.description, importance: def.severity >= 4 ? 3 : def.severity >= 3 ? 2 : 1, eventId: row.eventId, ...(first !== undefined ? { playerId: first } : {}),
  });
  void message;
  if (def.info) resolveEvent(sim, row.eventId, def.fallback, false);
  return row;
}

/** Jeden Tag: Ereignisse, die zu lange offen blieben, verfallen mit der Standardantwort. Montags entstehen neue. */
export function eventsDay(sim: SimulationContext): void {
  const clubId = sim.userClubId;
  if (clubId === 0) return;
  for (const e of sim.store.world.event) if (e.status === 'open' && e.expiresOn !== null && e.expiresOn <= sim.date) resolveEvent(sim, e.eventId, null, true);
  if (weekday(sim.date) !== 1) return;
  weeklyEvents(sim, clubId);
}

function weeklyEvents(sim: SimulationContext, clubId: number): void {
  const rng = sim.rng('events', sim.date);
  const open = (): number => sim.store.world.event.filter((e) => e.status === 'open').length;
  const draw = (pool: (def: EventDef) => boolean, count: number): void => {
    for (let i = 0; i < count && open() < rules.maxOpen; i++) {
      const list = candidates(sim, clubId, pool);
      const index = drawWeighted(list.map((c) => c.weight), rng);
      if (index < 0) return;
      const total = list.reduce((a, c) => a + c.weight, 0);
      create(sim, clubId, list[index]!, list[index]!.weight / total);
    }
  };
  const month = Number(sim.date.slice(5, 7));
  draw((d) => d.type !== 'media' && d.type !== 'rare', eventCount(rules.perWeek.min, rules.perWeek.max, rules.phase[month] ?? 1, rng));
  if (rng.chance(rules.mediaPerWeek)) draw((d) => d.type === 'media', 1);
  if (rng.chance(rules.rarePerWeek)) draw((d) => d.type === 'rare', 1);
}

// ───────── Folgen ─────────

const LABEL: Record<keyof EventEffects, string> = {
  playerMorale: 'Moral des Spielers', playerForm: 'Form des Spielers', playerFitness: 'Fitness des Spielers', playerValuePct: 'Marktwert des Spielers (%)', playerWagePct: 'Lohn des Spielers (%)', playerIntegration: 'Eingewöhnung des Spielers',
  squadMorale: 'Moral der Mannschaft', squadFitness: 'Fitness der Mannschaft', fans: 'Vertrauen der Fans', board: 'Vertrauen des Vorstands', cash: 'Kasse', transferBudget: 'Transferbudget', mediaRep: 'Medienruf', managerRep: 'Ruf als Trainer',
  xp: 'Erfahrung', relationship: 'Beziehung', injuryDays: 'Ausfalltage', rivalry: 'Rivalität',
};
const SIGNED = (v: number): string => `${v > 0 ? '+' : ''}${Math.abs(v) >= 10 ? Math.round(v) : round1(v)}`;

function applyEffects(sim: SimulationContext, eventId: number, clubId: number, subject: Subject, effects: EventEffects): string[] {
  const { store } = sim;
  const e = sim.effects;
  const k = rules.skill;
  const lines: string[] = [];
  const state = (id: number): PlayerStateRow | undefined => store.state.get(id);
  const bump = (id: number, field: 'morale' | 'form' | 'fitness' | 'integration', v: number): void => {
    const s = state(id);
    if (!s) return;
    s[field] = clamp(round1(s[field] + v), 0, rules.maxValue);
    store.touch('player_state', s);
  };
  const seasonRow = store.world.club_season.find((s) => s.clubId === clubId && s.seasonId === sim.seasonId);
  const manager = userManager(sim);
  const gain = (v: number, lever: number): number => (v > 0 ? v * (1 + lever) : v);
  const squad = (store.squad.get(clubId) ?? []).map((c) => c.playerId);
  for (const [key, raw] of Object.entries(effects) as [keyof EventEffects, number][]) {
    if (!raw) continue;
    let v = raw;
    switch (key) {
      case 'playerMorale': v = gain(v, e.moraleGain * k.moraleGain); subject.playerIds.forEach((id) => bump(id, 'morale', v)); break;
      case 'playerForm': subject.playerIds.forEach((id) => bump(id, 'form', v)); break;
      case 'playerFitness': subject.playerIds.forEach((id) => bump(id, 'fitness', v)); break;
      case 'playerIntegration': subject.playerIds.forEach((id) => bump(id, 'integration', v)); break;
      case 'squadMorale': v = gain(v, e.moraleGain * k.moraleGain); squad.forEach((id) => bump(id, 'morale', v)); break;
      case 'squadFitness': squad.forEach((id) => bump(id, 'fitness', v)); break;
      case 'playerValuePct': for (const id of subject.playerIds) { const s = state(id); if (s) { s.marketValue = Math.max(1, Math.round(s.marketValue * (1 + v / 100))); store.touch('player_state', s); } } break;
      case 'playerWagePct': for (const id of subject.playerIds) { const c = store.contractOf.get(id); if (c) { c.weeklySalary = Math.max(1, Math.round(c.weeklySalary * (1 + v / 100))); store.touch('contract', c); } } break;
      case 'fans': v = gain(v, e.fanBoost * k.fanBoost); if (seasonRow) { seasonRow.fanConfidence = clamp(Math.round(seasonRow.fanConfidence + v), 0, 100); store.touch('club_season', seasonRow); } break;
      case 'board': v = v < 0 ? v * (1 - Math.min(0.8, e.pressureRelief * k.pressureRelief)) : v; if (seasonRow) { seasonRow.boardConfidence = clamp(Math.round(seasonRow.boardConfidence + v), 0, 100); store.touch('club_season', seasonRow); } break;
      case 'cash': { const amount = Math.round(v * finances(sim, clubId)); if (amount !== 0) post(sim, clubId, sim.date, [['events', amount]], `ev${eventId}`, true); v = amount; break; }
      case 'transferBudget': { const amount = Math.round(v * finances(sim, clubId)); const fin = financeOf(sim, clubId); fin.transferBudget = Math.max(0, fin.transferBudget + amount); store.touch('club_finance', fin); v = amount; break; }
      case 'mediaRep': v = gain(v, e.reputationGain * k.reputationGain); if (manager) { manager.mediaReputation = clamp(round1(manager.mediaReputation + v), 0, 100); store.touch('manager', manager); } break;
      case 'managerRep': v = gain(v, e.reputationGain * k.reputationGain); if (manager) { manager.reputation = clamp(round1(manager.reputation + v), 0, 100); store.touch('manager', manager); } break;
      case 'xp': awardXp(sim, `event:${eventId}`, v); break;
      case 'relationship': {
        v = gain(v, e.conflictRelief * k.conflictRelief);
        const [a, b] = subject.playerIds;
        const row = a !== undefined && b !== undefined ? store.world.player_relationship.find((r) => (r.playerAId === a && r.playerBId === b) || (r.playerAId === b && r.playerBId === a)) : undefined;
        if (row) { row.value = clamp(Math.round(row.value + v), -100, 100); store.touch('player_relationship', row); sim.refreshRelationships(); }
        break;
      }
      case 'injuryDays': {
        const injury = subject.playerIds[0] !== undefined ? sim.injuries.get(subject.playerIds[0]) : undefined;
        if (injury) { const target = addDays(injury.returnDate, Math.round(v)); injury.returnDate = target < addDays(sim.date, 1) ? addDays(sim.date, 1) : target; store.touch('player_injury', injury); }
        break;
      }
      case 'rivalry': { const r = subject.rivalClubId !== null ? rivalryOf(sim, clubId, subject.rivalClubId) : undefined; if (r) { r.intensity = clamp(Math.round(r.intensity + v), 1, 100); store.touch('club_rivalry', r); } break; }
    }
    lines.push(`${LABEL[key]} ${SIGNED(v)}`);
  }
  return lines;
}

export interface EventOutcome { readonly option: string; readonly failed: boolean; readonly backfired: boolean; readonly lines: readonly string[]; readonly byDefault: boolean }

/** Führt die gewählte Antwort aus (oder die Standardantwort bei `expired`) und schliesst das Ereignis ab. */
export function resolveEvent(sim: SimulationContext, eventId: number, optionKey: string | null, expired: boolean): EventOutcome {
  const { store } = sim;
  const event = store.world.event.find((e) => e.eventId === eventId);
  if (!event) throw new EventError('Dieses Ereignis gibt es nicht mehr.');
  if (event.status !== 'open') throw new EventError('Dieses Ereignis ist schon abgeschlossen.');
  const stored = parse(event);
  const key = optionKey ?? stored.fallback;
  const option = stored.options.find((o) => o.key === key);
  if (!option) throw new EventError('Diese Antwort gibt es nicht.');
  const rng = sim.rng('event-result', eventId);
  let effects: EventEffects = option.effects;
  let failed = false; let backfired = false;
  if (option.risk && rng.chance(option.risk.chance)) { failed = true; effects = mergeEffects(effects, option.risk.fail); }
  if (event.type === 'media' && option.key === 'provocative' && rng.chance(interviewConfig.provocativeBackfire)) { backfired = true; effects = scaleEffects(effects, -1); }
  const lines = applyEffects(sim, eventId, event.clubId ?? sim.userClubId, stored.subject, effects);
  const outcome: EventOutcome = { option: key, failed, backfired, lines, byDefault: expired };
  event.status = expired ? 'expired' : 'resolved';
  event.chosenOption = key; event.resolvedOn = sim.date;
  event.outcome = JSON.stringify({ ...outcome, ...(failed && option.risk ? { text: option.risk.text } : {}) });
  store.touch('event', event);
  return outcome;
}

export class EventError extends Error {}

// ───────── Ansichten ─────────

export interface EventView {
  readonly eventId: number;
  readonly status: 'open' | 'resolved' | 'expired';
  readonly severity: number;
  readonly deadline: string | null;
  readonly options: readonly { readonly key: string; readonly label: string }[];
  readonly chosen: string | null;
  readonly result: readonly string[];
  readonly note: string | null;
}

export function eventView(e: EventRow): EventView {
  const stored = parse(e);
  const outcome = e.outcome ? (JSON.parse(e.outcome) as EventOutcome & { text?: string }) : null;
  const note = outcome ? (outcome.backfired ? 'Die Provokation ging nach hinten los.' : outcome.failed ? outcome.text ?? 'Es hat nicht geklappt.' : outcome.byDefault ? 'Du hast nicht geantwortet, es galt die Standardantwort.' : null) : null;
  return {
    eventId: e.eventId, status: e.status, severity: e.severity, deadline: e.status === 'open' ? e.expiresOn : null, options: stored.options.map((o) => ({ key: o.key, label: o.label })),
    chosen: e.chosenOption ? stored.options.find((o) => o.key === e.chosenOption)?.label ?? null : null, result: outcome?.lines ?? [], note,
  };
}

export const EVENT_DEF_COUNT = EVENT_DEFS.length;
export const defOf = (e: EventRow): EventDef | undefined => DEFS.get(defKeyOf(e));
