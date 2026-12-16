/** Misst die Match Engine gegen die Zielwerte T-30 bis T-37. Aufruf: npm run calibrate:match */
import { matchConfig, MENTALITIES, STYLES, type Attribute, type PlayingStyle } from '@fm/config';
import { createRng, generateWorld, mean, simulateMatch, type MatchTeam } from '@fm/engine';
import { createTeam } from './lib/teams.ts';

const N = Number(process.argv[2] ?? 4000);
interface Summary { home: number; draw: number; away: number; goals: number; shots: number; onTarget: number; xg: number; yellow: number; red: number; injuries: number; fouls: number; corners: number; possession: number; rating: number }
export function play(makeHome: (i: number) => MatchTeam, makeAway: (i: number) => MatchTeam, n = N, neutral = false): Summary {
  const s = { home: 0, draw: 0, away: 0, goals: 0, shots: 0, onTarget: 0, xg: 0, yellow: 0, red: 0, injuries: 0, fouls: 0, corners: 0, possession: 0, rating: 0 };
  for (let i = 0; i < n; i++) {
    const r = simulateMatch({ home: makeHome(i), away: makeAway(i), neutral, rng: createRng('calibrate', i), detailed: false });
    if (r.homeGoals > r.awayGoals) s.home += 1; else if (r.homeGoals < r.awayGoals) s.away += 1; else s.draw += 1;
    s.goals += r.homeGoals + r.awayGoals;
    for (const t of [r.stats.home, r.stats.away]) { s.shots += t.shots; s.onTarget += t.shotsOnTarget; s.xg += t.expectedGoals; s.yellow += t.yellowCards; s.red += t.redCards; s.fouls += t.fouls; s.corners += t.corners; }
    s.injuries += r.players.filter((p) => p.injury).length;
    s.possession += r.stats.home.possession;
    s.rating += mean(r.players.map((p) => p.rating));
  }
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round((v / n) * 1000) / 1000])) as unknown as Summary;
}
const pool = (strength: number, tactic = {}, team = {}): ((i: number) => MatchTeam) => {
  const teams = Array.from({ length: 12 }, (_, i) => createTeam(strength * 1000 + i, strength, tactic, team));
  return (i) => teams[i % teams.length]!;
};
const show = (label: string, s: Summary): void => console.log(label.padEnd(38), `S/U/N ${(s.home * 100).toFixed(1)}/${(s.draw * 100).toFixed(1)}/${(s.away * 100).toFixed(1)}`, `Tore ${s.goals.toFixed(2)}`);

if (process.argv[1]?.endsWith('calibrate-match.ts')) {
  const world = generateWorld('alpha');
  const state = new Map(world.player_state.map((p) => [p.playerId, p.overall]));
  const pros = world.player.filter((p) => p.careerStatus === 'active' && p.primaryPosition !== 'TW').map((p) => p.playerId);
  const attributes = new Map(world.player_attributes.map((a) => [a.playerId, a]));
  console.log('Abstand der Stilattribute zum Overall (styleBaseline):');
  for (const style of STYLES) {
    const keys = matchConfig.styleAttributes[style as PlayingStyle] as readonly Attribute[];
    if (keys.length > 0) console.log(' ', style.padEnd(14), mean(pros.map((id) => mean(keys.map((k) => attributes.get(id)![k])) - state.get(id)!)).toFixed(2));
  }
  const started = performance.now();
  for (const strength of [52, 62, 72]) console.log(`Gleich stark (${strength})`, JSON.stringify(play(pool(strength), pool(strength))));
  console.log(`${((performance.now() - started) / (3 * N)).toFixed(2)} ms pro Spiel`);
  show('+5 zu Hause', play(pool(67), pool(62)));
  show('+10 neutral', play(pool(70), pool(60), N, true));
  show('+10 zu Hause', play(pool(70), pool(60)));
  show('+10 auswärts', play(pool(60), pool(70)));
  show('+20 neutral', play(pool(75), pool(55), N, true));
  const points = (s: Summary): number => 38 * (s.home * 3 + s.draw);
  const high = play(pool(62, {}, { chemistry: 90 }), pool(62), N, true);
  const low = play(pool(62, {}, { chemistry: 30 }), pool(62), N, true);
  console.log(`Chemie 90 statt 30: ${(points(high) - points(low)).toFixed(1)} Punkte pro Saison`);
  for (const mentality of MENTALITIES) show(`Mentalität ${mentality}`, play(pool(62, { mentality }), pool(62), N, true));
  for (const style of STYLES) show(`Stil ${style} gegen balanced`, play(pool(62, { style }), pool(62), N, true));
}
if (process.argv[1]?.endsWith('calibrate-match.ts')) {
  // T-37: schwacher Kader mit passender Taktik gegen starken Kader mit unpassender Taktik.
  const { instructions } = (await import('./lib/teams.ts')).NEUTRAL_TACTIC;
  const clever = pool(60, { style: 'counter', mentality: 'defensive', instructions: { ...instructions, defensiveLine: 35, directness: 70 } }, { chemistry: 85, familiarity: 90 });
  const naive = pool(66, { style: 'gegenpressing', mentality: 'veryAttacking', instructions: { ...instructions, pressing: 90, defensiveLine: 85 } }, { chemistry: 30, familiarity: 20 });
  show('60 mit guter gegen 66 mit schlechter', play(clever, naive, N, true));
  show('60 gegen 66 ohne Taktikunterschied', play(pool(60), pool(66), N, true));
}
