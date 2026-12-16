/** Alter an einem Spieltag, beide Daten als JJJJ-MM-TT. */
export function ageOn(dateOfBirth: string, date: string): number {
  return Number(date.slice(0, 4)) - Number(dateOfBirth.slice(0, 4)) - (date.slice(5) < dateOfBirth.slice(5) ? 1 : 0);
}
