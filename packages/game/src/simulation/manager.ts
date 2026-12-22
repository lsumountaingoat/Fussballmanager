import { ABILITIES, managerConfig as cfg, SKILL_TREE, type AbilityKey, type SkillCategory } from '@fm/config';
import { abilitiesOf, leaguesOf, levelForXp, pointsAvailable, seasonMovements, whyLocked, type LeagueOutcome, type ManagerRow, type TableRow } from '@fm/engine';
import { addDays, type SimulationContext } from './context.ts';
import { postMessage } from './messages.ts';

export class ManagerError extends Error {}

export const userManager = (sim: SimulationContext): ManagerRow | undefined => sim.store.world.manager.find((m) => m.isUser === 1);

/** Vergibt XP für ein Ereignis, jedes Ereignis genau einmal (`key`). Gibt zurück, ob etwas vergeben wurde. */
export function awardXp(sim: SimulationContext, key: string, amount: number, category: string | null = null): boolean {
  const xp = Math.round(amount);
  const manager = userManager(sim);
  if (!manager || xp <= 0) return false;
  if (sim.store.world.manager_xp_entry.some((e) => e.sourceKey === key)) return false;
  const before = levelForXp(manager.totalXp);
  sim.store.insert('manager_xp_entry', { sourceKey: key, managerId: manager.managerId, gameDate: sim.date, category, amount: xp });
  manager.totalXp += xp;
  sim.store.touch('manager', manager);
  const after = levelForXp(manager.totalXp);
  if (after > before) postMessage(sim, { category: 'career', sender: 'Karriere', subject: `Level ${after} erreicht`, body: `Du hast jetzt ${pointsAvailable(manager.totalXp, sim.skillStages)} freie Skillpunkte. Setze sie im Skilltree ein (Verein, Manager).`, importance: 2 });
  return true;
}

/** XP für ein Pflichtspiel des eigenen Vereins. */
export function matchXp(sim: SimulationContext, matchId: number, outcome: 'win' | 'draw' | 'loss'): void {
  const r = cfg.xpRewards;
  awardXp(sim, `match:${matchId}:played`, r.matchPlayed);
  awardXp(sim, `match:${matchId}:${outcome}`, outcome === 'win' ? r.win : outcome === 'draw' ? r.draw : r.loss);
}

/** Skillstufe freischalten. */
export function unlockSkill(sim: SimulationContext, category: SkillCategory, stage: number): void {
  const manager = userManager(sim);
  if (!manager) throw new ManagerError('Es gibt keinen Manager.');
  const problem = whyLocked(manager.totalXp, sim.skillStages, category, stage);
  if (problem) throw new ManagerError(problem);
  sim.store.insert('manager_skill', { managerId: manager.managerId, category, stage, unlockedOn: sim.date });
  const def = SKILL_TREE[category][stage - 1]!;
  if (def.ability) postMessage(sim, { category: 'board', sender: 'Karriere', subject: 'Neue Fähigkeit', body: 'Du kannst jetzt eine aktive Fähigkeit einsetzen. Sie steht im Skilltree.', importance: 1 });
}

/** Wann die Fähigkeit wieder bereit ist (Datum), oder null, wenn sie jetzt bereit ist. */
export function abilityReadyOn(sim: SimulationContext, ability: AbilityKey): string | null {
  const manager = userManager(sim);
  const last = sim.store.world.manager_ability_use.filter((u) => u.managerId === manager?.managerId && u.ability === ability).map((u) => u.usedOn).sort().at(-1);
  if (!last) return null;
  const ready = addDays(last, ABILITIES[ability].cooldownDays);
  return ready > sim.date ? ready : null;
}

/** Wirkt die Fähigkeit gerade? Sie gilt `windowDays` Tage ab dem Einsatz. */
export function abilityActive(sim: SimulationContext, ability: 'intensiveAnalysis' | 'transferPersuasion'): boolean {
  const manager = userManager(sim);
  const window = ABILITIES[ability].windowDays;
  return sim.store.world.manager_ability_use.some((u) => u.managerId === manager?.managerId && u.ability === ability && u.usedOn <= sim.date && addDays(u.usedOn, window) >= sim.date);
}

/** Setzt eine aktive Fähigkeit ein. Sie garantiert nie einen Sieg oder Transfer. */
export function useAbility(sim: SimulationContext, ability: AbilityKey): string {
  const manager = userManager(sim);
  if (!manager || sim.userClubId === 0) throw new ManagerError('Ohne Verein kannst du keine Fähigkeit einsetzen.');
  if (!abilitiesOf(sim.skillStages).includes(ability)) throw new ManagerError('Diese Fähigkeit hast du noch nicht freigeschaltet.');
  const ready = abilityReadyOn(sim, ability);
  if (ready) throw new ManagerError(`Diese Fähigkeit ist erst am ${ready} wieder bereit.`);
  const { store } = sim;
  store.insert('manager_ability_use', { managerId: manager.managerId, ability, usedOn: sim.date, matchId: null });
  const squad = store.squad.get(sim.userClubId)!;
  if (ability === 'motivationSpeech') {
    const gain = ABILITIES.motivationSpeech.moraleGain * (1 + sim.effects.moraleGain);
    for (const c of squad) { const state = store.state.get(c.playerId)!; state.morale = Math.min(100, Math.round((state.morale + gain) * 10) / 10); store.touch('player_state', state); }
    return `Die Mannschaft ist motivierter (Moral um etwa ${Math.round(gain)} Punkte höher).`;
  }
  if (ability === 'conflictTalk') {
    const ids = new Set(squad.map((c) => c.playerId));
    let eased = 0;
    for (const r of store.world.player_relationship) {
      if (r.value >= 0 || !ids.has(r.playerAId) || !ids.has(r.playerBId)) continue;
      r.value = Math.min(0, Math.round(r.value + ABILITIES.conflictTalk.relationshipGain * (1 + sim.effects.conflictRelief)));
      store.touch('player_relationship', r);
      eased += 1;
    }
    sim.refreshRelationships();
    return eased > 0 ? `${eased} Konflikte im Kader sind entschärft.` : 'Im Kader gibt es keine Konflikte.';
  }
  return ability === 'intensiveAnalysis' ? 'Der Stab analysiert den nächsten Gegner. Das wirkt in den nächsten Tagen.' : 'Du bereitest die nächste Verhandlung vor. Das wirkt in den nächsten Tagen.';
}

type Outcomes = Map<string, { table: TableRow[]; outcome: LeagueOutcome }>;

/** Saisonabschluss des Managers: XP für Erfolge, Reputation nach Bible 19.1. Läuft nach Titeln und Saisonzielen. */
export function reviewManagerSeason(sim: SimulationContext, outcomes: Outcomes): void {
  const manager = userManager(sim);
  if (!manager || sim.userClubId === 0) return;
  const { store, seasonId } = sim;
  const club = sim.userClubId;
  const r = cfg.xpRewards;
  const rep = cfg.reputation;
  const country = sim.countryOf(club);
  const leagues = leaguesOf(country);
  const movements = seasonMovements(leagues.map((l) => outcomes.get(l.key)!.outcome), []);
  const tierIndex = leagues.findIndex((l) => outcomes.get(l.key)!.outcome.standing.includes(club));
  const up = tierIndex >= 0 && movements[tierIndex - 1]?.up.includes(club) === true;
  const down = tierIndex >= 0 && movements[tierIndex]?.down.includes(club) === true;
  const champion = tierIndex === 0 && outcomes.get(leagues[0]!.key)!.outcome.standing[0] === club;
  const cupWin = store.world.club_honour.some((h) => h.clubId === club && h.seasonYear === seasonId && h.type === 'cup');

  let gain = 0;
  let loss = 0;
  awardXp(sim, `season:${seasonId}:completed`, r.seasonCompleted);
  if (champion) { awardXp(sim, `season:${seasonId}:champion`, r.championship); gain += rep.champion; }
  if (up) { awardXp(sim, `season:${seasonId}:promotion`, r.promotion); gain += rep.promotion; }
  if (cupWin) { awardXp(sim, `season:${seasonId}:cup`, r.cupWin); gain += rep.cupWin; }
  if (down) loss += -rep.relegation;
  for (const o of store.world.club_objective) {
    if (o.clubId !== club || o.seasonId !== seasonId) continue;
    if (o.status === 'reached') { awardXp(sim, `objective:${o.objectiveId}`, r.objectiveReached.min + ((r.objectiveReached.max - r.objectiveReached.min) * (o.importance - 1)) / 4); gain += rep.objectiveReached * (o.importance / 2); }
    else if (o.status === 'missed') loss += -rep.objectiveMissed * (o.importance / 2);
  }

  // Entwickelte Spieler: Wer in der Saison deutlich besser wurde, gibt XP (höchstens dreimal).
  const before = new Map(store.world.player_development.filter((d) => d.seasonId === seasonId - 1).map((d) => [d.playerId, d.overall]));
  const grown = store.squad.get(club)!.map((c) => ({ id: c.playerId, gain: store.state.get(c.playerId)!.overall - (before.get(c.playerId) ?? store.state.get(c.playerId)!.overall) })).filter((g) => g.gain >= cfg.developedMinGain).sort((a, b) => b.gain - a.gain || a.id - b.id);
  for (const g of grown.slice(0, cfg.developedMaxAwardsPerSeason)) awardXp(sim, `develop:${seasonId}:${g.id}`, Math.min(r.playerDeveloped.max, r.playerDeveloped.min + (g.gain - cfg.developedMinGain) * 5));

  // Erfolgreiche Transfers: Zugänge, die oft spielen und gut bewertet sind.
  for (const t of store.world.transfer) {
    if (t.seasonId !== seasonId || t.toClubId !== club || (t.type !== 'permanent' && t.type !== 'free')) continue;
    const lines = store.world.player_season_stats.filter((x) => x.playerId === t.playerId && x.seasonId === seasonId && x.clubId === club);
    const apps = lines.reduce((sum, x) => sum + x.appearances, 0);
    if (apps < 10) continue;
    const rating = lines.reduce((sum, x) => sum + x.ratingSum, 0) / apps;
    awardXp(sim, `transfer:${t.transferId}`, Math.min(r.successfulTransfer.max, r.successfulTransfer.min + Math.max(0, rating - 6.5) * 10));
  }

  const change = gain * (1 + sim.effects.reputationGain) - loss + rep.seasonDrift * (manager.reputation > 60 ? 1 : 0);
  manager.reputation = Math.min(rep.max, Math.max(rep.min, Math.round((manager.reputation + change) * 10) / 10));
  store.touch('manager', manager);
}

