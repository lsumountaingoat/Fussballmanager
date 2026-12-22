import { game } from '../client.ts';
import { money } from '../ui/format.ts';
import { FINANCE_STATUS, FINANCE_TYPE } from '../ui/labels.ts';
import { Card, Loading, PageTitle, useView } from '../ui/kit.tsx';

const monthName = (m: string): string => new Intl.DateTimeFormat('de-CH', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

export function FinancePage() {
  const { data, error } = useView(() => game.finance());
  if (!data) return <Loading error={error} />;
  const status = FINANCE_STATUS[data.status]!;
  const income = data.byType.filter((x) => x.amount > 0);
  const expenses = data.byType.filter((x) => x.amount < 0);
  const max = Math.max(1, ...data.months.map((m) => Math.max(m.income, m.expenses)));
  const W = 640, H = 220, pad = 36, step = (W - pad * 2) / Math.max(1, data.months.length);
  const balances = data.months.map((m) => m.balanceAfter);
  const lo = Math.min(0, ...balances), hi = Math.max(1, ...balances);
  const y = (v: number): number => H - 24 - ((v - lo) / (hi - lo || 1)) * (H - 48);
  const line = data.months.map((m, i) => `${i === 0 ? 'M' : 'L'}${(pad + step * (i + 0.5)).toFixed(1)} ${y(m.balanceAfter).toFixed(1)}`).join(' ');
  return (
    <>
      <PageTitle sub={<span>Finanzlage: <b className={status.tone}>{status.label}</b></span>}>Finanzen</PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {([['Kontostand', money(data.balance)], ['Transferbudget', money(data.transferBudget)], ['Lohnbudget pro Woche', money(data.wageBudget)], ['Löhne pro Woche', money(data.wagesPerWeek)]] as const).map(([k, v]) => <div key={k} className="rounded-2xl bg-surface p-4"><p className="text-sm text-muted">{k}</p><p className="num mt-1 text-lg font-extrabold">{v}</p></div>)}
      </div>
      {data.forecast !== null && <p className="mb-4 rounded-lg bg-raised p-3 text-sm">Prognose in 13 Wochen bei gleichbleibenden Wochenposten: <b className="num">{money(data.forecast)}</b></p>}
      <Card title="Verlauf des Kontostands" className="mb-4">
        {data.months.length < 2 ? <p className="text-muted">Der Verlauf erscheint nach den ersten Wochen.</p> : (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Kontostand der letzten ${data.months.length} Monate, jetzt ${money(data.balance)}`} className="w-full">
              <line x1={pad} x2={W - pad} y1={y(0)} y2={y(0)} stroke="var(--color-line)" />
              {data.months.map((m, i) => <g key={m.month}><rect x={pad + step * i + step * 0.15} width={step * 0.3} y={H - 24 - (m.income / max) * 70} height={(m.income / max) * 70} fill="var(--color-primary)" opacity="0.55" /><rect x={pad + step * i + step * 0.5} width={step * 0.3} y={H - 24 - (m.expenses / max) * 70} height={(m.expenses / max) * 70} fill="var(--color-warn)" opacity="0.55" />{(i % Math.ceil(data.months.length / 8) === 0) && <text x={pad + step * (i + 0.5)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{monthName(m.month)}</text>}</g>)}
              <path d={line} fill="none" stroke="var(--color-info)" strokeWidth="2.5" />
            </svg>
            <p className="text-sm text-muted">Linie: Kontostand am Monatsende. Balken: Einnahmen (grün) und Ausgaben (gelb) je Monat.</p>
            <table className="sr-only"><caption>Kontostand je Monat</caption><tbody>{data.months.map((m) => <tr key={m.month}><th>{m.month}</th><td>{m.balanceAfter}</td></tr>)}</tbody></table>
          </>
        )}
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Einnahmen dieser Saison">{income.length === 0 ? <p className="text-muted">Noch keine Einnahmen.</p> : <Lines list={income} />}</Card>
        <Card title="Ausgaben dieser Saison">{expenses.length === 0 ? <p className="text-muted">Noch keine Ausgaben.</p> : <Lines list={expenses} />}</Card>
        <Card title="Eintritte"><p className="num">{data.ticketing.homeMatches} Heimspiele, {money(data.ticketing.income)} total, im Schnitt {money(data.ticketing.perMatch)}</p></Card>
        <Card title="Transfers"><p className="num">Ausgegeben {money(data.transferBalance.spent)}, eingenommen {money(data.transferBalance.earned)}</p><p className="num text-sm text-muted">Schulden {money(data.debt)}, Kreditrahmen {money(data.creditLimit)}</p></Card>
        <Card title="Letzte Buchungen" className="md:col-span-2">
          <ul className="divide-y divide-line text-sm">{data.recent.map((r, i) => <li key={i} className="flex justify-between py-1.5"><span>{r.date.slice(8)}.{r.date.slice(5, 7)}. {FINANCE_TYPE[r.type] ?? r.type}</span><span className={`num font-semibold ${r.amount < 0 ? 'text-warn' : 'text-primary'}`}>{money(r.amount)}</span></li>)}</ul>
        </Card>
      </div>
    </>
  );
}

function Lines({ list }: { list: readonly { type: string; amount: number }[] }) {
  return <ul className="divide-y divide-line">{list.map((x) => <li key={x.type} className="flex justify-between py-1.5"><span>{FINANCE_TYPE[x.type] ?? x.type}</span><span className="num font-semibold">{money(Math.abs(x.amount))}</span></li>)}</ul>;
}
