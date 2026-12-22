import { useState } from 'react';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { ATTRIBUTE, ATTRIBUTE_GROUP, GOAL, ROLE, STATUS, TRAIT } from '../ui/labels.ts';
import { LoanCard, RenewalCard } from './ContractCards.tsx';
import { TransferTab } from './TransferTab.tsx';
import { Badge, Card, ClubLink, Loading, Meter, PageTitle, Tabs, Tag, useNav, useView } from '../ui/kit.tsx';

const TABS = [['overview', 'Überblick'], ['attributes', 'Attribute'], ['development', 'Entwicklung'], ['performance', 'Leistung'], ['contract', 'Vertrag'], ['career', 'Karriere']] as const;
const TABS_OTHER = [...TABS.slice(0, 5), ['transfer', 'Transfer'], TABS[5]] as const;
const EVENT: Record<string, string> = { debut: 'Debüt', transfer: 'Wechsel', title: 'Titel', injury: 'Verletzung', award: 'Auszeichnung', milestone: 'Meilenstein', retirement: 'Rücktritt' };

export function PlayerPage({ id }: { id: number }) {
  const nav = useNav();
  const [tab, setTab] = useState<(typeof TABS_OTHER)[number][0]>('overview');
  const { data: p, error } = useView(() => game.player(id), [id]);
  if (!p) return <Loading error={error} />;
  const totals = p.seasonStats.reduce((t, s) => ({ apps: t.apps + s.appearances, goals: t.goals + s.goals, assists: t.assists + s.assists, minutes: t.minutes + s.minutes }), { apps: 0, goals: 0, assists: 0, minutes: 0 });
  return (
    <>
      <button className="mb-3 min-h-10 font-bold text-info" onClick={nav.back}>Zurück</button>
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-4">
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-raised text-3xl font-extrabold" aria-label={`Stärke ${p.overall}`}><span className="num">{p.overall}</span></div>
        <div className="min-w-0 flex-1">
          <PageTitle sub={`${p.age} Jahre, ${p.nation}, ${p.height} cm, ${p.foot === 'left' ? 'links' : p.foot === 'right' ? 'rechts' : 'beidfüssig'}`}>{p.name}</PageTitle>
          <div className="-mt-3 flex flex-wrap items-center gap-2"><Tag position={p.position} />{p.secondary.map((s) => <Tag key={s} position={s} />)}{p.club ? <ClubLink club={p.club} bold /> : <span className="text-muted">ohne Verein</span>}{p.status !== 'ok' && <Badge tone={p.status === 'tired' ? 'warn' : 'bad'}>{STATUS[p.status]}</Badge>}</div>
        </div>
        <div className="text-right"><p className="text-sm text-muted">Marktwert</p><p className="num text-xl font-extrabold">{money(p.marketValue)}</p>{p.contract && <p className="text-sm text-muted">Vertrag bis {date(p.contract.end)}</p>}</div>
      </div>
      <Tabs label="Bereiche des Spielerprofils" tabs={p.own ? TABS : TABS_OTHER} value={tab} onChange={setTab} />
      {tab === 'transfer' && <TransferTab id={id} marketValue={p.marketValue} />}
      {tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Zustand"><div className="space-y-3"><Meter label="Fitness" value={p.condition.fitness} /><Meter label="Moral" value={p.condition.morale} /><Meter label="Form" value={p.condition.form} /></div>{p.note && <p className="mt-3 text-sm text-warn">{p.note}</p>}</Card>
          <Card title="Rolle und Charakter">
            <p>{p.contract ? ROLE[p.contract.role] : 'Keine Rolle, ohne Verein'}</p>
            <p className="mt-1 text-sm text-muted">{p.traits.length === 0 ? 'Keine auffälligen Eigenschaften' : p.traits.map((t) => TRAIT[t] ?? t).join(', ')}</p>
            {p.goals && p.goals.length > 0 && (
              <div className="mt-3"><p className="text-sm font-bold">Karriereziele</p>
                <ul className="mt-1 space-y-1 text-sm">{p.goals.map((g) => <li key={g.type} className="flex items-center justify-between gap-2"><span>{GOAL[g.type] ?? g.type}{g.priority === 1 ? ' (wichtig)' : ''}</span><Badge tone={g.state === 'met' ? 'good' : g.state === 'unmet' ? 'warn' : 'quiet'}>{g.state === 'met' ? 'erfüllt' : g.state === 'unmet' ? 'offen' : 'unklar'}</Badge></li>)}</ul></div>
            )}
            {!p.own && <p className="mt-3 text-sm text-muted">Das Potenzial fremder Spieler zeigen Scouting-Berichte im Reiter «Transfer».</p>}
          </Card>
          <Card title="Letzte Leistungen" className="md:col-span-2">
            {p.recent.length === 0 ? <p className="text-muted">Noch kein Einsatz in dieser Saison.</p> : (
              <table className="w-full text-sm"><caption className="sr-only">Letzte Einsätze</caption><thead><tr className="text-left text-muted"><th className="py-1 font-normal">Datum</th><th className="font-normal">Gegner</th><th className="text-right font-normal">Min.</th><th className="text-right font-normal">Tore</th><th className="text-right font-normal">Note</th></tr></thead>
              <tbody>{p.recent.map((r) => <tr key={r.date + r.opponent} className="border-t border-line"><td className="num py-1.5">{r.date.slice(5).split('-').reverse().join('.')}</td><td>{r.opponent}</td><td className="num text-right">{r.minutes}</td><td className="num text-right">{r.goals}</td><td className="num text-right font-bold">{r.rating.toFixed(1)}</td></tr>)}</tbody></table>
            )}
          </Card>
        </div>
      )}
      {tab === 'attributes' && (p.attributes ? (
        <div className="grid gap-4 md:grid-cols-2">
          {(['technical', 'mental', 'physical', 'goalkeeping'] as const).map((group) => (
            <Card key={group} title={ATTRIBUTE_GROUP[group]!}>
              <div className="space-y-2.5">{p.attributes!.filter((a) => a.group === group).map((a) => <Meter key={a.attribute} label={ATTRIBUTE[a.attribute]!} value={a.value} max={100} goodAbove={70} badBelow={35} />)}</div>
            </Card>
          ))}
        </div>
      ) : <Card><p>Die Attribute fremder Spieler siehst du nicht. Scouting-Berichte mit Spannen für Stärke und Potenzial findest du im Reiter «Transfer».</p></Card>)}
      {tab === 'development' && (
        <Card title="Entwicklung">
          {p.development.length === 0 ? <p className="text-muted">Die Entwicklung wird jeweils am Saisonende festgehalten. Bisher gibt es noch keinen Eintrag.</p> : (
            <ul className="divide-y divide-line">{p.development.map((d) => <li key={d.season} className="flex justify-between py-2"><span>Saison {d.season}/{String(d.season + 1).slice(2)}</span><span className="num font-bold">Stärke {d.overall}</span></li>)}</ul>
          )}
          <p className="mt-3 text-sm text-muted">Wie weit {p.name.split(' ')[0]} kommen kann, weiss niemand genau. Das bleibt auch dir verborgen.</p>
        </Card>
      )}
      {tab === 'performance' && (
        <Card title="Saison">
          {p.seasonStats.length === 0 ? <p className="text-muted">Noch kein Einsatz in dieser Saison.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead><tr className="text-left text-muted"><th className="py-1 font-normal">Wettbewerb</th><th className="text-right font-normal">Spiele</th><th className="text-right font-normal">Min.</th><th className="text-right font-normal">Tore</th><th className="text-right font-normal">Assists</th><th className="text-right font-normal">Karten</th><th className="text-right font-normal">Note</th></tr></thead>
              <tbody>{p.seasonStats.map((s) => <tr key={s.competition} className="border-t border-line"><td className="py-1.5">{s.competition}</td><td className="num text-right">{s.appearances}</td><td className="num text-right">{s.minutes}</td><td className="num text-right">{s.goals}</td><td className="num text-right">{s.assists}</td><td className="num text-right">{s.yellow} / {s.red}</td><td className="num text-right font-bold">{s.rating?.toFixed(1) ?? '–'}</td></tr>)}
              <tr className="border-t border-line font-bold"><td className="py-1.5">Gesamt</td><td className="num text-right">{totals.apps}</td><td className="num text-right">{totals.minutes}</td><td className="num text-right">{totals.goals}</td><td className="num text-right">{totals.assists}</td><td /><td /></tr></tbody></table></div>
          )}
        </Card>
      )}
      {tab === 'contract' && (p.contract ? (
        <div className="grid gap-4 md:grid-cols-2">
        <Card title="Vertrag">
          <dl className="divide-y divide-line">{([['Lohn pro Woche', money(p.contract.weeklySalary)], ['Beginn', date(p.contract.start)], ['Ende', date(p.contract.end)], ['Rolle', ROLE[p.contract.role]!], ['Ausstiegsklausel', p.contract.releaseClause ? money(p.contract.releaseClause) : 'keine'], ['Antrittsprämie', money(p.contract.signingBonus)], ['Prämie pro Einsatz', money(p.contract.appearanceBonus)], ['Prämie pro Tor', money(p.contract.goalBonus)]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted">{k}</dt><dd className="num font-semibold">{v}</dd></div>)}</dl>
        </Card>
        {p.own && <RenewalCard id={id} />}
        {p.own && <LoanCard id={id} />}
        </div>
      ) : <Card><p>{p.name} hat keinen Vertrag.</p></Card>)}
      {tab === 'career' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Stationen und Ereignisse">{p.career.length === 0 ? <p className="text-muted">Noch keine Einträge.</p> : <ul className="divide-y divide-line">{p.career.map((e, i) => <li key={i} className="py-2"><p className="text-sm text-muted">{date(e.date)}, {EVENT[e.type] ?? e.type}</p><p>{e.description}</p></li>)}</ul>}</Card>
          <Card title="Verletzungen">{p.injuries.length === 0 ? <p className="text-muted">Keine bekannten Verletzungen.</p> : <ul className="divide-y divide-line">{p.injuries.map((i, k) => <li key={k} className="py-2"><p>{i.type}{i.active && <span className="ml-2"><Badge tone="bad">aktuell</Badge></span>}</p><p className="text-sm text-muted">{date(i.from)} bis {date(i.to)}</p></li>)}</ul>}</Card>
        </div>
      )}
    </>
  );
}
