import { playerConfig } from '@fm/config';
import type { Rng } from '../core/rng.ts';
import type { TalentOrigin } from './talent-origin.ts';

export interface MarketYouthCandidate {
  readonly playerId: number;
  readonly origin: TalentOrigin;
  /** Sichtbare Stärke. Das verborgene Potenzial gehört bewusst nicht hierher. */
  readonly overall: number;
}

export interface MarketYouthSelection {
  readonly playerIds: readonly number[];
  /** So viele 18-Jährige muss die World Generation neu erzeugen, damit das Minimum erreicht ist. */
  readonly missing: number;
}

/**
 * Wählt die neuen 18-Jährigen für den freien Markt. Kandidaten sind Akademie-Abgänge ohne Profivertrag
 * und 18-jährige Auslandstalente ohne Verein. Reicht eine Quelle nicht, füllt die andere auf.
 */
export function selectMarketYouth(candidates: readonly MarketYouthCandidate[], rng: Rng): MarketYouthSelection {
  const { minPerSeason, maxPerSeason, abroadShare } = playerConfig.marketYouth;
  const size = rng.int(minPerSeason, maxPerSeason);
  const ordered = [...candidates].sort((a, b) => b.overall - a.overall || a.playerId - b.playerId);
  const academy = ordered.filter((c) => c.origin === 'academy');
  const abroad = rng.shuffle(ordered.filter((c) => c.origin === 'abroad'));

  const abroadCount = Math.min(abroad.length, Math.max(Math.round(size * abroadShare), size - academy.length));
  const chosen = [...abroad.slice(0, abroadCount), ...academy.slice(0, size - abroadCount)];
  return { playerIds: chosen.map((c) => c.playerId), missing: Math.max(0, minPerSeason - chosen.length) };
}
