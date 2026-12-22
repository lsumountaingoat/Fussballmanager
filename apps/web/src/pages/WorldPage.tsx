import { useEffect, useState } from 'react';
import type { WorldClubRow } from '@fm/game';
import { game } from '../client.ts';
import { number } from '../ui/format.ts';
import { FINANCE_STATUS } from '../ui/labels.ts';
import { Card, ClubLink, Loading, PageTitle, Tabs, useNav, useView } from '../ui/kit.tsx';

const TABS = [['countries', 'Länder'], ['leagues', 'Ligen'], ['clubs', 'Vereine'], ['players', 'Spieler'], ['history', 'Geschichte']] as const;
type Tab = (typeof TABS)[number][0];
const KIND: Record<string, string> = { diamond_league: 'Diamond League', gold_league: 'Gold League', league_title: 'Meister', cup: 'Pokal' };

function Clubs({ countries }: { countries: readonly { key: string; name: string }[] }) {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [finance, setFinance] = useState('');
  const [minReputation, setMinReputation] = useState(0);
  const [rows, setRows] = useState<readonly WorldClubRow[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const filter = { ...(name ? { name } : {}), ...(country ? { country } : {}), ...(finance ? { finance } : {}), ...(minReputation > 0 ? { minReputation } : {}) };
  useEffect(() => {
    let live = true;
    game.worldClubs(filter).then((r) => { if (live) { setRows(r.rows); setTotal(r.total); } }).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Das hat nicht geklappt.'));
    return () => { live = false; };
  }, [name, country, finance, minReputation]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = async (): Promise<void> => { const r = await game.worldClubs({ ...filter, offset: rows.length }); setRows([...rows, ...r.rows]); };
  return (
    <>
      <Card>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="block text-sm font-bold">Name<input className="field mt-1 w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="Verein suchen" /></label>
          <label className="block text-sm font-bold">Land<select className="field mt-1 w-full" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">Alle</option>{countries.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
          <label className="block text-sm font-bold">Finanzen<select className="field mt-1 w-full" value={finance} onChange={(e) => setFinance(e.target.value)}><option value="">Alle</option>{Object.entries(FINANCE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label className="block text-sm font-bold">Ruf ab<select className="field mt-1 w-full" value={minReputation} onChange={(e) => setMinReputation(Number(e.target.value))}>{[0, 30, 45, 60, 75].map((v) => <option key={v} value={v}>{v === 0 ? 'Egal' : v}</option>)}</select></label>
        </div>
      </Card>
      {error && <p role="alert" className="my-3 text-sm text-bad">{error}</p>}
      <p className="my-3 text-sm text-muted">{number(total)} Vereine</p>
      <ul className="space-y-2">{rows.map((r) => (
        <li key={r.club.clubId} className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-3">
          <div className="min-w-0"><ClubLink club={r.club} bold /><p className="text-sm text-muted">{r.league}</p></div>
          <div className="shrink-0 text-right text-sm"><p className="num">Ruf {r.reputation}</p><p className={FINANCE_STATUS[r.finance]?.tone}>{FINANCE_STATUS[r.finance]?.label}</p><p className="num text-muted">{number(r.capacity)} Plätze</p></div>
        </li>
      ))}</ul>
      {rows.length < total && <button className="btn btn-quiet mt-3 min-h-11" onClick={() => void more()}>Mehr anzeigen</button>}
    </>
  );
}

export function WorldPage() {
  const nav = useNav();
  const [tab, setTab] = useState<Tab>('countries');
  const { data, error } = useView(() => game.world());
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageTitle sub="Alle Länder, Ligen und Vereine der Spielwelt">Welt</PageTitle>
      <Tabs label="Bereich" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'countries' && (
        <ul className="space-y-2">{data.countries.map((c) => (
          <li key={c.key} className="rounded-2xl bg-surface p-4">
            <div className="flex items-baseline justify-between"><b>{c.name}</b><span className="num text-sm text-muted">Ruf {c.reputation}</span></div>
            <p className="mt-1 text-sm text-muted">{c.leagues} Ligen, {c.clubs} Vereine, Fussballqualität {c.quality}</p>
            <p className="mt-1 text-sm">Internationale Titel: <b className="num">{c.internationalTitles}</b>{c.coefficient !== null && <> · Koeffizient (5 Saisons): <b className="num">{c.coefficient}</b></>}</p>
          </li>
        ))}</ul>
      )}
      {tab === 'leagues' && (
        <ul className="space-y-2">{data.leagues.map((l) => (
          <li key={l.key} className="rounded-2xl bg-surface p-4">
            <div className="flex items-baseline justify-between gap-2"><b>{l.name}</b><span className="num text-sm text-muted">Ruf {l.reputation}</span></div>
            <p className="text-sm text-muted">{l.country}, Stufe {l.division}, {l.clubs} Vereine</p>
            <p className="mt-1 text-sm">{l.champion ? <>Letzter Meister: <ClubLink club={l.champion} /> ({l.championYear}/{String((l.championYear ?? 0) + 1).slice(2)})</> : 'Noch kein Meister'}</p>
            <button className="btn btn-quiet mt-2" onClick={() => nav.go({ name: 'competitions', key: l.key })}>Tabelle</button>
          </li>
        ))}</ul>
      )}
      {tab === 'clubs' && <Clubs countries={data.countries} />}
      {tab === 'players' && (
        <Card title="Spielerdatenbank"><p className="text-sm text-muted">Die weltweite Spielersuche steht bei den Transfers. Dort zeigen Scouting-Berichte, was du über fremde Spieler wissen darfst, auch zum Potenzial.</p><button className="btn btn-primary mt-3 min-h-11" onClick={() => nav.go({ name: 'transfers', tab: 'search' })}>Zur Spielersuche</button></Card>
      )}
      {tab === 'history' && (data.history.length === 0 ? <Card><p className="text-muted">Noch keine abgeschlossene Saison.</p></Card> : (
        <ul className="space-y-3">{data.history.map((h) => (
          <li key={h.year} className="rounded-2xl bg-surface p-4"><b>Saison {h.year}/{String(h.year + 1).slice(2)}</b>
            <ul className="mt-2 space-y-1 text-sm">{h.titles.map((t) => <li key={`${t.kind}${t.description}`} className="flex items-center justify-between gap-2"><span className="min-w-0">{KIND[t.kind]}: {t.description}</span><ClubLink club={t.club} crest={20} /></li>)}</ul></li>
        ))}</ul>
      ))}
    </>
  );
}
