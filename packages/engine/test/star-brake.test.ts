import { describe, expect, it } from 'vitest';
import { developmentConfig } from '@fm/config';
import { monthlyProgress, overall, starBrake } from '@fm/engine';
import { createPlayer } from '../../../tools/lib/teams.ts';

describe('Spitzenbremse gegen zu viele Weltstars (T-157, T-158)', () => {
  const cfg = developmentConfig.starBrake;
  it('T-157: bis zum Zielbestand keine Bremse, darüber fällt sie stetig bis zur Untergrenze', () => {
    expect(starBrake(0)).toBe(1);
    expect(starBrake(cfg.targetElite)).toBe(1);
    expect(starBrake(cfg.targetElite + 1)).toBeLessThan(1);
    let last = 1;
    for (let n = cfg.targetElite; n <= 200; n++) { const b = starBrake(n); expect(b).toBeLessThanOrEqual(last); last = b; }
    expect(starBrake(1000)).toBe(cfg.min);
  });

  it('T-158: die Bremse verlangsamt nur das Wachstum, nie den Abbau', () => {
    const player = createPlayer('ZM', 80);
    const base = { position: 'ZM' as const, hiddenPotential: 99, developmentRate: 1, declineRate: 1, peakAge: 28, training: 1, playingTimeShare: 0.8, morale: 60, professionalism: 60, seasonFactor: 1 };
    const grow = (brake: number | undefined): number => {
      let attributes = player.attributes;
      for (let m = 0; m < 12; m++) attributes = monthlyProgress({ ...base, attributes, age: 21, limits: Object.keys(attributes).map(() => 99), ...(brake === undefined ? {} : { eliteBrake: brake }) })?.attributes ?? attributes;
      return overall(attributes, 'ZM');
    };
    const free = grow(undefined);
    const braked = grow(0.3);
    expect(free).toBeGreaterThan(player.overall);
    expect(braked).toBeGreaterThan(player.overall);
    expect(braked).toBeLessThan(free);
    const decline = (brake: number | undefined): number => {
      let attributes = player.attributes;
      for (let m = 0; m < 12; m++) attributes = monthlyProgress({ ...base, attributes, age: 37, limits: Object.keys(attributes).map(() => 99), ...(brake === undefined ? {} : { eliteBrake: brake }) })?.attributes ?? attributes;
      return overall(attributes, 'ZM');
    };
    expect(decline(0.3)).toBe(decline(undefined));
  });
});

describe('Rivalitäten sterben nicht aus (T-159)', () => {
  it('T-159: Regionale und historische Rivalen bleiben auf Dauer Derbys, auch ohne neue Anlässe', async () => {
    const { rivalryConfig } = await import('@fm/config');
    // Ohne Spiele und Anlässe gleitet die Stärke Jahr für Jahr auf den Sockel. Liegt er unter der Derbygrenze, gäbe es nach Jahrzehnten keine Derbys mehr.
    let strength = 80;
    for (let year = 0; year < 200; year++) strength = Math.max(rivalryConfig.floor.regional, Math.round(strength * (1 - rivalryConfig.yearlyDecay) - rivalryConfig.differentLeaguePenalty));
    expect(strength).toBeGreaterThanOrEqual(rivalryConfig.derbyFrom);
    expect(rivalryConfig.floor.historical).toBeGreaterThanOrEqual(rivalryConfig.derbyFrom);
    expect(rivalryConfig.floor.regional).toBeGreaterThanOrEqual(rivalryConfig.derbyFrom);
  });
});
