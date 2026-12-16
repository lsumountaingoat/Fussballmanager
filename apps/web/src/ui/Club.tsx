import { useMemo, useState } from 'react';
import type { CareerView, SquadPlayerView } from '@fm/game';
import { Crest } from './Crest.tsx';
import { date, money, number } from './format.ts';
import { FACILITY, FINANCE_STATUS, objectiveText, ORIGIN, PHILOSOPHY, PROFILE, ROLE, TRAIT } from './labels.ts';

const TABS = [['overview', 'Überblick'], ['squad', 'Kader'], ['market', 'Neue 18-Jährige'], ['history', 'Geschichte']] as const;
type Tab = (typeof TABS)[number][0];

/** Schwarz oder Weiss, je nachdem, was auf der Vereinsfarbe besser lesbar ist (WCAG-Kontrast). */
const readableOn = (hex: string): string => {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.057 ? '#ffffff' : '#10141c';
};

export function Club({ view, onBack, onExport }: { view: CareerView; onBack: () => void; onExport: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const { club, manager } = view;
  const ink = readableOn(club.primaryColor);
  return (
    <>
      <header style={{ background: club.primaryColor, color: ink }}>
        <div className="mx-auto max-w-5xl px-4 pb-6 pt-4">
          <div className="flex justify-between gap-3">
            <button className="btn border border-current/40" onClick={onBack}>Hauptmenü</button>
            <button className="btn border border-current/40" onClick={onExport}>Als Datei sichern</button>
          </div>
          <div className="mt-6 flex items-center gap-5">
            <Crest seed={club.crestSeed} primary={club.primaryColor} secondary={club.secondaryColor} label={club.shortName} size={96} title={`Wappen von ${club.name}`} />
            <div className="min-w-0">
              <h1 className="text-[30px] font-extrabold leading-[1.1] sm:text-[44px]">{club.name}</h1>
              <p className="mt-1">{club.league}, {club.region}</p>
              <p className="mt-1 text-sm">{date(view.gameDate)}</p>
            </div>
          </div>
        </div>
      </header>
      <nav aria-label="Bereiche" className="sticky top-0 z-10 border-b border-line bg-ground">
        <div className="mx-auto flex max-w-5xl overflow-x-auto px-2">
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} aria-current={tab === key ? 'page' : undefined} className={`min-h-12 shrink-0 border-b-[3px] px-3 font-bold ${tab === key ? 'border-primary text-ink' : 'border-transparent text-muted'}`}>{label}</button>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        {tab === 'overview' && <Overview view={view} />}
        {tab === 'squad' && <Squad players={club.squad} />}
        {tab === 'market' && <Market view={view} />}
        {tab === 'history' && <History view={view} />}
        <p className="mt-12 text-sm text-muted">{manager.name} ist seit dem {date(view.gameDate)} im Amt. Der Spieltag folgt in einer späteren Version.</p>
      </main>
    </>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="rounded-2xl bg-surface p-4"><p className="text-sm text-muted">{label}</p><p className="num mt-1 text-xl font-extrabold">{value}</p>{note && <p className="text-sm text-muted">{note}</p>}</div>;
}

function Overview({ view }: { view: CareerView }) {
  const { club, manager } = view;
  const status = FINANCE_STATUS[club.finance.status]!;
  const average = Math.round(club.squad.reduce((s, p) => s + p.overall, 0) / club.squad.length);
  return (
    <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-8">
        <section>
          <h2 className="text-xl font-bold">Was der Vorstand erwartet</h2>
          <ul className="mt-3 space-y-2">{club.objectives.map((o) => <li key={o.type} className="rounded-2xl bg-surface px-4 py-3">{objectiveText(o.type, o.targetValue, money)}</li>)}</ul>
        </section>
        <section>
          <h2 className="text-xl font-bold">Ausgangslage</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Figure label="Kaderstärke" value={`Ø ${average}`} note={club.strengthRank ? `Rang ${club.strengthRank.rank} von ${club.strengthRank.of} in der Liga` : undefined!} />
            <Figure label="Letzte Saison" value={club.lastSeason ? `${club.lastSeason.position}. Platz` : 'Reservepool'} note={club.lastSeason ? `${club.lastSeason.points} Punkte, ${club.lastSeason.league}` : 'aufgestiegen'} />
            <Figure label="Kontostand" value={money(club.finance.balance)} note={club.finance.debt > 0 ? `Schulden ${money(club.finance.debt)}` : 'schuldenfrei'} />
            <Figure label="Transferbudget" value={money(club.finance.transferBudget)} />
            <Figure label="Löhne pro Woche" value={money(club.finance.wages)} note={`Budget ${money(club.finance.wageBudget)}`} />
            <div className="rounded-2xl bg-surface p-4"><p className="text-sm text-muted">Finanzlage</p><p className={`mt-1 text-xl font-extrabold ${status.tone}`}>{status.label}</p></div>
          </div>
        </section>
      </div>
      <div className="space-y-8">
        <section>
          <h2 className="text-xl font-bold">Der Verein</h2>
          <dl className="mt-3 divide-y divide-line">
            {[['Charakter', PHILOSOPHY[club.philosophy as keyof typeof PHILOSOPHY]], ['Gegründet', String(club.foundedYear)], ['Stadion', `${club.stadium.name}, ${number(club.stadium.capacity)} Plätze`], ['Reputation', `${club.reputation} von 100`], ['Jugendspieler', String(club.youthCount)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="text-xl font-bold">Einrichtungen</h2>
          <dl className="mt-3 space-y-3">
            {Object.entries(club.facilities).map(([type, level]) => (
              <div key={type}><div className="flex justify-between text-sm"><dt>{FACILITY[type]}</dt><dd className="num text-muted">Stufe {level} von 10</dd></div><div className="mt-1 h-2 rounded-full bg-raised"><div className="h-2 rounded-full bg-info" style={{ width: `${level * 10}%` }} /></div></div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="text-xl font-bold">Rivalen</h2>
          <ul className="mt-3 space-y-2">{club.rivals.map((r) => <li key={r.name}><span className="font-semibold">{r.name}</span><span className="block text-sm text-muted">{ORIGIN[r.origin]}</span></li>)}</ul>
        </section>
        <section>
          <h2 className="text-xl font-bold">Du</h2>
          <p className="mt-2">{manager.name}, {manager.age}, {manager.nation}</p>
          <p className="text-sm text-muted">{PROFILE[manager.profile]!.title}, Level {manager.level}, Reputation {manager.reputation}, {manager.skillPoints} {manager.skillPoints === 1 ? 'Skillpunkt' : 'Skillpunkte'}</p>
        </section>
      </div>
    </div>
  );
}

type SortKey = 'position' | 'overall' | 'age' | 'weeklySalary' | 'marketValue';
const SORTS: readonly [SortKey, string][] = [['position', 'Position'], ['overall', 'Stärke'], ['age', 'Alter'], ['marketValue', 'Marktwert'], ['weeklySalary', 'Lohn']];
const tone = (overall: number, average: number): string => (overall >= average + 4 ? 'text-primary' : overall <= average - 6 ? 'text-muted' : 'text-ink');

function Squad({ players }: { players: readonly SquadPlayerView[] }) {
  const [sort, setSort] = useState<SortKey>('position');
  const average = players.reduce((s, p) => s + p.overall, 0) / players.length;
  const sorted = useMemo(() => (sort === 'position' ? players : [...players].sort((a, b) => b[sort] - a[sort])), [players, sort]);
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{players.length} Profis</h2>
        <label className="flex items-center gap-2 text-sm text-muted"><span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Sortieren nach</span><select id="sort" className="field w-auto" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {sorted.map((p) => (
          <li key={p.playerId} className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-x-3 py-3 sm:grid-cols-[52px_minmax(0,1.4fr)_minmax(0,1fr)_130px_52px]">
            <span className="rounded-lg bg-raised py-1 text-center text-sm font-bold">{p.position}</span>
            <div>
              <p className="font-bold leading-snug">{p.name}{p.isCaptain && <span className="ml-2 rounded bg-warn px-1.5 text-xs font-extrabold text-[#2b1d00]">Kapitän</span>}</p>
              <p className="text-sm text-muted">{p.age} Jahre, {p.nation}</p>
              <p className="num text-sm text-muted sm:hidden">{ROLE[p.role]}, {money(p.marketValue)}, bis {p.contractUntil.slice(0, 4)}</p>
            </div>
            <div className="hidden text-sm sm:block"><p>{ROLE[p.role]}</p><p className="text-muted">{p.traits.map((t) => TRAIT[t]).join(', ')}</p></div>
            <div className="num hidden text-right text-sm sm:block"><p>{money(p.marketValue)}</p><p className="text-muted">bis {p.contractUntil.slice(0, 4)}</p></div>
            <span className={`num text-right text-2xl font-extrabold ${tone(p.overall, average)}`}><span className="sr-only">Stärke </span>{p.overall}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Market({ view }: { view: CareerView }) {
  return (
    <section>
      <h2 className="text-xl font-bold">{view.marketYouth.length} neue 18-Jährige ohne Verein</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">Sie sind diesen Sommer neu auf dem Markt. Wie weit sie es bringen, weiss niemand. Verpflichten kannst du sie, sobald Transfers im Spiel sind.</p>
      <ul className="mt-4 divide-y divide-line">
        {view.marketYouth.map((p) => (
          <li key={p.playerId} className="grid grid-cols-[52px_minmax(0,1fr)_44px] items-center gap-3 py-3"><span className="rounded-lg bg-raised py-1 text-center text-sm font-bold">{p.position}</span><div><p className="font-bold leading-snug">{p.name}</p><p className="text-sm text-muted">{p.nation}</p></div><span className="num text-right text-2xl font-extrabold"><span className="sr-only">Stärke </span>{p.overall}</span></li>
        ))}
      </ul>
    </section>
  );
}

function History({ view }: { view: CareerView }) {
  const { club } = view;
  return (
    <section>
      <h2 className="text-xl font-bold">Seit {club.foundedYear}</h2>
      {club.honours.length === 0 ? <p className="mt-2 text-muted">Keine Titel, keine Legenden. Das kannst du ändern.</p> : (
        <ol className="mt-4 divide-y divide-line">{club.honours.map((h) => <li key={h.description} className="grid grid-cols-[64px_1fr] gap-3 py-3"><span className="num font-extrabold">{h.year}</span><span>{h.description}</span></li>)}</ol>
      )}
      <p className="mt-8 text-sm text-muted">Deine Welt: {number(view.world.clubs)} Vereine, {number(view.world.players)} bekannte Spieler, davon {view.world.freeAgents} ohne Verein.</p>
    </section>
  );
}
