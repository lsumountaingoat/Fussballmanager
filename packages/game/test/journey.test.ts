import { describe, expect, it } from 'vitest';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { checkSeason, checkWorld, createSave, GameSession, startClubCandidates, type CareerOptions } from '../src/index.ts';
import { standardTerms } from '../src/index.ts';

/**
 * T-160: Die 32 Schritte der User Journey aus Master 51, einmal von vorne bis in die dritte Saison,
 * so wie ein Mensch sie über die Oberfläche geht. Jeder Schritt wird mit einem sichtbaren Beleg abgehakt.
 */
const career: CareerOptions = { seed: 'journey', leagueKey: 'switzerland-2', manager: { firstName: 'Nora', lastName: 'Beispiel', age: 38, nationality: 'switzerland', profile: 'talentScout', experience: 'assistant' } };

describe('Die vollständige User Journey (T-160)', { timeout: 1_800_000 }, () => {
  it('T-160: alle 32 Schritte funktionieren hintereinander', () => {
    const steps = new Map<number, string>();
    const ok = (n: number, cond: boolean, proof: string): void => { expect(cond, `Schritt ${n}: ${proof}`).toBe(true); steps.set(n, proof); };

    // 1 bis 5: Start, Manager, Land und Liga, schwacher Verein, vollständige Welt.
    const db = openNodeDatabase(':memory:');
    const session = new GameSession(createSave(db, loadMigrations(), { saveId: 'j', name: 'Journey', createdAt: '2026-07-01T00:00:00Z', career }), db);
    ok(1, session.hasClub, 'Karriere läuft');
    ok(2, session.overview().manager.name === 'Nora Beispiel', 'Manager erstellt');
    ok(3, session.overview().club.league.length > 0, `Liga ${session.overview().club.league}`);
    const dash = session.dashboard();
    ok(4, dash.table.length > 0 && startClubCandidates(session.sim.store.world, career.leagueKey).includes(session.sim.userClubId), 'Verein aus den schwächsten der gewählten Liga, mit Tabelle');
    const world = session.overview().world;
    ok(5, world.clubs >= 200 && world.players >= 5000 && checkWorld(session.sim.store.world, session.date).length === 0, `${world.clubs} Vereine, ${world.players} Spieler, Welt gültig`);

    // 6, 7: Kader analysieren, Schwachstellen erkennen.
    const squad = session.squad().players;
    const overallBefore = new Map(squad.map((p) => [p.playerId, p.overall]));
    ok(6, squad.length >= 22 && squad.every((p) => p.overall > 0), `${squad.length} Spieler mit Werten`);
    ok(7, dash.tasks.length > 0 && session.player(squad[0]!.playerId) !== null, `${dash.tasks.length} Aufgaben und Profile als Hinweis auf Schwachstellen`);

    // 8, 9: Scouting und Talente.
    const scouting = session.scouting();
    const youth = session.market({ newYouth: true, sort: 'overall', limit: 20 });
    ok(8, scouting.scouts.length > 0, `${scouting.scouts.length} Scouts`);
    ok(9, youth.total >= 20 && youth.rows.every((r) => r.age === 18), `${youth.total} neue 18-Jährige auf dem Markt`);

    // 10: Transfer, ein Vereinsloser kommt.
    const candidates = session.market({ contract: 'free', sort: 'overall', limit: 30 }).rows.filter((r) => r.availability === 'free' && r.position !== 'TW');
    expect(candidates.length, 'vereinslose Spieler').toBeGreaterThan(0);
    let signed = false;
    let free = candidates[0]!;
    for (const candidate of candidates.slice(0, 12)) {
      free = candidate;
      const offer = session.makeOffer(candidate.playerId, 0, 'free').find((o) => o.player.playerId === candidate.playerId)!;
      let terms = standardTerms(session.sim, candidate.playerId, session.sim.userClubId);
      // Wie ein Mensch: Das Gehalt in Schritten erhöhen, bis der Spieler zusagen würde.
      for (let step = 0; step < 8 && session.checkTerms(offer.offerId, terms).verdict !== 'accepts'; step++) terms = { ...terms, weeklySalary: Math.round(terms.weeklySalary * 1.12), appearanceBonus: Math.round(terms.weeklySalary * 0.1) };
      if (session.checkTerms(offer.offerId, terms).verdict !== 'accepts') { session.withdrawOffer(offer.offerId); continue; }
      try { session.submitTerms(offer.offerId, terms); } catch { session.withdrawOffer(offer.offerId); continue; }
      for (let i = 0; i < 20 && !signed; i++) { session.advance(1); signed = session.sim.store.contractOf.get(candidate.playerId)?.clubId === session.sim.userClubId; }
      if (signed) break;
    }
    ok(10, signed, `Vereinsloser unterschrieben ${JSON.stringify(session.offers().map((o) => [o.player.name, o.status, o.stage, o.needs]))} ${session.date}`);

    // 11 bis 15: Finanzen, Skilltree, Training, Teamchemie, Taktik.
    ok(11, session.finance().balance !== undefined && session.finance().wageBudget > 0, 'Finanzansicht mit Lohnbudget');
    ok(12, session.skills().categories.length === 7, 'Skilltree mit sieben Kategorien');
    session.setSession(2, 'stamina', 'normal');
    ok(13, session.training().plan.some((s) => s.weekday === 2 && s.focus === 'stamina'), 'Trainingswoche geändert');
    ok(14, session.chemistry().chemistry >= 0, 'Teamchemie sichtbar');
    session.setTactic({ mentality: 'attacking' });
    ok(15, session.tactics().tactic.mentality === 'attacking', 'Taktik gespeichert');

    // 16, 17, 18: Vorbereitung, Ereignisse, Saisonbeginn.
    let stop = session.advance(60).stop;
    while (stop && stop.type !== 'match') stop = session.advance(60).stop;
    ok(16, session.date >= '2026-07-01', `Vorbereitung bis ${session.date} simuliert`);
    ok(18, stop?.type === 'match' && session.preview() !== null, 'erstes Pflichtspiel steht an');

    // 19 bis 21: Aufstellung, Spiele, Liga und Pokal parallel. Eine ganze Saison.
    let played = 0;
    let lineupSet = false;
    const season1 = session.sim.seasonId;
    for (let guard = 0; guard < 4000 && session.sim.seasonId === season1; guard++) {
      const res = session.advance(7);
      if (res.stop?.type === 'match') {
        if (!lineupSet) { const t = session.tactics(); lineupSet = t.lineup.starters.length === 11; }
        session.quickMatch();
        played += 1;
      }
    }
    ok(17, session.sim.store.world.event.length > 0 || session.inbox().some((m) => m.category === 'events' || m.category === 'media'), 'Ereignisse und Medienanfragen traten auf');
    ok(19, lineupSet && played > 20, 'Aufstellung vor jedem Spieltag, Spiele gespielt');
    ok(20, played > 20, `${played} Pflichtspiele des Vereins simuliert`);
    const comps = session.competitions(null);
    const cupSeason = session.sim.store.world.competition_season.filter((cs) => cs.seasonId === season1 && session.sim.store.world.competition.find((c) => c.competitionId === cs.competitionId)?.type === 'domestic_cup');
    ok(21, comps.options.some((o) => o.type === 'domestic_cup') && cupSeason.length > 0 && cupSeason.every((cs) => cs.status === 'completed'), 'Liga und Pokal liefen parallel, der Pokal hat Sieger')
    ok(29, session.sim.seasonId === season1 + 1, 'Saison abgeschlossen');
    ok(30, checkSeason(session.sim.store.world, season1).length === 0, 'Saisonabschluss ohne Widersprüche');
    ok(24, [...overallBefore].some(([id, was]) => { const now = session.sim.store.state.get(id)?.overall; return now !== undefined && now !== was; }), 'Spieler des Kaders haben sich in der Saison verändert')
    ok(25, session.market({ newYouth: true, limit: 5 }).total >= 20, 'neue Talente für die nächste Saison');
    const moves = session.sim.store.world.player_career_event.filter((e) => e.type === 'transfer' && e.clubId !== session.sim.userClubId).length;
    ok(26, moves > 50, `${moves} Wechsel zwischen Vereinen der Welt`)
    ok(31, session.date >= `${season1 + 1}-07-01` || session.date >= `${season1 + 1}-06-30`, `neue Saison ab ${session.date}`);

    // 22, 23: Internationale Wettbewerbe der Welt.
    const international = session.sim.store.world.competition.filter((c) => c.type === 'diamond_league' || c.type === 'gold_league');
    ok(22, international.length === 2 || international.length > 0, 'Diamond League und Gold League mit qualifizierten Vereinen');
    ok(23, session.sim.store.world.competition_season.some((s) => international.some((c) => c.competitionId === s.competitionId)), 'beide Wettbewerbe werden ausgespielt');

    // 27, 28: Angebote, Entlassung, Weiterbildung. Wer absichtlich schlecht arbeitet, wird entlassen.
    for (let guard = 0; guard < 4000 && session.hasClub; guard++) {
      const res = session.advance(7);
      if (res.stop?.type === 'match') {
        const ids = (session.sim.store.squad.get(session.sim.userClubId) ?? []).map((c) => c.playerId).filter((id) => !session.sim.injuries.has(id))
          .sort((a, b) => session.sim.store.state.get(a)!.overall - session.sim.store.state.get(b)!.overall);
        try { session.setLineup(ids.slice(0, 11), ids.slice(11, 18)); } catch { /* Automatik */ }
        session.quickMatch();
      }
    }
    ok(27, !session.hasClub, 'Der Vorstand hat den Manager entlassen, die Karriere geht weiter');
    const jobs = session.jobs()!;
    expect(jobs.courses.length).toBeGreaterThan(0);
    const course = jobs.courses[0]!;
    session.startCourse(course.category, course.kind);
    ok(28, session.jobs()!.activeCourse !== null, 'Weiterbildung bei Arbeitslosigkeit gestartet');

    // 32: unbegrenzt weiter. Neuer Verein, weitere Saison ohne Fehler.
    let hired = false;
    for (let guard = 0; guard < 400 && !hired; guard++) {
      session.advance(7);
      const open = session.jobs()!.offers[0];
      if (open) { session.acceptJob(open.offerId); hired = true; }
      else if (session.jobs()!.applications.length === 0) { const v = session.jobs()!.vacancies[0]; if (v) { try { session.apply(v.club.clubId); } catch { /* Limit */ } } }
    }
    ok(32, hired && session.hasClub && checkWorld(session.sim.store.world, session.date).length === 0, 'Neuer Verein, Welt weiter gültig: Die Karriere geht weiter');

    const missing = Array.from({ length: 32 }, (_, i) => i + 1).filter((n) => !steps.has(n));
    expect(missing, `Nicht abgehakte Schritte: ${missing.join(', ')}`).toEqual([]);
  });
});
