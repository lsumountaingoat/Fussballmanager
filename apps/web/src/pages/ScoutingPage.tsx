import { useState } from 'react';
import type { MarketRow } from '@fm/game';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { AVAILABILITY, TAG_LABEL } from '../ui/labels.ts';
import { Badge, Card, ClubLink, Loading, PageTitle, PlayerLink, Tabs, Tag, useNav, useView } from '../ui/kit.tsx';

const POSITIONS = ['TW', 'IV', 'LV', 'RV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST'] as const;

export function ScoutingPage() {
  const nav = useNav();
  const [tab, setTab] = useState<'scouts' | 'reports' | 'watch'>('scouts');
  const { data, error } = useView(() => game.scouting());
  const [form, setForm] = useState({ staffId: '', region: 'south_america', weeks: 4, position: '', maxAge: '21', minOverall: '' });
  const [problem, setProblem] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const free = data.scouts.filter((s) => s.busyUntil === null);
  const send = async (): Promise<void> => {
    setProblem(null);
    try {
      await game.assignScout({ staffId: Number(form.staffId), weeks: form.weeks, criteria: { region: form.region, ...(form.position ? { position: form.position } : {}), ...(form.maxAge ? { maxAge: Number(form.maxAge) } : {}), ...(form.minOverall ? { minOverall: Number(form.minOverall) } : {}) } });
      nav.bump();
    } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <>
      <PageTitle sub={`Scoutingnetzwerk Stufe ${data.scoutingLevel}. Berichte zeigen Spannen, nie den genauen Wert.`}>Scouting</PageTitle>
      <Tabs label="Scouting" tabs={[['scouts', 'Scouts und Aufträge'], ['reports', `Berichte (${data.reports.length})`], ['watch', `Beobachtungsliste (${data.shortlist.length})`]] as const} value={tab} onChange={setTab} />
      {tab === 'scouts' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Neuer Suchauftrag">
            <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <label className="col-span-2 text-sm text-muted">Scout<select className="field mt-1" value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })}><option value="">wählen</option>{free.map((s) => <option key={s.staffId} value={s.staffId}>{s.name}</option>)}</select></label>
              <label className="text-sm text-muted">Region<select className="field mt-1" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>{data.regions.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></label>
              <label className="text-sm text-muted">Dauer<select className="field mt-1" value={form.weeks} onChange={(e) => setForm({ ...form, weeks: Number(e.target.value) })}>{data.durations.map((d) => <option key={d.weeks} value={d.weeks}>{d.weeks} Wo.: {d.label}</option>)}</select></label>
              <label className="text-sm text-muted">Position<select className="field mt-1" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}><option value="">alle</option>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></label>
              <label className="text-sm text-muted">Höchstalter<input className="field mt-1" inputMode="numeric" value={form.maxAge} onChange={(e) => setForm({ ...form, maxAge: e.target.value.replace(/\D/g, '') })} /></label>
              <label className="text-sm text-muted">Mindeststärke<input className="field mt-1" inputMode="numeric" value={form.minOverall} onChange={(e) => setForm({ ...form, minOverall: e.target.value.replace(/\D/g, '') })} /></label>
              <p className="col-span-2 text-sm text-muted">Kosten: ab {money((data.regions.find((r) => r.key === form.region)?.costPerWeek ?? 0) * form.weeks)}</p>
              <button className="btn btn-primary col-span-2" type="submit" disabled={form.staffId === ''}>Scout losschicken</button>
              {problem && <p role="alert" className="col-span-2 font-semibold text-danger">{problem}</p>}
            </form>
          </Card>
          <Card title="Deine Scouts">
            <ul className="space-y-3">{data.scouts.map((s) => (
              <li key={s.staffId} className="rounded-xl bg-raised p-3">
                <p className="font-bold">{s.name} <span className="text-sm font-normal text-muted">{s.role === 'head_scout' ? 'Chefscout' : 'Scout'}</span></p>
                <p className="num text-sm text-muted">Talent {s.talent}, Fähigkeiten {s.ability}, Erfahrung {s.experience}</p>
                <p className="text-sm text-muted">Beste Regionen: {[...s.regions].sort((a, b) => b.knowledge - a.knowledge).slice(0, 2).map((r) => `${r.name} ${r.knowledge}`).join(', ')}</p>
                <p className="mt-1 text-sm">{s.task ? `${s.task}, zurück am ${date(s.busyUntil!)}` : 'Verfügbar'}</p>
              </li>
            ))}</ul>
          </Card>
          <Card title="Aufträge" className="md:col-span-2">
            {data.assignments.length === 0 ? <p className="text-muted">Noch keine Aufträge.</p> : (
              <ul className="divide-y divide-line">{data.assignments.map((a) => (
                <li key={a.assignmentId} className="flex flex-wrap items-center gap-2 py-2"><span className="min-w-0 flex-1">{a.target ? `Beobachtung von ${a.target}` : `Suche in ${a.region}`}, {a.scout}</span><Badge tone={a.status === 'active' ? 'info' : 'quiet'}>{a.status === 'active' ? `bis ${date(a.endDate)}` : a.status === 'completed' ? 'fertig' : 'abgebrochen'}</Badge><span className="num text-sm text-muted">{money(a.cost)}</span>
                  {a.status === 'active' && <button className="btn btn-quiet min-h-9 px-3" onClick={() => void game.cancelScout(a.assignmentId).then(nav.bump)}>Abbrechen</button>}</li>
              ))}</ul>
            )}
          </Card>
        </div>
      )}
      {tab === 'reports' && <Rows rows={data.reports} empty="Noch keine Berichte. Schicke einen Scout los." />}
      {tab === 'watch' && <Rows rows={data.shortlist} empty="Die Beobachtungsliste ist leer. Markiere Spieler in ihrem Profil im Reiter «Transfer»." />}
    </>
  );
}

function Rows({ rows, empty }: { rows: readonly MarketRow[]; empty: string }) {
  if (rows.length === 0) return <Card><p className="text-muted">{empty}</p></Card>;
  return (
    <ul className="space-y-2">{rows.map((r) => (
      <li key={r.playerId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-3">
        <Tag position={r.position} />
        <div className="min-w-0 flex-1"><p><PlayerLink id={r.playerId} name={r.name} /> <span className="text-sm text-muted">{r.age} J., {r.nationCode}</span></p>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">{r.club ? <ClubLink club={r.club} crest={20} /> : <span>{AVAILABILITY[r.availability]}</span>}{r.talentTag && <Badge tone="warn">{TAG_LABEL[r.talentTag]}</Badge>}{r.priority !== null && <Badge>Priorität {r.priority}</Badge>}</p></div>
        <div className="text-right"><p className="num font-extrabold">{r.overall ?? (r.overallRange ? `${r.overallRange[0]}–${r.overallRange[1]}` : '?')}</p><p className="num text-sm text-muted">Potenzial {r.potentialRange ? `${r.potentialRange[0]}–${r.potentialRange[1]}` : '?'}</p></div>
      </li>
    ))}</ul>
  );
}
