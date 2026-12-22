import { useState } from 'react';
import { game } from '../client.ts';
import { money } from '../ui/format.ts';
import { FOCUS_NAME, INTENSITY_NAME, WEEKDAY_NAME } from '../ui/labels.ts';
import { Badge, Card, Loading, PageTitle, PlayerLink, Tag, useNav, useView } from '../ui/kit.tsx';

const dateText = (d: string): string => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const sign = (n: number): string => (n > 0 ? `+${n}` : String(n));

export function TrainingPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.training());
  const [problem, setProblem] = useState<string | null>(null);
  const [start, setStart] = useState('');
  const [intensity, setIntensity] = useState('normal');
  const [campProblem, setCampProblem] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const run = async (work: () => Promise<unknown>): Promise<void> => {
    setProblem(null);
    try { await work(); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  const check = async (date: string, i: string): Promise<void> => { setCampProblem(date ? await game.campCheck(date, i) : null); };
  return (
    <>
      <PageTitle sub="Wochenplan, Einzeltraining und Trainingslager">Training</PageTitle>
      {problem && <p role="alert" className="mb-3 rounded-lg bg-raised p-3 text-sm text-bad">{problem}</p>}
      <Card title="Wochenplan" className="mb-4">
        <ul className="divide-y divide-line">{data.plan.map((s) => (
          <li key={s.weekday} className="flex flex-wrap items-center gap-2 py-2">
            <span className="w-24 shrink-0 font-semibold">{WEEKDAY_NAME[s.weekday]}</span>
            <select aria-label={`Schwerpunkt ${WEEKDAY_NAME[s.weekday]}`} className="field min-h-11" value={s.focus} onChange={(e) => void run(() => game.setSession(s.weekday, e.target.value, s.intensity))}>{data.focuses.map((f) => <option key={f} value={f}>{FOCUS_NAME[f]}</option>)}</select>
            <select aria-label={`Intensität ${WEEKDAY_NAME[s.weekday]}`} className="field min-h-11" value={s.intensity} onChange={(e) => void run(() => game.setSession(s.weekday, s.focus, e.target.value))}>{data.intensities.map((i) => <option key={i} value={i}>{INTENSITY_NAME[i]}</option>)}</select>
          </li>))}</ul>
        <p className="mt-3 text-sm">Gegenüber dem Standardplan: Trainingsqualität <b className="num">{sign(data.effect.quality)} %</b>, Verletzungsrisiko <b className="num">{sign(data.effect.injuryRisk)} %</b>.</p>
        <p className="mt-1 text-sm text-muted">Entwicklung der Bereiche: {data.effect.areas.map((a) => `${FOCUS_NAME[a.focus]} ${sign(a.boost)} %`).join(', ')}. Hohe Intensität bringt mehr Fortschritt, ermüdet aber und erhöht das Risiko.</p>
      </Card>
      <Card title={`Einzeltraining (${data.individual.count} von ${data.individual.max})`} className="mb-4">
        {data.individual.diluted && <p className="mb-2 rounded-lg bg-raised p-3 text-sm">Mit {data.individual.count} Spielern wirkt jedes Einzeltraining nur noch zu {data.individual.strength} %, und die anderen Attribute dieser Spieler leiden.</p>}
        <ul className="divide-y divide-line">{data.squad.map((p) => (
          <li key={p.playerId} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
            <span className="flex min-w-0 items-center gap-2"><Tag position={p.position} /><PlayerLink id={p.playerId} name={p.name} /><span className="text-sm text-muted">{p.age} J.</span>{p.injured && <Badge tone="bad">verletzt</Badge>}</span>
            <select aria-label={`Einzeltraining ${p.name}`} className="field min-h-11" value={p.focus ?? ''} onChange={(e) => void run(() => game.setIndividualFocus(p.playerId, e.target.value === '' ? null : e.target.value))}>
              <option value="">Kein Fokus</option>{data.focuses.filter((f) => !['tactics', 'chemistry', 'recovery'].includes(f)).map((f) => <option key={f} value={f}>{FOCUS_NAME[f]}</option>)}
            </select>
          </li>))}</ul>
      </Card>
      <Card title={`Trainingslager (${data.camps.days} Tage)`}>
        <p className="mb-2 text-sm text-muted">Kostet Geld und Zeit: In dieser Woche darf kein Pflichtspiel stehen. Die Wirkung ist eine Spanne, keine Garantie. Hohe Intensität erhöht das Verletzungsrisiko.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">Beginn<input type="date" className="field mt-1 block min-h-11" value={start} onChange={(e) => { setStart(e.target.value); void check(e.target.value, intensity); }} /></label>
          <label className="text-sm">Intensität<select className="field mt-1 block min-h-11" value={intensity} onChange={(e) => { setIntensity(e.target.value); void check(start, e.target.value); }}>{data.intensities.map((i) => <option key={i} value={i}>{INTENSITY_NAME[i]}, {money(data.camps.costs[i])}</option>)}</select></label>
          <button className="btn min-h-11" disabled={!start || campProblem !== null} onClick={() => void run(async () => { await game.scheduleCamp(start, intensity); setStart(''); })}>Lager planen</button>
        </div>
        {campProblem && <p className="mt-2 text-sm text-bad">{campProblem}</p>}
        {data.camps.list.length > 0 && <ul className="mt-3 divide-y divide-line text-sm">{data.camps.list.map((c) => (
          <li key={c.activityId} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>{dateText(c.start)} bis {dateText(c.end)}, {INTENSITY_NAME[c.intensity]}, {money(c.cost)}</span>
            {c.status === 'planned' && <span className="flex items-center gap-2"><Badge>geplant</Badge>{c.cancellable && <button className="btn btn-quiet min-h-11" onClick={() => void run(() => game.cancelCamp(c.activityId))}>Absagen</button>}</span>}
            {c.status === 'cancelled' && <Badge>abgesagt</Badge>}
            {c.result && <span className="num">Chemie {sign(c.result.chemistry)}, Fitness +{c.result.fitness}, Eingespieltheit +{c.result.familiarity}{c.result.injured > 0 ? `, ${c.result.injured} verletzt` : ''}</span>}
          </li>))}</ul>}
      </Card>
    </>
  );
}
