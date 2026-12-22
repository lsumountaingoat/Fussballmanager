import { useState } from 'react';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { FACILITY } from '../ui/labels.ts';
import { Badge, Card, Loading, PageTitle, useNav, useView } from '../ui/kit.tsx';

export function FacilitiesPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.facilities());
  const [problem, setProblem] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const build = async (type: string): Promise<void> => {
    setProblem(null);
    try { await game.upgradeFacility(type); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : 'Das hat nicht geklappt.'); }
  };
  return (
    <>
      <PageTitle sub="Ausbauten kosten Geld und Zeit. Höhere Stufen erhöhen auch die laufenden Kosten.">Einrichtungen</PageTitle>
      {problem && <p role="alert" className="mb-3 rounded-lg bg-raised p-3 text-sm text-bad">{problem}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {data.map((f) => (
          <Card key={f.type} title={FACILITY[f.type] ?? f.type}>
            <div className="flex items-center justify-between"><span className="num font-extrabold">Stufe {f.level} von {f.maxLevel}</span>{f.readyOn && <Badge tone="info">fertig am {date(f.readyOn)}</Badge>}</div>
            <div className="mt-2 h-2 rounded-full bg-raised"><div className="h-2 rounded-full bg-primary" style={{ width: `${(f.level / f.maxLevel) * 100}%` }} /></div>
            <p className="mt-2 text-sm text-muted">{f.effect}</p>
            {f.next && <p className="mt-2 text-sm">Nächste Stufe: <b className="num">{money(f.next.cost)}</b>, {f.next.days} Tage Bauzeit</p>}
            {f.blocked && f.next && <p className="mt-1 text-sm text-muted">{f.blocked}</p>}
            {f.next && <button className="btn btn-primary mt-3 min-h-11" disabled={f.blocked !== null} onClick={() => void build(f.type)}>Ausbauen</button>}
          </Card>
        ))}
      </div>
    </>
  );
}
