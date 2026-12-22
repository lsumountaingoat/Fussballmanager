import { useMemo, useState } from 'react';
import type { SquadRow } from '@fm/game';
import { game } from '../client.ts';
import { money } from '../ui/format.ts';
import { ATTRIBUTE, POSITION_GROUPS, ROLE, STATUS } from '../ui/labels.ts';
import { Badge, Card, Loading, PageTitle, PlayerLink, Tag, useNav, useView } from '../ui/kit.tsx';

type SortKey = 'position' | 'overall' | 'age' | 'form' | 'fitness' | 'morale' | 'marketValue' | 'weeklySalary' | 'contractUntil';
const SORTS: readonly [SortKey, string][] = [['position', 'Position'], ['overall', 'Stärke'], ['age', 'Alter'], ['form', 'Form'], ['fitness', 'Fitness'], ['morale', 'Moral'], ['marketValue', 'Marktwert'], ['weeklySalary', 'Lohn'], ['contractUntil', 'Vertrag']];
const statusTone = (s: SquadRow['status']): 'good' | 'warn' | 'bad' => (s === 'ok' ? 'good' : s === 'tired' ? 'warn' : 'bad');

export function SquadPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.squad());
  const [sort, setSort] = useState<SortKey>('position');
  const [group, setGroup] = useState('all');
  const [only, setOnly] = useState<'all' | 'available' | 'unavailable'>('all');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<readonly number[]>([]);
  const [compare, setCompare] = useState(false);
  const players = data?.players;
  const shown = useMemo(() => {
    if (!players) return [];
    const needle = search.trim().toLowerCase();
    const inGroup = POSITION_GROUPS.find(([name]) => name === group)?.[1];
    const rows = players.filter((p) => (!inGroup || inGroup.includes(p.position)) && (only === 'all' || (only === 'available') === (p.status === 'ok' || p.status === 'tired')) && (!needle || p.name.toLowerCase().includes(needle)));
    return sort === 'position' ? rows : [...rows].sort((a, b) => (sort === 'contractUntil' ? (a.contractUntil < b.contractUntil ? -1 : 1) : sort === 'age' ? a.age - b.age : b[sort] - a[sort]));
  }, [players, sort, group, only, search]);
  if (!data || !players) return <Loading error={error} />;
  const toggle = (id: number): void => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  return (
    <>
      <PageTitle sub={`${players.length} Profis, ${data.youth} Jugendspieler`}>Kader</PageTitle>
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="sr-only" htmlFor="search">Spieler suchen</label>
        <input id="search" className="field" type="search" placeholder="Spieler suchen" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="sr-only" htmlFor="group">Position</label>
        <select id="group" className="field sm:w-auto" value={group} onChange={(e) => setGroup(e.target.value)}><option value="all">Alle Positionen</option>{POSITION_GROUPS.map(([n]) => <option key={n}>{n}</option>)}</select>
        <label className="sr-only" htmlFor="only">Verfügbarkeit</label>
        <select id="only" className="field sm:w-auto" value={only} onChange={(e) => setOnly(e.target.value as typeof only)}><option value="all">Alle</option><option value="available">Einsatzbereit</option><option value="unavailable">Verletzt oder gesperrt</option></select>
        <label className="sr-only" htmlFor="sort">Sortieren nach</label>
        <select id="sort" className="field sm:w-auto" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{SORTS.map(([k, l]) => <option key={k} value={k}>Nach {l}</option>)}</select>
      </div>
      {chosen.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-raised p-3">
          <span>{chosen.length} ausgewählt</span>
          <button className="btn btn-primary min-h-10" disabled={chosen.length < 2} onClick={() => setCompare(true)}>Vergleichen</button>
          <button className="btn btn-quiet min-h-10" onClick={() => setChosen([])}>Auswahl aufheben</button>
          {chosen.length < 2 && <span className="text-sm text-muted">Wähle mindestens zwei Spieler, höchstens drei.</span>}
        </div>
      )}
      {compare && chosen.length >= 2 && <Compare ids={chosen} onClose={() => setCompare(false)} />}
      <Card className="!p-0">
        <div className="hidden grid-cols-[28px_52px_minmax(0,1.6fr)_44px_52px_52px_52px_88px_72px] items-center gap-2 border-b border-line px-3 py-2 text-xs text-muted md:grid"><span /><span>Pos.</span><span>Spieler</span><span className="text-right">Alter</span><span className="text-right">Stärke</span><span className="text-right">Fitness</span><span className="text-right">Form</span><span className="text-right">Marktwert</span><span className="text-right">Vertrag</span></div>
        <ul className="divide-y divide-line">
          {shown.map((p) => (
            <li key={p.playerId} className="grid grid-cols-[28px_52px_minmax(0,1fr)_44px] items-center gap-x-2 px-3 py-2.5 md:grid-cols-[28px_52px_minmax(0,1.6fr)_44px_52px_52px_52px_88px_72px]">
              <input type="checkbox" className="h-5 w-5" aria-label={`${p.name} auswählen`} checked={chosen.includes(p.playerId)} onChange={() => toggle(p.playerId)} />
              <Tag position={p.position} />
              <div className="min-w-0">
                <p className="leading-snug"><PlayerLink id={p.playerId} name={p.name} />{p.isCaptain && <span className="ml-2"><Badge tone="warn">Kapitän</Badge></span>}{p.status !== 'ok' && <span className="ml-2"><Badge tone={statusTone(p.status)}>{STATUS[p.status]}</Badge></span>}{p.inLineup && <span className="ml-2"><Badge tone="info">{p.inLineup === 'start' ? 'Startelf' : 'Bank'}</Badge></span>}</p>
                <p className="text-sm text-muted">{p.nation}, {ROLE[p.role]}{p.note ? `, ${p.note}` : ''}</p>
                <p className="num text-sm text-muted md:hidden">{p.age} J., Fitness {p.fitness}, Form {p.form}, {money(p.marketValue)}</p>
              </div>
              <span className="num hidden text-right md:block">{p.age}</span>
              <span className="num text-right text-xl font-extrabold md:text-right"><span className="sr-only">Stärke </span>{p.overall}</span>
              <span className="num hidden text-right md:block">{p.fitness}</span>
              <span className="num hidden text-right md:block">{p.form}</span>
              <span className="num hidden text-right text-sm md:block">{money(p.marketValue)}</span>
              <span className="num hidden text-right text-sm md:block">{p.contractUntil.slice(0, 4)}</span>
            </li>
          ))}
        </ul>
        {shown.length === 0 && <p className="p-4 text-muted">Kein Spieler passt zu diesen Filtern.</p>}
      </Card>
      <button className="sr-only" onClick={() => nav.bump()}>Aktualisieren</button>
    </>
  );
}

function Compare({ ids, onClose }: { ids: readonly number[]; onClose: () => void }) {
  const { data, error } = useView(() => Promise.all(ids.map((id) => game.player(id))), [ids.join(',')]);
  if (!data) return <Loading error={error} />;
  const players = data.filter((p): p is NonNullable<typeof p> => p !== null);
  const best = (values: number[], higher = true): number => (higher ? Math.max(...values) : Math.min(...values));
  const rows: [string, (p: (typeof players)[number]) => number, ('money' | undefined)?, boolean?][] = [
    ['Stärke', (p) => p.overall], ['Alter', (p) => p.age, undefined, false], ['Fitness', (p) => p.condition.fitness], ['Moral', (p) => p.condition.morale], ['Form', (p) => p.condition.form], ['Marktwert', (p) => p.marketValue, 'money'],
    ['Lohn pro Woche', (p) => p.contract?.weeklySalary ?? 0, 'money', false], ['Spiele', (p) => p.seasonStats.reduce((s, x) => s + x.appearances, 0)], ['Tore', (p) => p.seasonStats.reduce((s, x) => s + x.goals, 0)], ['Assists', (p) => p.seasonStats.reduce((s, x) => s + x.assists, 0)],
  ];
  const attributes = players[0]?.attributes?.map((a) => a.attribute) ?? [];
  return (
    <Card title="Vergleich" className="mb-4" action={<button className="btn btn-quiet min-h-10" onClick={onClose}>Schliessen</button>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead><tr><th className="py-2 text-left font-normal text-muted"><span className="sr-only">Wert</span></th>{players.map((p) => <th key={p.playerId} className="py-2 text-right">{p.name}<br /><span className="font-normal text-muted">{p.position}</span></th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map(([label, get, kind, higher]) => {
              const values = players.map(get);
              const top = best(values, higher !== false);
              return <tr key={label}><th className="py-1.5 text-left font-normal text-muted">{label}</th>{players.map((p, i) => <td key={p.playerId} className={`num py-1.5 text-right ${values[i] === top && values.some((v) => v !== top) ? 'font-extrabold text-primary' : ''}`}>{kind === 'money' ? money(values[i]!) : values[i]}</td>)}</tr>;
            })}
            {attributes.map((attribute) => {
              const values = players.map((p) => p.attributes?.find((a) => a.attribute === attribute)?.value ?? 0);
              const top = Math.max(...values);
              return <tr key={attribute}><th className="py-1.5 text-left font-normal text-muted">{ATTRIBUTE[attribute]}</th>{players.map((p, i) => <td key={p.playerId} className={`num py-1.5 text-right ${values[i] === top && values.some((v) => v !== top) ? 'font-extrabold text-primary' : ''}`}>{values[i]}</td>)}</tr>;
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
