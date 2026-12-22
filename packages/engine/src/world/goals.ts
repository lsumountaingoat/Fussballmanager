import type { Rng } from '../core/rng.ts';

/** Welches Karriereziel ein Spieler in dieser Lage verfolgt (Master 13). Die Reihenfolge der Würfe ist festgelegt, damit neue Welten gleich bleiben. */
export function chooseGoal(age: number, overall: number, c: { readonly ambition: number; readonly loyalty: number }, rng: Rng): string {
  return age <= 21 ? 'regular_starter'
    : age >= 34 ? (rng.chance(0.4) ? 'retire' : 'home_club')
    : age >= 30 ? (c.loyalty > 60 ? 'home_club' : rng.chance(0.6) ? 'win_title' : 'more_salary')
    : c.ambition > 65 ? (overall >= 64 ? 'international' : 'higher_league')
    : rng.chance(0.4) ? 'more_salary' : 'regular_starter';
}
