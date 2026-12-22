/**
 * Woher kommen die Spieler mit Overall 90+? Zählt jedes Jahr den Bestand an hohem Potenzial und wie viele davon oben angekommen sind.
 * Aufruf: node tools/elite-diagnose.ts [Saisons] [Seed]
 */
import { generateWorld } from '@fm/engine';
import { ageOn, Simulator } from '@fm/game';

const seasons = Number(process.argv[2] ?? 40);
const seed = process.argv[3] ?? '7';
const sim = new Simulator({ world: generateWorld(seed), seed, gameDate: '2026-07-01', clubId: 0 });
const ctx = sim.context;
for (let s = 0; s < seasons; s++) {
  sim.advanceUntil(`${2027 + s}-07-01`, () => sim.discardChanges());
  let hp92 = 0, hp88 = 0, elite = 0, eliteLowHp = 0, young92 = 0, trainedClubs = 0;
  const eliteAges: number[] = [];
  const hpOfElite: number[] = [];
  for (const p of ctx.store.player.values()) {
    if (p.careerStatus === 'retired') continue;
    const hp = ctx.store.potential.get(p.playerId)?.hiddenPotential ?? 0;
    const ov = ctx.store.state.get(p.playerId)?.overall ?? 0;
    const age = ageOn(p.dateOfBirth, ctx.date);
    if (hp >= 92) { hp92 += 1; if (age <= 21) young92 += 1; }
    if (hp >= 88) hp88 += 1;
    if (ov >= 90) { elite += 1; eliteAges.push(age); hpOfElite.push(hp); if (hp < 92) eliteLowHp += 1; }
  }
  void trainedClubs;
  const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  console.log(`${2026 + s}/${String(27 + s).slice(-2)}  Potenzial≥92: ${hp92} (davon ≤21 J.: ${young92})  ≥88: ${hp88}  Overall≥90: ${elite}  Ø Alter ${mean(eliteAges).toFixed(1)}  Ø Potenzial der Elite ${mean(hpOfElite).toFixed(1)}  Elite mit Potenzial <92: ${eliteLowHp}`);
}
