import type { CareerView } from '@fm/game';
import { money, number } from './format.ts';
import { FACILITY, FINANCE_STATUS, objectiveText, ORIGIN, PHILOSOPHY, PROFILE } from './labels.ts';

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="rounded-2xl bg-surface p-4"><p className="text-sm text-muted">{label}</p><p className="num mt-1 text-xl font-extrabold">{value}</p>{note && <p className="text-sm text-muted">{note}</p>}</div>;
}

export function Overview({ view }: { view: CareerView }) {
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

export function Market({ view }: { view: CareerView }) {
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

export function History({ view }: { view: CareerView }) {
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
