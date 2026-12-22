import type { Formation, Mentality, PlayingStyle, Position } from '@fm/config';
import type { Attributes } from '../player/overall.ts';

/** Anweisungen von 0 bis 100, 50 ist neutral. */
export interface Instructions {
  readonly pressing: number;
  readonly defensiveLine: number;
  readonly directness: number;
  readonly tempo: number;
  readonly width: number;
}

export interface MatchPlayer {
  readonly playerId: number;
  readonly primary: Position;
  readonly secondary: readonly Position[];
  readonly attributes: Attributes;
  readonly overall: number;
  readonly fitness: number;
  readonly morale: number;
  readonly form: number;
  readonly age: number;
  readonly injuryProneness: number;
}

export interface Tactic {
  readonly formation: Formation;
  readonly style: PlayingStyle;
  readonly mentality: Mentality;
  readonly instructions: Instructions;
}

export interface MatchTeam {
  readonly clubId: number;
  readonly tactic: Tactic;
  readonly chemistry: number;
  /** Eingespieltheit mit der gewählten Formation, 0 bis 100. */
  readonly familiarity: number;
  readonly medicalLevel: number;
  /** Fitness, die die Spieler in der Pause zusätzlich zurückgewinnen (Manager-Skill Taktik). */
  readonly halftimeRecovery?: number;
  /** Risikofreude des KI-Trainers während des Spiels, 0 bis 100. */
  readonly tacticalRisk: number;
  readonly lineup: readonly { readonly player: MatchPlayer; readonly position: Position }[];
  readonly bench: readonly MatchPlayer[];
  /** false, sobald ein Mensch das Team führt. Dann wechselt die KI nicht selbst. */
  readonly aiCoach: boolean;
}

export type MatchEventType = 'chance' | 'goal' | 'penalty_goal' | 'penalty_miss' | 'yellow' | 'second_yellow' | 'red' | 'injury' | 'substitution' | 'tactical_change' | 'half_time' | 'full_time';

export interface MatchEvent {
  readonly minute: number;
  readonly type: MatchEventType;
  readonly clubId: number | null;
  readonly playerId: number | null;
  readonly otherPlayerId: number | null;
  readonly xg: number | null;
}

export interface TeamStats {
  readonly possession: number;
  readonly shots: number;
  readonly shotsOnTarget: number;
  readonly expectedGoals: number;
  readonly corners: number;
  readonly fouls: number;
  readonly yellowCards: number;
  readonly redCards: number;
}

export interface PlayerLine {
  readonly playerId: number;
  readonly clubId: number;
  readonly started: boolean;
  readonly position: Position;
  readonly minutes: number;
  readonly goals: number;
  readonly assists: number;
  readonly yellow: number;
  readonly sentOff: 'no' | 'secondYellow' | 'straightRed';
  readonly rating: number;
  readonly fitnessAfter: number;
  readonly injury: { readonly type: string; readonly days: number } | null;
}

export interface MatchResult {
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly extraTime: boolean;
  readonly penalties: { readonly home: number; readonly away: number } | null;
  readonly stats: { readonly home: TeamStats; readonly away: TeamStats };
  readonly players: readonly PlayerLine[];
  readonly events: readonly MatchEvent[];
}
