import { useState } from 'react';
import { game } from '../client.ts';
import { date } from '../ui/format.ts';
import { Badge, Card, ClubLink, Loading, PageTitle, Tabs, useNav, useView } from '../ui/kit.tsx';

export function Competitions({ initial }: { initial?: string | undefined }) {
  const [key, setKey] = useState<string | null>(initial ?? null);
  const [tab, setTab] = useState<'table' | 'mine'>('table');
  const { data, error } = useView(() => game.competitions(key), [key]);
  const nav = useNav();
  if (!data) return <Loading error={error} />;
  const { selected, stages, zones, fixtures } = data;
  const isLeague = selected?.type === 'league';
  const international = selected?.type === 'diamond_league' || selected?.type === 'gold_league';
  return (
    <>
      <PageTitle sub={selected?.winner ? `Sieger: ${selected.winner.name}` : selected ? (selected.status === 'completed' ? 'Abgeschlossen' : 'Läuft') : undefined}>{selected?.name ?? 'Wettbewerbe'}</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Wettbewerb wählen">
        {data.options.map((o) => <button key={o.key} aria-pressed={selected?.key === o.key} onClick={() => setKey(o.key)} className={`btn min-h-10 ${selected?.key === o.key ? 'btn-primary' : 'btn-quiet'}`}>{o.name}</button>)}
      </div>
      {!selected ? <Card><p className="text-muted">Für dieses Land läuft gerade kein Wettbewerb.</p></Card> : (
        <>
          {(isLeague || international) && <Tabs label="Ansicht" tabs={[['table', 'Tabelle'], ['mine', 'Meine Spiele']] as const} value={tab} onChange={setTab} />}
          {(tab === 'table' || !(isLeague || international)) && stages.map((stage) => (
            <Card key={stage.name} title={stage.name} className="mb-4">
              {stage.type === 'table' ? (
                <div className="overflow-x-auto"><table className="w-full min-w-[460px] text-sm">
                  <caption className="sr-only">Tabelle {stage.name}</caption>
                  <thead><tr className="text-left text-muted"><th className="w-8 py-1 font-normal">#</th><th className="font-normal">Verein</th><th className="text-right font-normal">Sp</th><th className="text-right font-normal">S</th><th className="text-right font-normal">U</th><th className="text-right font-normal">N</th><th className="text-right font-normal">Tore</th><th className="text-right font-normal">Pkt</th></tr></thead>
                  <tbody>{stage.table.map((r) => {
                    const edge = zones && (r.position <= zones.promotion ? 'border-l-4 border-l-primary' : zones.playoffPlaces.includes(r.position) ? 'border-l-4 border-l-info' : r.position > stage.table.length - zones.relegation ? 'border-l-4 border-l-danger' : 'border-l-4 border-l-transparent');
                    return (
                      <tr key={r.club.clubId} className={`border-t border-line ${edge ?? ''} ${r.mine ? 'bg-raised font-bold' : ''}`}>
                        <td className="num py-1.5 pl-1">{r.position}</td><td className="py-1"><ClubLink club={r.club} crest={22} /></td>
                        <td className="num text-right">{r.played}</td><td className="num text-right">{r.wins}</td><td className="num text-right">{r.draws}</td><td className="num text-right">{r.losses}</td><td className="num text-right">{r.goalsFor}:{r.goalsAgainst}</td><td className="num text-right font-extrabold">{r.points}</td>
                      </tr>
                    );
                  })}</tbody>
                </table></div>
              ) : (
                <>
                  {stage.rounds.length === 0 && <p className="text-muted">Diese Runde ist noch nicht ausgelost.</p>}
                  <ul className="divide-y divide-line">
                    {stage.rounds.map((t) => (
                      <li key={t.tieId} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 ${t.mine ? 'bg-raised px-2' : ''}`}>
                        <div className="min-w-0 space-y-1"><div className={t.winnerId === t.a.clubId ? 'font-extrabold' : ''}><ClubLink club={t.a} crest={20} /></div><div className={t.winnerId === t.b.clubId ? 'font-extrabold' : ''}><ClubLink club={t.b} crest={20} /></div></div>
                        <div className="text-right text-sm"><p className="num font-bold">{t.results.length > 0 ? t.results.join(' / ') : t.date ? date(t.date) : ''}</p>{t.decidedBy === 'penalties' && <Badge>Elfmeterschiessen</Badge>}{t.decidedBy === 'extra_time' && <Badge>Verlängerung</Badge>}</div>
                      </li>
                    ))}
                  </ul>
                  {stage.byes.length > 0 && <details className="mt-3"><summary className="text-sm text-muted">{stage.byes.length} Vereine mit Freilos</summary><p className="mt-2 text-sm">{stage.byes.map((b) => b.name).join(', ')}</p></details>}
                </>
              )}
              {stage.type === 'table' && zones && <p className="mt-3 text-xs text-muted"><span className="text-primary">Grün</span> Aufstieg{zones.playoffPlaces.length > 0 ? <>, <span className="text-info">Blau</span> Aufstiegsspiele</> : null}, <span className="text-danger">Rot</span> Abstieg</p>}
            </Card>
          ))}
          {international && data.coefficients.length > 0 && (
            <Card title="Länderkoeffizient" className="mb-4">
              <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm">
                <caption className="sr-only">Länderrangliste über fünf Saisons</caption>
                <thead><tr className="text-left text-muted"><th className="w-8 py-1 font-normal">#</th><th className="font-normal">Land</th><th className="text-right font-normal">Punkte</th><th className="text-right font-normal">Letzte Saison</th><th className="text-right font-normal">Diamond</th><th className="text-right font-normal">Gold</th></tr></thead>
                <tbody>{data.coefficients.map((c) => (
                  <tr key={c.country} className={`border-t border-line ${c.mine ? 'bg-raised font-bold' : ''}`}><td className="num py-1.5 pl-1">{c.rank}</td><td>{c.country}</td><td className="num text-right">{c.sum.toFixed(1)}</td><td className="num text-right">{(c.seasons.at(-1) ?? 0).toFixed(1)}</td><td className="num text-right">{c.slots.diamond}</td><td className="num text-right">{c.slots.gold}</td></tr>
                ))}</tbody>
              </table></div>
              <p className="mt-3 text-xs text-muted">Punkte der letzten fünf Saisons bestimmen die Startplätze der nächsten Saison. Die Spalten Diamond und Gold zeigen die Plätze, die das Land dann hat.</p>
            </Card>
          )}
          {(isLeague || international) && tab === 'mine' && (
            <Card title="Meine Spiele">
              <ul className="divide-y divide-line">{fixtures.map((f) => (
                <li key={f.matchId} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm"><span className="num text-muted">{f.date.slice(5).split('-').reverse().join('.')}</span><span className="truncate">{f.home.shortName} – {f.away.shortName}</span><span className="num font-bold">{f.score ?? 'offen'}</span></li>
              ))}</ul>
            </Card>
          )}
          <button className="sr-only" onClick={() => nav.bump()}>Aktualisieren</button>
        </>
      )}
    </>
  );
}
