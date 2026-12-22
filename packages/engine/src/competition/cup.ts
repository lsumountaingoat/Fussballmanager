import { competitionConfig } from '@fm/config';
import type { Rng } from '../core/rng.ts';

export interface CupClub {
  readonly clubId: number;
  readonly tier: number;
  /** Rang innerhalb des Landes über alle Ligen, 1 = bester. Grundlage für Freilose. */
  readonly nationalRank: number;
}

export interface CupPairing {
  readonly home: CupClub;
  readonly away: CupClub;
  readonly neutral: boolean;
}

export interface CupRound {
  readonly pairings: readonly CupPairing[];
  /** Vereine, die kampflos weiterkommen. Nur in Runde 1 möglich. */
  readonly byes: readonly CupClub[];
}

/** Anzahl Runden bis zum einzigen Sieger. */
export function cupRoundCount(clubCount: number): number {
  let rounds = 0;
  for (let size = 1; size < clubCount; size *= 2) rounds += 1;
  return rounds;
}

/** Lost eine Pokalrunde. Freilose gibt es, bis das Feld eine Zweierpotenz ist, also nur zu Beginn. */
export function drawCupRound(clubs: readonly CupClub[], rng: Rng): CupRound {
  if (clubs.length < 2) throw new Error('Eine Pokalrunde braucht mindestens zwei Vereine.');
  const byeCount = 2 ** cupRoundCount(clubs.length) - clubs.length;
  const ranked = [...clubs].sort((a, b) => a.nationalRank - b.nationalRank);
  const byes = ranked.slice(0, byeCount);
  const drawn = rng.shuffle(ranked.slice(byeCount));
  const isFinal = clubs.length === 2;

  const pairings: CupPairing[] = [];
  for (let i = 0; i < drawn.length; i += 2) {
    const first = drawn[i]!;
    const second = drawn[i + 1]!;
    const swap = competitionConfig.domesticCup.lowerTierHasHomeAdvantage && second.tier > first.tier;
    pairings.push({
      home: swap ? second : first,
      away: swap ? first : second,
      neutral: isFinal && competitionConfig.domesticCup.neutralFinal,
    });
  }
  return { pairings, byes };
}
