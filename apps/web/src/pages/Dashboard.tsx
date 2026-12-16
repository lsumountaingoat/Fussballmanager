import { game } from '../client.ts';
import { Crest } from '../ui/Crest.tsx';
import { date, money } from '../ui/format.ts';
import { FINANCE_STATUS, objectiveText } from '../ui/labels.ts';
import { Badge, Card, ClubLink, Form, Loading, Meter, PageTitle, PlayerLink, useNav, useView } from '../ui/kit.tsx';

export function Dashboard() {
  const nav = useNav();
  const { data, error } = useView(() => game.dashboard());
  if (!data) return <Loading error={error} />;
  const { club, next, table, results, tasks, messages, finance, squadCondition, objectives, manager } = data;
  const status = FINANCE_STATUS[finance.status]!;
  return (
    <>
      <PageTitle sub={`${club.league}${club.position ? `, Platz ${club.position.position} von ${club.position.of}` : ''}, ${date(data.date)}`}>{club.name}</PageTitle>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card title="Nächstes Spiel">
            {next ? (
              <div>
                <p className="text-sm text-muted">{next.competition}, {next.stage}</p>
                <div className="mt-3 flex items-center gap-3">
                  <Crest seed={next.opponent.crestSeed} primary={next.opponent.primaryColor} secondary={next.opponent.secondaryColor} label={next.opponent.shortName} size={52} />
                  <div className="min-w-0"><p className="text-lg font-extrabold leading-tight">{next.home ? 'gegen' : 'bei'} {next.opponent.name}</p><p className="text-sm text-muted">{date(next.date)}{next.daysAway === 0 ? ', heute' : next.daysAway === 1 ? ', morgen' : `, in ${next.daysAway} Tagen`}</p></div>
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2"><dt className="text-muted">Tabelle</dt><dd>{next.opponent.position ? `Gegner Platz ${next.opponent.position.position}` : 'ohne Tabelle'}</dd></div>
                  <div className="flex items-center justify-between gap-2"><dt className="text-muted">Form {club.shortName}</dt><dd><Form results={next.myForm} /></dd></div>
                  <div className="flex items-center justify-between gap-2"><dt className="text-muted">Form Gegner</dt><dd><Form results={next.opponent.form} /></dd></div>
                </dl>
                <button className="btn btn-primary mt-4 w-full" onClick={() => nav.go({ name: next.daysAway === 0 ? 'match' : 'tactics' })}>{next.daysAway === 0 ? 'Spiel vorbereiten' : 'Aufstellung prüfen'}</button>
              </div>
            ) : <p className="text-muted">Im Moment ist kein Spiel angesetzt.</p>}
          </Card>
          <Card title="Tabelle" action={<button className="text-sm font-bold text-info" onClick={() => nav.go({ name: 'competitions' })}>Ganze Tabelle</button>}>
            {table.length === 0 ? <p className="text-muted">Noch keine Tabelle.</p> : (
              <table className="w-full text-sm"><caption className="sr-only">Tabelle um deinen Verein</caption><tbody>
                {table.map((row) => (
                  <tr key={row.club.clubId} className={row.mine ? 'bg-raised font-bold' : ''}>
                    <td className="num w-8 py-1.5 pl-2">{row.position}</td><td className="py-1.5">{row.club.name}</td><td className="num py-1.5 text-right text-muted">{row.played}</td><td className="num py-1.5 pr-2 text-right font-bold">{row.points}</td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </Card>
          <Card title="Letzte Resultate">
            {results.length === 0 ? <p className="text-muted">Du hast noch kein Spiel bestritten.</p> : (
              <ul className="space-y-2">{results.map((r) => (
                <li key={r.matchId} className="flex items-center gap-3 text-sm"><span aria-label={r.mine === 'S' ? 'Sieg' : r.mine === 'N' ? 'Niederlage' : 'Unentschieden'} className={`grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-extrabold ${r.mine === 'S' ? 'bg-primary text-[#07170e]' : r.mine === 'N' ? 'bg-danger text-[#2a0707]' : 'bg-raised'}`}>{r.mine}</span><span className="min-w-0 flex-1 truncate">{r.home} – {r.away}</span><span className="num font-bold">{r.score}</span></li>
              ))}</ul>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Aufgaben">
            {tasks.length === 0 ? <p className="text-muted">Nichts Dringendes.</p> : (
              <ul className="space-y-2">{tasks.map((t, i) => (
                <li key={i}><button className="flex w-full items-start gap-2 rounded-lg p-1 text-left hover:bg-raised" onClick={() => { const [kind, id] = t.target.split(':'); nav.go(kind === 'player' ? { name: 'player', id: Number(id) } : kind === 'squad' ? { name: 'squad' } : { name: 'tactics' }); }}>
                  <Badge tone={t.level === 'danger' ? 'bad' : t.level === 'warning' ? 'warn' : 'info'}>{t.level === 'danger' ? 'Ausfall' : t.level === 'warning' ? 'Achtung' : 'Hinweis'}</Badge><span>{t.text}</span></button></li>
              ))}</ul>
            )}
          </Card>
          <Card title="Nachrichten" action={<button className="text-sm font-bold text-info" onClick={() => nav.go({ name: 'inbox' })}>Alle</button>}>
            {messages.length === 0 ? <p className="text-muted">Noch keine Nachrichten.</p> : (
              <ul className="divide-y divide-line">{messages.map((m) => <li key={m.messageId} className="py-2"><p className={`leading-snug ${m.read ? '' : 'font-bold'}`}>{m.subject}</p><p className="text-sm text-muted">{date(m.date)}</p></li>)}</ul>
            )}
          </Card>
          <Card title="Saisonziele">
            <ul className="space-y-2">{objectives.map((o) => <li key={o.type} className="text-sm">{objectiveText(o.type, o.targetValue, money)}</li>)}</ul>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Mannschaft">
            <div className="space-y-3">
              <Meter label="Moral" value={squadCondition.morale} />
              <Meter label="Fitness" value={squadCondition.fitness} />
              <p className="text-sm text-muted">{squadCondition.injured} verletzt, {squadCondition.suspended} gesperrt</p>
            </div>
          </Card>
          <Card title="Finanzen" action={<span className={`text-sm font-bold ${status.tone}`}>{status.label}</span>}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Kontostand</dt><dd className="num font-bold">{money(finance.balance)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Löhne pro Woche</dt><dd className="num font-bold">{money(finance.wages)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Lohnbudget</dt><dd className="num font-bold">{money(finance.wageBudget)}</dd></div>
            </dl>
          </Card>
          <Card title="Manager">
            <p className="font-bold">{manager.name}</p>
            <p className="text-sm text-muted">Level {manager.level}, Reputation {manager.reputation}</p>
            <div className="mt-3"><Meter label={`Erfahrung bis Level ${manager.level + 1}`} value={manager.xpInLevel} max={manager.xpForNext} goodAbove={0} badBelow={0} /></div>
          </Card>
          <Card title="Schnellzugriff">
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-quiet" onClick={() => nav.go({ name: 'tactics' })}>Aufstellung</button>
              <button className="btn btn-quiet" onClick={() => nav.go({ name: 'squad' })}>Kader</button>
              <button className="btn btn-quiet" onClick={() => nav.go({ name: 'inbox' })}>Inbox</button>
              <button className="btn btn-quiet" onClick={() => nav.go({ name: 'calendar' })}>Kalender</button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export { ClubLink, PlayerLink };
