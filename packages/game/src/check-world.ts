import { competitionConfig, COUNTRIES, economyConfig, LEAGUES, nationConfig, playerConfig, type Position } from '@fm/config';
import { isReservedPerson, isReservedPlace, overall, type WorldTables } from '@fm/engine';
import { ageOn } from './calendar-age.ts';

const GROUPS: Record<string, readonly Position[]> = { Tor: ['TW'], Abwehr: ['IV', 'LV', 'RV', 'LAV', 'RAV'], Mittelfeld: ['ZDM', 'ZM', 'ZOM', 'LM', 'RM'], Angriff: ['LF', 'RF', 'ST'] };

/** Prüft die Regeln T-20 bis T-29 aus dem Testplan. Leere Liste = alles in Ordnung. */
export function checkWorld(world: WorldTables, gameDate: string): string[] {
  const problems: string[] = [];
  const expect = (ok: boolean, message: string): void => void (ok || problems.push(message));
  const season = Number(gameDate.slice(0, 4)) - (gameDate.slice(5) < '07-01' ? 1 : 0);

  for (const config of LEAGUES) {
    const league = world.league.find((l) => l.key === config.key);
    const count = world.club.filter((c) => c.leagueId === league?.leagueId).length;
    expect(count === config.clubs, `${config.key}: ${count} statt ${config.clubs} Vereine`);
  }
  for (const key of COUNTRIES) {
    const id = world.country.find((c) => c.key === key)!.countryId;
    const reserve = world.club.filter((c) => c.countryId === id && c.leagueId === null).length;
    expect(reserve === competitionConfig.reserveClubsPerCountry, `${key}: ${reserve} Reservevereine`);
  }

  expect(world.club_finance.length === world.club.length, 'Nicht jeder Verein hat ein Konto');
  for (const f of world.club_finance) {
    expect(f.balance >= -f.creditLimit, `Verein ${f.clubId}: Konto ${f.balance} unter dem Kreditrahmen`);
    expect(f.debt >= 0 && f.wageBudget >= 0 && f.transferBudget >= 0, `Verein ${f.clubId}: negatives Budget`);
    expect((economyConfig.financialStatus as readonly string[]).includes(f.status), `Verein ${f.clubId}: unbekannter Finanzstatus ${f.status}`);
  }

  const players = new Map(world.player.map((p) => [p.playerId, p]));
  const active = world.contract.filter((c) => c.status === 'active');
  const contractOf = new Map<number, number>();
  const squads = new Map<number, Position[]>();
  for (const c of active) {
    expect(!contractOf.has(c.playerId), `Spieler ${c.playerId} hat zwei aktive Verträge`);
    contractOf.set(c.playerId, c.clubId);
    squads.set(c.clubId, [...(squads.get(c.clubId) ?? []), players.get(c.playerId)!.primaryPosition]);
    expect(c.endDate > gameDate && c.startDate <= gameDate, `Vertrag ${c.contractId} gilt heute nicht`);
  }
  // Verliehene Spieler zählen sportlich zum Leihverein.
  const sporting = new Map(contractOf);
  for (const loan of world.loan.filter((l) => l.status === 'active')) {
    expect(contractOf.get(loan.playerId) === loan.parentClubId, `Leihe ${loan.loanId}: Der Spieler gehört nicht zum Stammverein`);
    sporting.set(loan.playerId, loan.loanClubId);
    const position = players.get(loan.playerId)!.primaryPosition;
    const home = squads.get(loan.parentClubId) ?? [];
    home.splice(home.indexOf(position), 1);
    squads.set(loan.parentClubId, home);
    squads.set(loan.loanClubId, [...(squads.get(loan.loanClubId) ?? []), position]);
  }
  for (const club of world.club) {
    const squad = squads.get(club.clubId) ?? [];
    expect(squad.length >= playerConfig.squad.min && squad.length <= playerConfig.squad.max, `${club.name}: ${squad.length} Spieler`);
    expect(squad.filter((p) => p === 'TW').length >= playerConfig.squad.minGoalkeepers, `${club.name}: zu wenig Torhüter`);
    for (const [label, positions] of Object.entries(GROUPS)) expect(squad.some((p) => positions.includes(p)), `${club.name}: niemand für ${label}`);
    expect(club.captainId !== null && sporting.get(club.captainId) === club.clubId, `${club.name}: Kapitän fehlt`);
  }

  const ids = { attributes: new Map(world.player_attributes.map((a) => [a.playerId, a])), state: new Map(world.player_state.map((s) => [s.playerId, s])), potential: new Map(world.player_potential.map((p) => [p.playerId, p])) };
  const names = new Set<string>();
  for (const p of world.player) {
    const attributes = ids.attributes.get(p.playerId);
    const state = ids.state.get(p.playerId);
    const potential = ids.potential.get(p.playerId);
    if (!attributes || !state || !potential) { problems.push(`Spieler ${p.playerId}: Daten fehlen`); continue; }
    expect((p.careerStatus === 'active') === contractOf.has(p.playerId), `Spieler ${p.playerId}: Status ${p.careerStatus} passt nicht zum Vertrag`);
    expect(state.overall === overall(attributes, p.primaryPosition), `Spieler ${p.playerId}: Overall stimmt nicht mit den Attributen überein`);
    expect(potential.hiddenPotential >= state.overall, `Spieler ${p.playerId}: Potenzial unter Overall`);
    expect(!isReservedPerson(p.firstName, p.lastName), `Spieler ${p.playerId} heisst wie ein realer Spieler`);
    expect(p.careerStatus === 'future' ? p.appearsOn > gameDate : p.appearsOn <= gameDate, `Spieler ${p.playerId}: Erscheinungsdatum passt nicht`);
    names.add(`${p.firstName} ${p.lastName}`);
  }
  expect(names.size === world.player.length, `${world.player.length - names.size} doppelte Spielernamen`);
  for (const club of world.club) expect(!club.name.split(' ').some((part) => isReservedPlace(part)) && !isReservedPlace(club.name), `${club.name} klingt wie ein realer Verein`);
  expect(new Set(world.club.map((c) => c.name)).size === world.club.length, 'Doppelte Vereinsnamen');

  const market = world.market_youth.filter((m) => m.seasonId === season);
  expect(market.length >= playerConfig.marketYouth.minPerSeason, `Nur ${market.length} neue 18-Jährige`);
  for (const m of market) {
    const p = players.get(m.playerId)!;
    expect(ageOn(p.dateOfBirth, `${season}-07-01`) === playerConfig.marketYouth.age, `Marktspieler ${p.playerId} ist nicht 18`);
  }
  expect(world.country.length === nationConfig.nations.length, 'Länder fehlen');
  return problems;
}
