/** Wirtschaft je Liga in der Startwelt: Umsatz, Ausgaben, Lohnquote. Aufruf: npm run calibrate:finance [-- seed] */
import { COUNTRIES, financeConfig } from '@fm/config';
import { economyOfRows, expectedRevenue, generateWorld, homeMatchesOf, leaguesOf, weeklyUpkeep, yearlyOutflow, ticketIncome } from '@fm/engine';

const world = generateWorld(process.argv[2] ?? '7');
const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const m = (n: number): string => `${(n / 1e6).toFixed(2)}M`;
console.log('Liga'.padEnd(20), 'Umsatz', 'Tickets', 'Lohn+Pers', 'Unterhalt', 'Lohnquote', 'Marge', 'Spanne Marge');
for (const country of COUNTRIES) {
  const countryId = world.country.find((c) => c.key === country)!.countryId;
  for (const league of [...leaguesOf(country), null]) {
    const leagueId = league ? world.league.find((l) => l.key === league.key)!.leagueId : null;
    const rows = world.club.filter((c) => c.countryId === countryId && c.leagueId === leagueId).map((club) => {
      const e = economyOfRows(club, world.stadium.find((s) => s.clubId === club.clubId)!, country, league?.tier ?? null);
      const wages = world.contract.filter((c) => c.clubId === club.clubId).reduce((s, c) => s + c.weeklySalary, 0);
      const staff = world.staff.filter((s) => s.clubId === club.clubId).reduce((s, c) => s + c.weeklySalary, 0);
      const up = weeklyUpkeep(e, Object.fromEntries(world.club_facility.filter((f) => f.clubId === club.clubId).map((f) => [f.facilityType, f.level])));
      const revenue = expectedRevenue(e, homeMatchesOf(league), e.leagueReputation);
      const out = yearlyOutflow(wages, staff, up);
      return { revenue, tickets: ticketIncome(e, e.leagueReputation) * homeMatchesOf(league), wages: (wages + staff) * 52, upkeep: (up.stadium + up.scouting + up.training + up.youthAcademy + up.facilities) * 52, out };
    });
    const ratio = mean(rows.map((r) => r.wages / r.revenue));
    const margins = rows.map((r) => (r.revenue - r.out) / r.revenue).sort((a, b) => a - b);
    console.log((league?.key ?? `${country}-reserve`).padEnd(20), m(mean(rows.map((r) => r.revenue))), m(mean(rows.map((r) => r.tickets))), m(mean(rows.map((r) => r.wages))), m(mean(rows.map((r) => r.upkeep))), `${(100 * ratio).toFixed(0)} %`, `${(100 * mean(margins)).toFixed(0)} %`, `${(100 * margins[0]!).toFixed(0)} bis ${(100 * margins.at(-1)!).toFixed(0)} %`, `(Ziel ${financeConfig.leagues[league?.key ?? `${country}-reserve`]!.revenue / 1e6}M)`);
  }
}
