import { useState } from 'react';
import type { MeasureKind } from '@fm/game';
import { game } from '../client.ts';
import { money } from '../ui/format.ts';
import { ACTIVITY_NAME, CHEMISTRY_PART, MEASURE_NAME } from '../ui/labels.ts';
import { Badge, Card, Loading, Meter, PageTitle, PlayerLink, useNav, useView } from '../ui/kit.tsx';

const dateText = (d: string): string => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const sign = (n: number): string => (n > 0 ? `+${n}` : String(n));

export function ChemistryPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.chemistry());
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const run = async (kind: MeasureKind, playerId?: number): Promise<void> => {
    setProblem(null); setDone(null);
    try { const r = await game.runMeasure(kind, playerId); setDone(`${r.text} Teamchemie ${sign(Math.round(r.chemistry * 10) / 10)}.`); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <>
      <PageTitle sub={<span>Einfluss auf die Mannschaftsleistung: <b className="num">{sign(data.modifierPercent)} %</b></span>}>Teamchemie</PageTitle>
      {problem && <p role="alert" className="mb-3 rounded-lg bg-raised p-3 text-sm text-bad">{problem}</p>}
      {done && <p role="status" className="mb-3 rounded-lg bg-raised p-3 text-sm">{done}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title={`Teamchemie ${data.chemistry}`}>
          <ul className="space-y-2">{data.parts.map((p) => <li key={p.key}><div className="mb-0.5 flex justify-between text-sm"><span>{CHEMISTRY_PART[p.key]}</span><span className="num text-muted">Gewicht {p.weight} %</span></div><Meter value={p.value} label={CHEMISTRY_PART[p.key]!} /></li>)}</ul>
          <p className="mt-2 text-sm text-muted">Die Chemie nähert sich diesen Werten langsam. Massnahmen wirken kurzfristig, danach zählen die Werte darunter.</p>
        </Card>
        <Card title="Hierarchie">
          {data.captain ? <p className="mb-2 text-sm">Kapitän: <PlayerLink id={data.captain.playerId} name={data.captain.name} /> (Führung {data.captain.leadership})</p> : <p className="mb-2 text-sm text-muted">Es gibt keinen Kapitän.</p>}
          <ul className="divide-y divide-line text-sm">{data.leaders.map((l) => <li key={l.playerId} className="flex justify-between py-1.5"><span><PlayerLink id={l.playerId} name={l.name} /> {l.isCaptain && <Badge tone="good">Kapitän</Badge>}</span><span className="num">Führung {l.leadership}</span></li>)}</ul>
          <p className="mt-2 text-sm text-muted">Den Kapitän änderst du im Kader. Ein Wechsel kann die Chemie heben oder senken.</p>
        </Card>
        <Card title="Konflikte im Kader">
          {data.conflicts.length === 0 ? <p className="text-sm text-muted">Keine Konflikte.</p> : <ul className="divide-y divide-line text-sm">{data.conflicts.map((c) => <li key={`${c.playerAId}-${c.playerBId}`} className="flex justify-between py-1.5"><span>{c.a} und {c.b}</span><span className="num text-bad">{c.value}</span></li>)}</ul>}
        </Card>
        <Card title="Neue Spieler">
          {data.newcomers.length === 0 ? <p className="text-sm text-muted">Alle sind gut integriert.</p> : <ul className="divide-y divide-line text-sm">{data.newcomers.map((n) => <li key={n.playerId} className="flex items-center justify-between gap-2 py-1.5"><span><PlayerLink id={n.playerId} name={n.name} /> <span className="num text-muted">Integration {n.integration}</span></span><button className="btn btn-quiet min-h-11" disabled={data.measures.find((m) => m.kind === 'integration')?.readyOn != null} onClick={() => void run('integration', n.playerId)}>Integrieren</button></li>)}</ul>}
        </Card>
        <Card title="Massnahmen" className="md:col-span-2">
          <ul className="divide-y divide-line">{data.measures.filter((m) => m.kind !== 'integration').map((m) => (
            <li key={m.kind} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0"><b>{MEASURE_NAME[m.kind]!.name}</b><p className="text-sm text-muted">{MEASURE_NAME[m.kind]!.text} Chemie {sign(m.range[0])} bis {sign(m.range[1])}, {m.cost > 0 ? money(m.cost) : 'gratis'}, alle {m.cooldownDays} Tage.</p>{m.blocked && <p className="text-xs text-muted">{m.blocked}</p>}</div>
              <button className="btn btn-quiet min-h-11" disabled={m.blocked !== null} onClick={() => void run(m.kind)}>Durchführen</button>
            </li>))}</ul>
          <p className="mt-2 text-sm text-muted">Das Trainingslager planst du unter Training. Alle Wirkungen sind Spannen, keine Garantien.</p>
        </Card>
        {data.recent.length > 0 && <Card title="Zuletzt" className="md:col-span-2"><ul className="divide-y divide-line text-sm">{data.recent.map((r, i) => <li key={i} className="flex justify-between py-1.5"><span>{dateText(r.date)}, {ACTIVITY_NAME[r.type] ?? r.type}</span>{r.chemistry !== null && <span className="num">Chemie {sign(Math.round(r.chemistry * 10) / 10)}</span>}</li>)}</ul></Card>}
      </div>
    </>
  );
}
