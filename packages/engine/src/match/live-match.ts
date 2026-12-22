import { fitnessConfig, injuryConfig, matchConfig as cfg, SECTOR_WEIGHTS, type Attribute, type Mentality, type Position } from '@fm/config';
import { clamp, mean, round } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { drawInjury, injuryRiskFactor } from '../condition/injuries.ts';
import { pickWeighted } from '../world/talent-origin.ts';
import { fitnessFactor, overallAt, sectorStrength, shiftMentality, staticRating, tacticalEdge, teamFactor, type OnPitch, type Sectors } from './strength.ts';
import type { MatchEvent, MatchEventType, MatchPlayer, MatchResult, MatchTeam, PlayerLine, Tactic, TeamStats } from './types.ts';

export type Side = 'home' | 'away';

export interface LiveSide {
  readonly clubId: number;
  readonly goals: number;
  readonly tactic: Tactic;
  readonly shots: number;
  readonly shotsOnTarget: number;
  readonly expectedGoals: number;
  readonly corners: number;
  readonly fouls: number;
  readonly possession: number;
  readonly yellowCards: number;
  readonly redCards: number;
  readonly substitutionsLeft: number;
  readonly aiCoach: boolean;
  readonly onPitch: readonly { readonly playerId: number; readonly position: Position; readonly fitness: number; readonly minutes: number; readonly goals: number; readonly yellow: number }[];
  readonly bench: readonly { readonly playerId: number; readonly position: Position; readonly fitness: number }[];
}

export interface LiveSnapshot { readonly minute: number; readonly phase: 'firstHalf' | 'secondHalf' | 'extraTime' | 'finished'; readonly score: { readonly home: number; readonly away: number }; readonly home: LiveSide; readonly away: LiveSide }
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home');
const SIDES = ['home', 'away'] as const;

export interface MatchInput {
  readonly home: MatchTeam;
  readonly away: MatchTeam;
  readonly neutral: boolean;
  /** Es muss einen Sieger geben. Bei Hin- und Rückspiel stehen hier die Tore aus dem Hinspiel. */
  readonly decider?: { readonly homeBefore: number; readonly awayBefore: number };
  readonly rng: Rng;
  /** Chancen einzeln festhalten. Nur für Spiele des eigenen Vereins nötig. */
  readonly detailed: boolean;
}

interface Participant {
  readonly player: MatchPlayer;
  readonly started: boolean;
  position: Position;
  onPitch: boolean;
  base: number;
  fitness: number;
  minutes: number;
  goals: number;
  assists: number;
  chances: number;
  saves: number;
  concededOnPitch: number;
  yellow: number;
  sentOff: PlayerLine['sentOff'];
  injury: PlayerLine['injury'];
}

interface TeamState {
  readonly team: MatchTeam;
  readonly participants: Participant[];
  readonly bench: MatchPlayer[];
  readonly factor: number;
  tactic: Tactic;
  goals: number;
  shots: number;
  onTarget: number;
  xg: number;
  corners: number;
  fouls: number;
  substitutions: number;
  sectors: Sectors;
  edge: { volume: number; quality: number };
  aggression: number;
  injuryRisk: number;
}

type Phase = 'firstHalf' | 'secondHalf' | 'extraTime' | 'finished';
type ChanceType = keyof typeof cfg.chances.types;
const CHANCE_TYPES = Object.keys(cfg.chances.types) as ChanceType[];

/**
 * Ein Spiel, das Minute für Minute läuft. Zwischen zwei Minuten darf man wechseln oder die Taktik ändern,
 * darum nutzen schnelle Simulation und Ticker denselben Code.
 */
export class LiveMatch {
  readonly #input: MatchInput;
  readonly #rng: Rng;
  readonly #teams: Record<Side, TeamState>;
  readonly #events: MatchEvent[] = [];
  /** Niveau des Spiels: Schützen und Torhüter zählen im Vergleich dazu. */
  readonly #level: number;
  #phase: Phase = 'firstHalf';
  #minute = 0;
  #phaseEnd: number;
  #needsRefresh = true;
  #possession = { home: 0, away: 0 };
  #extraTime = false;
  readonly #coachOn: Record<Side, boolean>;
  #penalties: { home: number; away: number } | null = null;

  constructor(input: MatchInput) {
    this.#input = input;
    this.#rng = input.rng;
    this.#teams = { home: this.#createTeam(input.home, !input.neutral), away: this.#createTeam(input.away, false) };
    this.#coachOn = { home: input.home.aiCoach, away: input.away.aiCoach };
    this.#level = mean(SIDES.flatMap((side) => this.#teams[side].participants.map((p) => p.base)));
    this.#phaseEnd = 45 + this.#rng.int(cfg.stoppage.firstHalf[0], cfg.stoppage.firstHalf[1]);
  }

  get finished(): boolean { return this.#phase === 'finished'; }
  get minute(): number { return this.#displayMinute(); }
  get score(): { home: number; away: number } { return { home: this.#teams.home.goals, away: this.#teams.away.goals }; }
  get events(): readonly MatchEvent[] { return this.#events; }

  /** Spielt eine Minute, inklusive allfälliger Pausen. */
  playMinute(): void {
    if (this.finished) return;
    this.#minute += 1;
    if (this.#needsRefresh || this.#minute % cfg.refreshMinutes === 0) this.#refresh();
    const overtime = this.#isStoppage();
    for (const side of SIDES) {
      const team = this.#teams[side];
      for (const p of team.participants) {
        if (!p.onPitch) continue;
        if (!overtime) p.minutes += 1;
        p.fitness -= this.#fitnessLoss(p, team) / 90;
      }
    }
    const first: Side = this.#rng.chance(0.5) ? 'home' : 'away';
    for (const side of [first, other(first)]) {
      this.#maybeChance(side);
      this.#maybeFoul(side);
      this.#maybeInjury(side);
    }
    for (const side of SIDES) if (this.#coachOn[side] && !overtime) this.#coach(side);
    if (this.#minute >= this.#phaseEnd) this.#endPhase();
  }

  /** Schaltet den Co-Trainer einer Seite ein oder aus. Er wechselt und passt die Mentalität an. */
  setAiCoach(side: Side, on: boolean): void { this.#coachOn[side] = on; }

  /** Alles, was eine Ansicht zeigt: Spielfeld, Bank, Zwischenstand und Zahlen. Verändert nichts. */
  snapshot(): LiveSnapshot {
    const total = this.#possession.home + this.#possession.away;
    const homeShare = total === 0 ? 50 : Math.round((100 * this.#possession.home) / total);
    const side = (key: Side, possession: number): LiveSide => {
      const team = this.#teams[key];
      return {
        clubId: team.team.clubId, goals: team.goals, tactic: team.tactic, shots: team.shots, shotsOnTarget: team.onTarget, expectedGoals: round(team.xg, 2), corners: team.corners, fouls: team.fouls, possession,
        yellowCards: team.participants.reduce((sum, p) => sum + p.yellow, 0), redCards: team.participants.filter((p) => p.sentOff !== 'no').length,
        substitutionsLeft: Math.max(0, cfg.maxSubstitutions - team.substitutions), aiCoach: this.#coachOn[key],
        onPitch: team.participants.filter((p) => p.onPitch).map((p) => ({ playerId: p.player.playerId, position: p.position, fitness: round(clamp(p.fitness, 0, 100), 0), minutes: p.minutes, goals: p.goals, yellow: p.yellow })),
        bench: team.bench.map((p) => ({ playerId: p.playerId, position: p.primary, fitness: round(clamp(p.fitness, 0, 100), 0) })),
      };
    };
    return { minute: this.#displayMinute(), phase: this.#phase, score: this.score, home: side('home', homeShare), away: side('away', 100 - homeShare) };
  }

  /** Wechselt einen Spieler ein. Gibt false zurück, wenn die Regeln es nicht erlauben. */
  substitute(side: Side, outId: number, inId: number): boolean {
    const team = this.#teams[side];
    const out = team.participants.find((p) => p.player.playerId === outId && p.onPitch);
    return out !== undefined && this.#replace(side, out, inId, out.position);
  }

  changeTactic(side: Side, change: Partial<Pick<Tactic, 'mentality' | 'style' | 'instructions'>>): void {
    const team = this.#teams[side];
    team.tactic = { ...team.tactic, ...change };
    if (change.style) for (const p of team.participants) p.base = staticRating(p.player, p.position, change.style);
    this.#needsRefresh = true;
    this.#log('tactical_change', side, null);
  }

  result(): MatchResult {
    if (!this.finished) throw new Error('Das Spiel läuft noch.');
    const { home, away } = this.#teams;
    const total = this.#possession.home + this.#possession.away;
    const homeShare = total === 0 ? 50 : Math.round((100 * this.#possession.home) / total);
    const stats = (team: TeamState, possession: number): TeamStats => ({
      possession, shots: team.shots, shotsOnTarget: team.onTarget, expectedGoals: round(team.xg, 2), corners: team.corners, fouls: team.fouls,
      yellowCards: team.participants.reduce((sum, p) => sum + p.yellow, 0), redCards: team.participants.filter((p) => p.sentOff !== 'no').length,
    });
    return {
      homeGoals: home.goals, awayGoals: away.goals, extraTime: this.#extraTime, penalties: this.#penalties,
      stats: { home: stats(home, homeShare), away: stats(away, 100 - homeShare) },
      players: SIDES.flatMap((side) => this.#playerLines(side)), events: this.#events,
    };
  }

  #createTeam(team: MatchTeam, hasHomeAdvantage: boolean): TeamState {
    if (team.lineup.length < 7) throw new Error(`Verein ${team.clubId} hat nur ${team.lineup.length} Spieler.`);
    const participants = team.lineup.map(({ player, position }) => this.#createParticipant(player, position, true, team.tactic));
    return {
      team, participants, bench: [...team.bench], factor: teamFactor(team.chemistry, team.familiarity, hasHomeAdvantage), tactic: team.tactic,
      goals: 0, shots: 0, onTarget: 0, xg: 0, corners: 0, fouls: 0, substitutions: 0, sectors: { attack: 0, midfield: 0, defence: 0, goalkeeper: 0 }, edge: { volume: 0, quality: 0 }, aggression: 50, injuryRisk: 0,
    };
  }

  #createParticipant(player: MatchPlayer, position: Position, started: boolean, tactic: Tactic): Participant {
    return {
      player, started, position, onPitch: true, base: staticRating(player, position, tactic.style), fitness: player.fitness, minutes: 0, goals: 0, assists: 0, chances: 0, saves: 0, concededOnPitch: 0, yellow: 0, sentOff: 'no', injury: null,
    };
  }

  #isStoppage(): boolean {
    return (this.#phase === 'firstHalf' && this.#minute > 45) || (this.#phase === 'secondHalf' && this.#minute > 90);
  }

  #displayMinute(): number {
    return this.#phase === 'firstHalf' ? Math.min(45, this.#minute) : this.#phase === 'secondHalf' ? Math.min(90, this.#minute) : this.#minute;
  }

  #eleven(team: TeamState): OnPitch[] {
    return team.participants.filter((p) => p.onPitch).map((p) => ({ player: p.player, position: p.position, rating: p.base * fitnessFactor(p.fitness) }));
  }

  #refresh(): void {
    const elevens = { home: this.#eleven(this.#teams.home), away: this.#eleven(this.#teams.away) };
    for (const side of SIDES) {
      const team = this.#teams[side];
      const best = [...team.bench].map((p) => p.overall * fitnessFactor(p.fitness)).sort((a, b) => b - a).slice(0, cfg.maxSubstitutions);
      const eleven = elevens[side];
      team.sectors = sectorStrength(eleven, best.length > 0 ? mean(best) : mean(eleven.map((p) => p.rating)) * 0.85, team.factor, team.tactic);
      team.aggression = mean(eleven.map((p) => p.player.attributes.aggression));
      team.injuryRisk = team.participants.filter((p) => p.onPitch).reduce((sum, p) => sum + injuryRiskFactor(p.player.age, p.player.injuryProneness, p.fitness, team.team.medicalLevel), 0);
    }
    for (const side of SIDES) this.#teams[side].edge = tacticalEdge({ tactic: this.#teams[side].tactic, eleven: elevens[side] }, { tactic: this.#teams[other(side)].tactic, eleven: elevens[other(side)] });
    this.#needsRefresh = false;
  }

  #fitnessLoss(p: Participant, team: TeamState): number {
    const pressing = 1 + ((team.tactic.instructions.pressing - 50) * fitnessConfig.pressingPercentPerPoint) / 100;
    const workload = p.position === 'TW' ? 0.35 : pressing;
    return Math.max(4, fitnessConfig.lossBase - fitnessConfig.staminaRelief * p.player.attributes.stamina) * workload;
  }

  #maybeChance(side: Side): void {
    const own = this.#teams[side];
    const opponent = this.#teams[other(side)];
    const c = cfg.chances;
    const attack = own.sectors.attack - opponent.sectors.defence;
    const midfield = own.sectors.midfield - opponent.sectors.midfield;
    this.#possession[side] += clamp(50 + midfield * 1.4 + (own.tactic.style === 'possession' ? 5 : own.tactic.style === 'counter' || own.tactic.style === 'direct' ? -4 : 0), 20, 80);
    const tempo = 1 + (own.tactic.instructions.tempo + opponent.tactic.instructions.tempo - 100) * c.tempoEffect;
    const line = 1 + ((own.tactic.instructions.defensiveLine - 50) * cfg.instructions.lineVolume) / 100;
    const volume = clamp(1 + (attack * c.volumePerAttackPoint + midfield * c.volumePerMidfieldPoint) / 100, c.volumeRange[0], c.volumeRange[1]) * (1 + own.edge.volume / 100) * tempo * line;
    if (!this.#rng.chance(round(c.perMinute * volume, 6))) return;

    const type = this.#chanceType(own);
    const spec = c.types[type];
    const shooter = this.#pickShooter(own, type);
    const keeper = opponent.participants.find((p) => p.onPitch && p.position === 'TW');
    const openLine = 1 + ((opponent.tactic.instructions.defensiveLine - 50) * cfg.instructions.lineOpponentQuality) / 100;
    const quality = type === 'penalty' ? 1 : clamp(1 + (attack * c.qualityPerPoint) / 100, c.qualityRange[0], c.qualityRange[1]) * (1 + own.edge.quality / 100) * openLine;
    const xg = clamp(spec.xg * (1 + (this.#rng.next() * 2 - 1) * spec.spread) * quality, 0.01, c.maxXg);
    const skill = mean(spec.skill.map((a) => shooter.player.attributes[a])) * fitnessFactor(shooter.fitness);
    const finishing = clamp(1 + ((skill - this.#level) * c.finishingPerPoint - (opponent.sectors.goalkeeper - this.#level) * c.keeperPerPoint) / 100, c.conversionRange[0], c.conversionRange[1]);
    const probability = round(clamp(xg * finishing, 0, 0.97), 6);

    own.shots += 1;
    own.xg += xg;
    shooter.chances += 1;
    const roll = this.#rng.next();
    if (roll < probability) {
      this.#goal(side, shooter, type, xg);
      return;
    }
    const saved = roll < probability + (1 - probability) * c.onTargetShare;
    if (saved) {
      own.onTarget += 1;
      if (keeper) keeper.saves += 1;
    }
    if (type !== 'penalty' && this.#rng.chance(c.cornerShare)) own.corners += 1;
    if (type === 'penalty') this.#log('penalty_miss', side, shooter, null, xg);
    else if (this.#input.detailed) this.#log('chance', side, shooter, null, xg);
  }

  #chanceType(team: TeamState): ChanceType {
    const { directness, width } = team.tactic.instructions;
    const shift: Partial<Record<ChanceType, number>> = {
      counter: 1 + ((directness - 50) * cfg.instructions.directnessCounter) / 100,
      header: 1 + ((width - 50) * cfg.instructions.widthHeader) / 100,
    };
    let total = 0;
    const weights = CHANCE_TYPES.map((type) => (total += cfg.chances.types[type].weight * (shift[type] ?? 1)));
    const roll = this.#rng.next() * total;
    return CHANCE_TYPES[weights.findIndex((sum) => roll < sum)] ?? 'openPlay';
  }

  #pickShooter(team: TeamState, type: ChanceType): Participant {
    const field = team.participants.filter((p) => p.onPitch && p.position !== 'TW');
    const skill = (p: Participant): number => mean(cfg.chances.types[type].skill.map((a: Attribute) => p.player.attributes[a]));
    if (type === 'penalty') return field.reduce((best, p) => (skill(p) > skill(best) ? p : best));
    return this.#pick(field, (p) => {
      const attack = SECTOR_WEIGHTS[p.position][0];
      const presence = type === 'setPiece' ? 0.4 + attack * 0.6 : type === 'header' ? 0.08 + attack : attack;
      return presence * Math.max(5, skill(p) - this.#level * cfg.chances.shooterFocus);
    });
  }

  #goal(side: Side, scorer: Participant, type: ChanceType, xg: number): void {
    const team = this.#teams[side];
    team.goals += 1;
    team.onTarget += 1;
    scorer.goals += 1;
    for (const p of this.#teams[other(side)].participants) if (p.onPitch) p.concededOnPitch += 1;
    let assist: Participant | null = null;
    if (type !== 'penalty' && this.#rng.chance(cfg.chances.assistShare)) {
      const others = team.participants.filter((p) => p.onPitch && p !== scorer);
      assist = this.#pick(others, (p) => (0.04 + SECTOR_WEIGHTS[p.position][0] * 0.7 + SECTOR_WEIGHTS[p.position][1] * 0.6) * Math.max(5, (p.player.attributes.passing + p.player.attributes.vision + p.player.attributes.crossing) / 3 - this.#level * 0.4));
      assist.assists += 1;
    }
    this.#log(type === 'penalty' ? 'penalty_goal' : 'goal', side, scorer, assist, xg);
  }

  #maybeFoul(side: Side): void {
    const team = this.#teams[side];
    const f = cfg.fouls;
    if (!this.#rng.chance(round(f.perMinute * (1 + ((team.aggression - 50) * f.aggressionPercentPerPoint) / 100), 6))) return;
    team.fouls += 1;
    const card = this.#rng.next();
    if (card >= f.yellowShare + f.redShare) return;
    const player = this.#pick(team.participants.filter((p) => p.onPitch), (p) => (p.position === 'TW' ? 0.15 : 0.4 + SECTOR_WEIGHTS[p.position][2]) * p.player.attributes.aggression * (p.yellow > 0 ? f.bookedCaution : 1));
    if (card < f.redShare) {
      player.sentOff = 'straightRed';
      this.#log('red', side, player);
    } else {
      player.yellow += 1;
      if (player.yellow < 2) { this.#log('yellow', side, player); return; }
      player.sentOff = 'secondYellow';
      this.#log('second_yellow', side, player);
    }
    player.onPitch = false;
    this.#needsRefresh = true;
    if (player.position === 'TW') this.#fillGoal(side);
  }

  #maybeInjury(side: Side): void {
    const team = this.#teams[side];
    if (!this.#rng.chance(round((injuryConfig.perMatch / 90) * team.injuryRisk, 8))) return;
    const onPitch = team.participants.filter((p) => p.onPitch);
    const player = this.#pick(onPitch, (p) => injuryRiskFactor(p.player.age, p.player.injuryProneness, p.fitness, team.team.medicalLevel));
    player.injury = drawInjury(team.team.medicalLevel, this.#rng);
    this.#log('injury', side, player);
    const replacement = this.#bestSubstitute(team, player.position);
    if (replacement && this.#replace(side, player, replacement.playerId, player.position)) return;
    player.onPitch = false;
    this.#needsRefresh = true;
    if (player.position === 'TW') this.#fillGoal(side);
  }

  /** Ohne Torwart: Ersatztorwart für einen Stürmer, sonst geht ein Feldspieler ins Tor. */
  #fillGoal(side: Side): void {
    const team = this.#teams[side];
    const field = team.participants.filter((p) => p.onPitch).sort((a, b) => a.base - b.base || a.player.playerId - b.player.playerId);
    if (field.length === 0) return;
    const keeper = team.bench.find((p) => p.primary === 'TW');
    if (keeper && this.#replace(side, field[0]!, keeper.playerId, 'TW')) return;
    const volunteer = field.reduce((best, p) => (overallAt(p.player, 'TW') > overallAt(best.player, 'TW') ? p : best));
    volunteer.position = 'TW';
    volunteer.base = staticRating(volunteer.player, 'TW', team.tactic.style);
  }

  #bestSubstitute(team: TeamState, position: Position): MatchPlayer | undefined {
    const value = (p: MatchPlayer): number => overallAt(p, position) * fitnessFactor(p.fitness);
    // Der Ersatztorwart bleibt für das Tor reserviert.
    const pool = team.bench.filter((p) => (p.primary === 'TW') === (position === 'TW'));
    return pool.sort((a, b) => value(b) - value(a) || a.playerId - b.playerId)[0];
  }

  #replace(side: Side, out: Participant, inId: number, position: Position): boolean {
    const team = this.#teams[side];
    const index = team.bench.findIndex((p) => p.playerId === inId);
    if (index < 0 || team.substitutions >= cfg.maxSubstitutions) return false;
    const [player] = team.bench.splice(index, 1);
    out.onPitch = false;
    const entering = this.#createParticipant(player!, position, false, team.tactic);
    team.participants.push(entering);
    team.substitutions += 1;
    this.#needsRefresh = true;
    this.#log('substitution', side, out, entering);
    return true;
  }

  /** KI-Trainer: müde Spieler ersetzen, einem Rückstand nachlaufen, eine Führung schützen. */
  #coach(side: Side): void {
    const team = this.#teams[side];
    const { coaching } = cfg;
    const minute = this.#displayMinute();
    const lead = team.goals - this.#teams[other(side)].goals;
    if (minute === coaching.chaseFromMinute && lead < 0) this.changeTactic(side, { mentality: this.#shift(team, lead <= -2 || team.team.tacticalRisk > 55 ? 2 : 1) });
    if (minute === coaching.protectFromMinute && lead === 1) this.changeTactic(side, { mentality: this.#shift(team, team.team.tacticalRisk < 60 ? -1 : 0) });
    if (!(coaching.substitutionMinutes as readonly number[]).includes(minute)) return;
    const candidates = team.participants.filter((p) => p.onPitch && p.position !== 'TW').sort((a, b) => a.fitness - b.fitness || a.player.playerId - b.player.playerId);
    let used = 0;
    for (const p of candidates) {
      if (used >= 2 || team.substitutions >= cfg.maxSubstitutions) break;
      const substitute = this.#bestSubstitute(team, p.position);
      if (!substitute) break;
      const gain = overallAt(substitute, p.position) * fitnessFactor(substitute.fitness) - p.base * fitnessFactor(p.fitness);
      // Müde Spieler gehen, wenn der Ersatz nicht viel schlechter ist. Bei klarem Spielstand bekommen Ersatzspieler Minuten.
      const tolerance = Math.abs(lead) >= 2 && minute >= 70 ? -12 : -5;
      if ((p.fitness < coaching.tiredBelow || Math.abs(lead) >= 2) && gain > tolerance && this.#replace(side, p, substitute.playerId, p.position)) used += 1;
    }
  }

  #shift(team: TeamState, steps: number): Mentality {
    return shiftMentality(team.tactic.mentality, steps);
  }

  #endPhase(): void {
    if (this.#phase === 'firstHalf') {
      this.#log('half_time', null, null);
      for (const side of SIDES) {
        const recovery = this.#teams[side].team.halftimeRecovery ?? 0;
        if (recovery > 0) for (const p of this.#teams[side].participants) if (p.onPitch) p.fitness = Math.min(100, p.fitness + recovery);
      }
      this.#phase = 'secondHalf';
      this.#minute = 45;
      this.#phaseEnd = 90 + this.#rng.int(cfg.stoppage.secondHalf[0], cfg.stoppage.secondHalf[1]);
      this.#needsRefresh = true;
      return;
    }
    const { decider } = this.#input;
    const level = decider !== undefined && this.#teams.home.goals + decider.homeBefore === this.#teams.away.goals + decider.awayBefore;
    if (level && this.#phase === 'secondHalf') {
      this.#phase = 'extraTime';
      this.#extraTime = true;
      this.#minute = 90;
      this.#phaseEnd = 90 + cfg.extraTimeMinutes;
      return;
    }
    if (level) this.#shootout();
    this.#log('full_time', null, null);
    this.#phase = 'finished';
  }

  #shootout(): void {
    const s = cfg.shootout;
    const kickers = (side: Side): Participant[] => {
      const skill = (p: Participant): number => p.player.attributes.shooting + p.player.attributes.concentration;
      return this.#teams[side].participants.filter((p) => p.onPitch).sort((a, b) => skill(b) - skill(a) || a.player.playerId - b.player.playerId);
    };
    const order = { home: kickers('home'), away: kickers('away') };
    const score = { home: 0, away: 0 };
    const kick = (side: Side, round_: number): void => {
      const kicker = order[side][round_ % order[side].length]!;
      const skill = (kicker.player.attributes.shooting + kicker.player.attributes.concentration) / 2;
      const p = clamp(s.base + (skill - this.#teams[other(side)].sectors.goalkeeper) * s.perPoint, 0.5, 0.95);
      if (this.#rng.chance(round(p, 6))) score[side] += 1;
    };
    const first: Side = this.#rng.chance(0.5) ? 'home' : 'away';
    const decided = (kicksFirst: number, kicksSecond: number): boolean => {
      const a = score[first];
      const b = score[other(first)];
      return a > b + Math.max(0, s.kicks - kicksSecond) || b > a + Math.max(0, s.kicks - kicksFirst);
    };
    for (let i = 0; i < 100; i++) {
      kick(first, i);
      if (i < s.kicks && decided(i + 1, i)) break;
      kick(other(first), i);
      if (i < s.kicks ? decided(i + 1, i + 1) : score.home !== score.away) break;
    }
    // Nach 100 Schützen entscheidet das Los, damit es immer einen Sieger gibt.
    if (score.home === score.away) score[first] += 1;
    this.#penalties = score;
  }

  #pick(items: readonly Participant[], weight: (p: Participant) => number): Participant {
    return pickWeighted(new Map(items.map((p) => [p, round(weight(p), 6)])), this.#rng);
  }

  #log(type: MatchEventType, side: Side | null, player: Participant | null, second: Participant | null = null, xg: number | null = null): void {
    this.#events.push({ minute: this.#displayMinute(), type, clubId: side ? this.#teams[side].team.clubId : null, playerId: player?.player.playerId ?? null, otherPlayerId: second?.player.playerId ?? null, xg: xg === null ? null : round(xg, 3) });
  }

  #playerLines(side: Side): PlayerLine[] {
    const team = this.#teams[side];
    const opponent = this.#teams[other(side)];
    const r = cfg.playerRating;
    const outcome = team.goals > opponent.goals ? r.win : team.goals < opponent.goals ? -r.loss : 0;
    return team.participants.map((p) => {
      const isDefensive = p.position === 'TW' || SECTOR_WEIGHTS[p.position][2] >= 0.6;
      const share = p.minutes / 90;
      const rating =
        r.base + this.#rng.normal() * r.noise + outcome * Math.min(1, share) + (p.base - this.#level) * r.perStrengthPoint + p.goals * r.goal + p.assists * r.assist + (p.chances - p.goals) * r.chance + p.saves * r.save +
        (isDefensive ? (p.concededOnPitch === 0 && p.minutes >= 60 ? r.cleanSheet : 0) - p.concededOnPitch * r.conceded : 0) - p.yellow * r.yellow - (p.sentOff === 'no' ? 0 : r.red);
      return {
        playerId: p.player.playerId, clubId: team.team.clubId, started: p.started, position: p.position, minutes: p.minutes, goals: p.goals, assists: p.assists, yellow: p.yellow, sentOff: p.sentOff,
        rating: round(clamp(rating, r.min, r.max), 1), fitnessAfter: round(clamp(p.fitness, 0, 100), 1), injury: p.injury,
      };
    });
  }
}

export function simulateMatch(input: MatchInput): MatchResult {
  const match = new LiveMatch(input);
  while (!match.finished) match.playMinute();
  return match.result();
}
