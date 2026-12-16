const whole = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 1 });

export const number = (value: number): string => whole.format(value);
export const money = (value: number): string => {
  const size = Math.abs(value);
  if (size >= 1e6) return `CHF ${short.format(value / 1e6)} Mio.`;
  if (size >= 10_000) return `CHF ${whole.format(value / 1000)} Tsd.`;
  return `CHF ${whole.format(value)}`;
};
export const megabytes = (bytes: number): string => `${short.format(bytes / 1e6)} MB`;
/** 2026-07-01 → 1. Juli 2026. Ohne Zeitzone gerechnet, damit kein Tag verrutscht. */
export const date = (iso: string): string => new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
