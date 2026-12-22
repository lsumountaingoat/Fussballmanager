/** Skillpunkte über eine Karriere, alte und neue Levelkurve. Aufruf: npm run calibrate:career */
import { managerConfig as cfg, SKILL_CATEGORIES } from '@fm/config';

const r = cfg.xpRewards;
interface Profile { name: string; matches: number; win: number; draw: number; extra: number }
/** extra = Saisonabschluss, Ziele, Entwicklung, Transfers und anteilig Titel pro Saison. */
const profiles: Profile[] = [
  { name: 'schwach', matches: 40, win: 0.28, draw: 0.26, extra: r.seasonCompleted + 20 + 40 + 30 },
  { name: 'solide', matches: 44, win: 0.42, draw: 0.25, extra: r.seasonCompleted + 65 + 80 + 60 + 0.1 * r.promotion },
  { name: 'stark', matches: 52, win: 0.6, draw: 0.2, extra: r.seasonCompleted + 100 + 120 + 80 + 0.4 * r.championship + 0.2 * r.cupWin },
];

const bible = { base: 100, points: (level: number) => Math.min(level - 1, 3) + Math.max(0, Math.floor((level - 4) / 2)) };
const fixed = { base: cfg.levelCurve.base, points: (level: number) => (level - 1) * cfg.skillPointsPerLevel };

function pointsAfter(xp: number, curve: typeof bible): number {
  let level = 1;
  let rest = xp;
  while (rest >= Math.round(curve.base * level ** cfg.levelCurve.exponent)) {
    rest -= Math.round(curve.base * level ** cfg.levelCurve.exponent);
    level += 1;
  }
  return curve.points(level);
}

const perCategory = cfg.skillCosts.reduce<number>((a, b) => a + b, 0);
console.log(`Eine Kategorie voll: ${perCategory} Punkte, alle sieben: ${perCategory * SKILL_CATEGORIES.length}`);
for (const p of profiles) {
  const loss = 1 - p.win - p.draw;
  const xp = Math.round(p.matches * (r.matchPlayed + p.win * r.win + p.draw * r.draw + loss * r.loss) + p.extra);
  const line = (curve: typeof bible): string => [1, 3, 5, 10, 20, 30, 50].map((s) => `${s}: ${pointsAfter(xp * s, curve)}`).join('  ');
  console.log(`${p.name.padEnd(8)} ${xp} XP/Saison | Punkte nach Saison  Bible  ${line(bible)}  | neu  ${line(fixed)}`);
}
