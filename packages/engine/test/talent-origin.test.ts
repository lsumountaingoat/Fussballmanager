import { describe, expect, it } from 'vitest';
import { COUNTRIES, NATIONS, nationConfig, playerConfig, type PotentialClass } from '@fm/config';
import { academyNationalities, createRng, pickWeighted, talentGroups, talentIndex, type TalentGroup } from '../src/index.ts';

const groups = talentGroups();
const nation = (key: string) => NATIONS.find((n) => n.key === key)!;
const top = (g: TalentGroup): number => g.shares.veryTalented + g.shares.exceptional + g.shares.generational;
/** Erwartete neue Spieler mit Potenzial 81+ pro Saison, über alle Wege. */
const topTalents = (key: string): number => groups.filter((g) => g.nation.key === key).reduce((sum, g) => sum + (g.players * top(g)) / 100, 0);

describe('Herkunft der Talente', () => {
  it('lässt die weltweite Potenzialverteilung unverändert', () => {
    const total = groups.reduce((sum, g) => sum + g.players, 0);
    for (const key of Object.keys(playerConfig.youthPotentialShare) as PotentialClass[]) {
      const mean = groups.reduce((sum, g) => sum + g.players * g.shares[key], 0) / total;
      expect(mean, key).toBeCloseTo(playerConfig.youthPotentialShare[key], 9);
    }
  });

  it('ergibt für jede Gruppe gültige 100 %', () => {
    for (const g of groups) {
      expect(Object.values(g.shares).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 9);
      expect(Math.min(...Object.values(g.shares))).toBeGreaterThanOrEqual(0);
    }
  });

  it('gibt stärkeren Nationen auf demselben Weg immer den höheren Anteil an Toptalenten', () => {
    for (const origin of ['academy', 'abroad'] as const) {
      const ranked = groups.filter((g) => g.origin === origin).sort((a, b) => talentIndex(a.nation) - talentIndex(b.nation));
      for (let i = 1; i < ranked.length; i++) expect(top(ranked[i]!)).toBeGreaterThanOrEqual(top(ranked[i - 1]!));
    }
  });

  it('bringt aus grossen Fussballnationen mehr Toptalente hervor als aus der Schweiz', () => {
    for (const key of ['spain', 'argentina', 'france', 'england', 'brazil', 'germany', 'italy', 'portugal', 'netherlands']) {
      expect(topTalents(key), key).toBeGreaterThan(topTalents('switzerland'));
    }
    expect(topTalents('switzerland')).toBeGreaterThan(topTalents('austria'));
  });

  it('schliesst kein Land aus', () => {
    for (const n of NATIONS) expect(topTalents(n.key), n.name).toBeGreaterThan(0);
  });

  it('trennt Länder mit ähnlicher Ranglistenposition über die Breite des Pools', () => {
    expect(Math.abs(nation('germany').fifaPoints - nation('switzerland').fifaPoints)).toBeLessThan(10);
    expect(talentIndex(nation('germany'))).toBeGreaterThan(talentIndex(nation('switzerland')));
  });

  it('Akademien bilden überwiegend eigene Landsleute aus', () => {
    for (const country of COUNTRIES) {
      const mix = academyNationalities(country);
      expect([...mix.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      expect(mix.get(country)).toBe(1 - nationConfig.academy.foreignShare);
    }
  });

  it('zieht nach Gewicht', () => {
    const rng = createRng('gewicht');
    let a = 0;
    for (let i = 0; i < 20_000; i++) if (pickWeighted(new Map([['a', 3], ['b', 1]]), rng) === 'a') a += 1;
    expect(a / 20_000).toBeCloseTo(0.75, 1);
  });
});
