export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
export const mean = (values: readonly number[]): number => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);
/** Rundet vor dem Speichern und vor jedem Vergleich mit einer Zufallszahl. */
export const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
