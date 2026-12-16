import { managerConfig } from '@fm/config';

/** XP, die von `level` zum nächsten Level nötig sind. */
export function xpForNextLevel(level: number): number {
  const { base, exponent } = managerConfig.levelCurve;
  return Math.round(base * level ** exponent);
}

export function levelForXp(totalXp: number): number {
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  return level;
}

/** Insgesamt verdiente Skillpunkte, unabhängig davon, ob sie ausgegeben sind. */
export function skillPointsForLevel(level: number): number {
  return (level - 1) * managerConfig.skillPointsPerLevel;
}
