import { facilityConfig as cfg } from '@fm/config';
import type { SimulationContext } from '../simulation/context.ts';
import { upgradeCost, upgradeDays } from '../simulation/facilities.ts';
import { financeOf } from '../simulation/finance.ts';

export interface FacilityView {
  readonly type: string;
  readonly level: number;
  readonly maxLevel: number;
  readonly effect: string;
  /** Kosten, Bauzeit und Betrag der Kasse nach dem Ausbau; null auf der höchsten Stufe. */
  readonly next: { readonly cost: number; readonly days: number; readonly balanceAfter: number } | null;
  readonly readyOn: string | null;
  /** Warum man gerade nicht ausbauen kann, sonst null. */
  readonly blocked: string | null;
}

export function facilityViews(sim: SimulationContext): FacilityView[] {
  const clubId = sim.userClubId;
  if (clubId === 0) return [];
  const rows = sim.store.world.club_facility.filter((f) => f.clubId === clubId);
  const running = rows.filter((f) => f.upgradeReadyDate !== null).length;
  const finance = financeOf(sim, clubId);
  return cfg_order(rows).map((f) => {
    const cost = f.level < cfg.maxLevel ? upgradeCost(sim, clubId, f.facilityType, f.level) : null;
    const blocked = f.upgradeReadyDate !== null ? 'Hier wird schon gebaut.'
      : f.level >= cfg.maxLevel ? 'Höchste Stufe erreicht.'
      : finance.status === 'insolvent' ? 'Zahlungsunfähig: erst sanieren.'
      : running >= cfg.maxParallel ? `Höchstens ${cfg.maxParallel} Ausbauten gleichzeitig.`
      : cost !== null && finance.balance < cost ? 'Die Kasse reicht nicht.' : null;
    return {
      type: f.facilityType, level: f.level, maxLevel: cfg.maxLevel, effect: cfg.effects[f.facilityType] ?? '', readyOn: f.upgradeReadyDate, blocked,
      next: cost === null ? null : { cost, days: upgradeDays(f.level), balanceAfter: finance.balance - cost },
    };
  });
}

const ORDER = ['youthAcademy', 'scoutingNetwork', 'trainingCentre', 'medical', 'coachingStaff', 'stadium'];
const cfg_order = <T extends { facilityType: string }>(rows: readonly T[]): T[] => [...rows].sort((a, b) => ORDER.indexOf(a.facilityType) - ORDER.indexOf(b.facilityType));
