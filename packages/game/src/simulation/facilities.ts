import { facilityConfig as cfg, financeConfig } from '@fm/config';
import { addDays, type SimulationContext } from './context.ts';
import { economyOf, financeOf, post } from './finance.ts';
import { postMessage } from './messages.ts';

export class FacilityError extends Error {}

const revenueOf = (sim: SimulationContext, clubId: number): number => financeConfig.leagues[economyOf(sim, clubId).leagueKey]!.revenue;

export const upgradeCost = (sim: SimulationContext, clubId: number, type: string, level: number): number =>
  Math.round(revenueOf(sim, clubId) * cfg.costPerLevel * level * (cfg.typeFactor[type] ?? 1));
export const upgradeDays = (level: number): number => cfg.duration.base + cfg.duration.perLevel * level;

const rowOf = (sim: SimulationContext, clubId: number, type: string) => sim.store.world.club_facility.find((f) => f.clubId === clubId && f.facilityType === type);

/** Stufe, bis zu der ein Verein von sich aus ausbaut: Ruf bestimmt die Decke. */
export const aiCeiling = (reputation: number): number => Math.min(cfg.maxLevel, Math.max(1, Math.round(cfg.ai.levelBase + reputation / cfg.ai.reputationPerLevel)));

export function startUpgrade(sim: SimulationContext, type: string): void {
  const clubId = sim.userClubId;
  if (clubId === 0) throw new FacilityError('Ohne Verein kannst du nichts ausbauen.');
  const row = rowOf(sim, clubId, type);
  if (!row) throw new FacilityError('Diese Einrichtung gibt es nicht.');
  if (row.upgradeReadyDate !== null) throw new FacilityError('Hier wird schon gebaut.');
  if (row.level >= cfg.maxLevel) throw new FacilityError('Die höchste Stufe ist erreicht.');
  const running = sim.store.world.club_facility.filter((f) => f.clubId === clubId && f.upgradeReadyDate !== null).length;
  if (running >= cfg.maxParallel) throw new FacilityError(`Es dürfen höchstens ${cfg.maxParallel} Ausbauten gleichzeitig laufen.`);
  const finance = financeOf(sim, clubId);
  if (finance.status === 'insolvent') throw new FacilityError('Der Verein ist zahlungsunfähig. Ausbauen geht erst nach der Sanierung.');
  const cost = upgradeCost(sim, clubId, type, row.level);
  if (finance.balance < cost) throw new FacilityError('Dafür reicht die Kasse nicht.');
  post(sim, clubId, sim.date, [['investment', -cost]], `up:${type}:${row.level}:${sim.date}`, true);
  row.upgradeReadyDate = addDays(sim.date, upgradeDays(row.level));
  sim.store.touch('club_facility', row);
}

function finish(sim: SimulationContext, row: NonNullable<ReturnType<typeof rowOf>>): void {
  const { store } = sim;
  row.level += 1;
  row.upgradeReadyDate = null;
  store.touch('club_facility', row);
  store.facilities.set(row.clubId, { ...store.facilities.get(row.clubId), [row.facilityType]: row.level });
  if (row.facilityType === 'stadium') {
    const stadium = store.world.stadium.find((s) => s.clubId === row.clubId);
    if (stadium) { stadium.capacity = Math.round(stadium.capacity * (1 + cfg.stadiumCapacityPerLevel)); store.touch('stadium', stadium); }
  }
  sim.economies.delete(row.clubId);
  if (row.clubId === sim.userClubId) postMessage(sim, { category: 'board', sender: 'Geschäftsführung', subject: 'Ausbau abgeschlossen', body: `${LABEL[row.facilityType] ?? row.facilityType} ist jetzt auf Stufe ${row.level}.`, importance: 2 });
}
const LABEL: Record<string, string> = { youthAcademy: 'Die Jugendakademie', scoutingNetwork: 'Das Scoutingnetzwerk', trainingCentre: 'Das Trainingszentrum', medical: 'Die medizinische Abteilung', coachingStaff: 'Der Trainerstab', stadium: 'Das Stadion' };

/** Täglich: fertige Ausbauten gehen in Betrieb. */
export function facilitiesDay(sim: SimulationContext): void {
  for (const row of sim.store.world.club_facility) if (row.upgradeReadyDate !== null && row.upgradeReadyDate <= sim.date) finish(sim, row);
}

/** Saisonende: Vereine der KI bauen aus, wenn Kasse und Ruf es hergeben. Der Verein des Spielers gehört dem Spieler. */
export function aiFacilities(sim: SimulationContext): void {
  const { store } = sim;
  for (const club of store.world.club) {
    if (club.clubId === sim.userClubId || club.leagueId === null) continue;
    const finance = sim.finances.get(club.clubId);
    if (finance && (finance.status === 'critical' || finance.status === 'insolvent')) {
      const rng = sim.rng('facility-cut', sim.seasonId, club.clubId);
      const cut = store.world.club_facility.filter((f) => f.clubId === club.clubId && f.upgradeReadyDate === null && f.level > cfg.ai.downgradeFrom);
      if (cut.length > 0 && rng.chance(cfg.ai.downgradeChance)) {
        const row = rng.pick(cut);
        row.level -= 1;
        store.touch('club_facility', row);
        store.facilities.set(club.clubId, { ...store.facilities.get(club.clubId), [row.facilityType]: row.level });
        sim.economies.delete(club.clubId);
      }
      continue;
    }
    if (!finance || (finance.status !== 'veryStable' && finance.status !== 'stable')) continue;
    const rng = sim.rng('facility-ai', sim.seasonId, club.clubId);
    if (!rng.chance(cfg.ai.chance * (1 + cfg.ai.ambitionWeight * (club.ambition / 100 - 0.5)))) continue;
    const options = store.world.club_facility.filter((f) => f.clubId === club.clubId && f.upgradeReadyDate === null && f.level < aiCeiling(club.reputation));
    if (options.length === 0) continue;
    const row = rng.pick(options);
    const cost = upgradeCost(sim, club.clubId, row.facilityType, row.level);
    if (finance.balance < cost * cfg.ai.minBalanceFactor) continue;
    post(sim, club.clubId, sim.date, [['investment', -cost]], `up:${row.facilityType}:${row.level}:${sim.date}`, true);
    row.upgradeReadyDate = addDays(sim.date, upgradeDays(row.level));
    store.touch('club_facility', row);
  }
}
