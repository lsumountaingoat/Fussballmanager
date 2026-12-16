/**
 * Reproduzierbarer Zufall. Jeder Zweck bekommt einen eigenen Strom aus World Seed und Schlüssel,
 * z. B. createRng(seed, 'match', matchId). So ändert ein zusätzlicher Wurf in einem System kein anderes.
 */
export interface Rng {
  /** Gleichverteilt in [0, 1). */
  next(): number;
  /** Ganzzahl in [min, max], beide eingeschlossen. */
  int(min: number, max: number): number;
  chance(probability: number): boolean;
  /** Näherungsweise normalverteilt, Mittel 0, Streuung 1. Nur Additionen, dadurch überall identisch. */
  normal(): number;
  pick<T>(items: readonly T[]): T;
  /** Wie pick, aber frühe Einträge sind häufiger. */
  pickFront<T>(items: readonly T[]): T;
  /** Neue, gemischte Kopie. */
  shuffle<T>(items: readonly T[]): T[];
}

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(worldSeed: string, ...streamKey: ReadonlyArray<string | number>): Rng {
  const key = [worldSeed, ...streamKey].map((part) => `${String(part).length}:${part}`).join('|');
  let a = hash(`a${key}`);
  let b = hash(`b${key}`);
  let c = hash(`c${key}`);
  let counter = 1;

  // sfc32: reine 32-Bit-Ganzzahlen, dadurch in jedem Browser identisch.
  const next = (): number => {
    const t = (((a + b) | 0) + counter) | 0;
    counter = (counter + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + t;
    c |= 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();

  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    normal: () => {
      let sum = -6;
      for (let i = 0; i < 12; i++) sum += next();
      return sum;
    },
    pick: (items) => items[int(0, items.length - 1)]!,
    pickFront: (items) => items[Math.floor(Math.min(next(), next()) * items.length)]!,
    chance: (probability) => next() < probability,
    shuffle: (items) => {
      const result = [...items];
      for (let i = result.length - 1; i > 0; i--) {
        const j = int(0, i);
        [result[i], result[j]] = [result[j]!, result[i]!];
      }
      return result;
    },
  };
}
