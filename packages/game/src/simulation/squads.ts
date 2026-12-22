import { chemistryConfig, COUNTRY_START } from '@fm/config';
import { clubLevel, contractYears, GROUPS, marketValue, roundMoney, squadGroupOf, squadRoles, typicalWage, type PlanningClub, type PlayerRow, type PoolPlayer, type Rng } from '@fm/engine';
import { ageOn } from '../calendar-age.ts';
import { monthsBetween, type SimulationContext } from './context.ts';

export function levelOf(sim: SimulationContext, clubId: number): number {
  return clubLevel(sim.countryOf(clubId), sim.leagueOf(clubId)?.tier ?? null, sim.store.club.get(clubId)!.reputation);
}

export function planningClub(sim: SimulationContext, clubId: number): PlanningClub {
  const { store } = sim;
  const counts = Object.fromEntries(GROUPS.map((g) => [g, 0])) as PlanningClub['counts'];
  for (const c of store.squad.get(clubId)!) counts[squadGroupOf(store.player.get(c.playerId)!.primaryPosition)] += 1;
  return { clubId, countryId: store.club.get(clubId)!.countryId, level: levelOf(sim, clubId), scoutingLevel: store.facilities.get(clubId)!['scoutingNetwork']!, counts };
}

export function poolPlayer(sim: SimulationContext, p: PlayerRow, formerClubId: number | null = null): PoolPlayer {
  return {
    playerId: p.playerId, position: p.primaryPosition, overall: sim.store.state.get(p.playerId)!.overall, potential: sim.store.potential.get(p.playerId)!.hiddenPotential, age: ageOn(p.dateOfBirth, sim.date), loyalty: p.loyalty, nationalityId: p.nationalityId,
    formerClubId, needsScouting: p.careerStatus === 'abroad',
  };
}

/** Neuer Vertrag, dazu Transfer, Lebenslauf und Integration. `formerClubId` ist der Verein bis gestern oder die eigene Akademie. */
export function signPlayer(sim: SimulationContext, playerId: number, clubId: number, date: string, rng: Rng, formerClubId: number | null = null): void {
  const { store } = sim;
  const player = store.player.get(playerId)!;
  const state = store.state.get(playerId)!;
  const age = ageOn(player.dateOfBirth, date);
  const country = COUNTRY_START[sim.countryOf(clubId)];
  const league = sim.leagueOf(clubId);
  const wage = Math.max(100, roundMoney(typicalWage(state.overall, age, (league ? country.leagues[league.tier - 1]! : country.reserve).wageFactor) * (0.85 + rng.next() * 0.3)));
  const endDate = `${sim.seasonId + contractYears(age, rng)}-06-30`;
  const isYouth = player.careerStatus === 'youth';
  const stays = formerClubId === clubId;

  store.addContract({
    contractId: store.nextId('contract'), playerId, clubId, startDate: date, endDate, weeklySalary: wage, squadRole: 'rotation', releaseClause: rng.chance(0.12) ? roundMoney(Math.max(50_000, marketValue(state.overall, age, monthsBetween(date, endDate)) * (1.6 + rng.next()))) : null,
    signingBonus: 0, appearanceBonus: roundMoney(wage * 0.1), goalBonus: ['striker', 'leftWing', 'rightWing'].includes(squadGroupOf(player.primaryPosition)) ? roundMoney(wage * 0.1) : 0, promotionBonus: 0, status: 'active',
  });
  player.careerStatus = 'active';
  player.youthClubId = null;
  store.touch('player', player);
  state.marketValue = marketValue(state.overall, age, monthsBetween(date, endDate));
  if (!stays) state.integration = chemistryConfig.integrationStart;
  store.touch('player_state', state);
  if (stays && !isYouth) return; // Nur verlängert: kein Transfer

  const type = isYouth ? 'youth_promotion' : 'free';
  store.insert('transfer', { transferId: store.nextId('transfer'), playerId, fromClubId: formerClubId, toClubId: clubId, transferDate: date, seasonId: sim.seasonId, type: stays ? type : 'free', fee: 0, weeklySalary: wage });
  store.insert('player_career_event', {
    careerEventId: store.nextId('player_career_event'), playerId, eventDate: date, type: isYouth ? 'youth_graduate' : 'transfer', clubId, competitionId: null, description: `${isYouth ? 'Profi geworden bei' : 'Wechsel zu'} ${store.club.get(clubId)!.name}`,
  });
}

/** Rollen und Kapitän nach jeder Kaderänderung. */
export function refreshRoles(sim: SimulationContext, clubId: number): void {
  const { store } = sim;
  const squad = store.squad.get(clubId)!;
  const roles = squadRoles(squad.map((c) => ({ playerId: c.playerId, overall: store.state.get(c.playerId)!.overall, age: ageOn(store.player.get(c.playerId)!.dateOfBirth, sim.date), leadership: store.attributes.get(c.playerId)!.leadership })));
  for (const contract of squad) {
    const role = roles.get(contract.playerId)!;
    if (contract.squadRole !== role) { contract.squadRole = role; store.touch('contract', contract); }
  }
  const club = store.club.get(clubId)!;
  const captain = squad.find((c) => c.squadRole === 'team_leader')?.playerId ?? null;
  if (club.captainId !== captain) { club.captainId = captain; store.touch('club', club); }
}
