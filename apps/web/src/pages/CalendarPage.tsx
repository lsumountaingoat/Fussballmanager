import { useEffect, useRef } from 'react';
import { game } from '../client.ts';
import { date } from '../ui/format.ts';
import { Badge, Card, Loading, PageTitle, useNav, useView } from '../ui/kit.tsx';

export function CalendarPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.calendar());
  const today = useRef<HTMLLIElement | null>(null);
  useEffect(() => { today.current?.scrollIntoView({ block: 'center' }); }, [data]);
  if (!data) return <Loading error={error} />;
  const firstFuture = data.entries.findIndex((e) => e.date >= data.today && !e.played);
  return (
    <>
      <PageTitle sub={`Heute ist der ${date(data.today)}`}>Kalender</PageTitle>
      <Card>
        <ol className="divide-y divide-line">
          {data.entries.map((e, i) => (
            <li key={`${e.date}${e.matchId ?? e.title}`} ref={i === firstFuture ? today : undefined} className={`grid grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-3 py-3 ${e.played ? 'opacity-70' : ''}`}>
              <span className="num text-sm text-muted">{new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${e.date}T00:00:00Z`))}</span>
              <div className="min-w-0"><p className="font-bold leading-snug">{e.title}</p><p className="text-sm text-muted">{e.detail}</p></div>
              <div className="text-right">
                {e.kind === 'season' ? <Badge tone="info">Saison</Badge> : e.played ? <span className="num font-extrabold">{e.result}{e.mine && <span className="sr-only"> ({e.mine === 'S' ? 'Sieg' : e.mine === 'N' ? 'Niederlage' : 'Unentschieden'})</span>}</span> : e.date === data.today ? <button className="btn btn-primary min-h-10" onClick={() => nav.go({ name: 'match' })}>Heute</button> : <span className="text-sm text-muted">offen</span>}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
