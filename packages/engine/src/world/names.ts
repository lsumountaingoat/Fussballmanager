import type { Rng } from '../core/rng.ts';
import { HERITAGE, HERITAGE_CHANCE, NAME_POOLS, NATION_POOLS, type NamePoolKey } from './data/names.ts';
import { isReservedPerson } from './data/reserved-names.ts';
import { pickWeighted } from './talent-origin.ts';

export interface PersonName {
  readonly first: string;
  readonly last: string;
  /** Land der Familie, falls der Name darauf hindeutet. Kandidat für die zweite Nationalität. */
  readonly heritage: string | null;
}

/** Vergibt Namen passend zum Land. Jeder volle Name kommt in einer Welt nur einmal vor, reale Spieler nie. */
export class NameFactory {
  readonly #used = new Set<string>();
  readonly #rng: Rng;

  constructor(rng: Rng, used: Iterable<string> = []) {
    this.#rng = rng;
    for (const name of used) this.#used.add(name);
  }

  next(nationKey: string): PersonName {
    const weights = new Map(Object.entries(NATION_POOLS[nationKey]!) as [NamePoolKey, number][]);
    for (let attempt = 0; ; attempt++) {
      const key = pickWeighted(weights, this.#rng);
      const pool = NAME_POOLS[key];
      // Nach vielen Versuchen gleichmässig statt nach Häufigkeit ziehen, damit kleine Listen nicht klemmen.
      const draw = (items: readonly string[]): string => (attempt < 12 ? this.#rng.pickFront(items) : this.#rng.pick(items));
      const first = draw(pool.first);
      const last = draw(pool.last);
      if (isReservedPerson(first, last)) continue;
      const full = `${first} ${last}`;
      if (this.#used.has(full) && attempt < 200) continue;
      this.#used.add(full);
      const origins = HERITAGE[key];
      const isMinority = weights.size > 1 && [...weights.keys()][0] !== key;
      const heritage = isMinority && origins && !origins.includes(nationKey) && this.#rng.chance(HERITAGE_CHANCE) ? this.#rng.pick(origins) : null;
      return { first, last, heritage };
    }
  }
}
