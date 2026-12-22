import { useEffect, useState } from 'react';
import type { ContractTerms, RenewalResult } from '@fm/game';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { Badge, Card, Loading, useNav, useView } from '../ui/kit.tsx';

const useAct = () => {
  const nav = useNav();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const act = async (work: () => Promise<unknown>, ok: string): Promise<void> => {
    setError(null); setMessage(null);
    try { await work(); setMessage(ok); nav.bump(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  return { act, message, error };
};

const Feedback = ({ message, error }: { message: string | null; error: string | null }) => (
  <>
    {message && <p role="status" className="mt-2 text-primary">{message}</p>}
    {error && <p role="alert" className="mt-2 font-semibold text-danger">{error}</p>}
  </>
);

/** Leihe: ausleihen (fremder Spieler), verleihen (eigener Spieler) oder Stand der laufenden Leihe. */
export function LoanCard({ id }: { id: number }) {
  const info = useView(() => game.loanInfo(id), [id]);
  const [share, setShare] = useState(75);
  const [club, setClub] = useState<number | ''>('');
  const { act, message, error } = useAct();
  if (!info.data) return <Loading error={info.error} />;
  const l = info.data;
  const status = l.loan && `${l.loan.parent} → ${l.loan.borrower}, bis ${date(l.loan.endDate)}, Leihverein zahlt ${l.loan.sharePercent} % des Lohns.`;
  return (
    <Card title="Leihe">
      {l.state === 'borrowed' && <p>Er ist bei dir ausgeliehen: {status}</p>}
      {l.state === 'lent' && <p>Er ist verliehen: {status}</p>}
      {l.state === 'other' && l.loan && <p>Verliehen: {status}</p>}
      {!l.loan && <p className="text-sm text-muted">Leihen laufen bis zum 30. Juni. Fenster: {l.window.open ? 'offen' : `geschlossen, nächstes ab ${date(l.window.next)}`}.</p>}
      {!l.loan && l.blocked && l.state !== 'own' && <p className="mt-2 font-semibold text-warn" role="status">{l.blocked}</p>}
      {!l.loan && l.state === 'own' && l.blocked && <p className="mt-2 text-sm text-muted" role="status">{l.blocked}</p>}
      {!l.loan && l.state === 'other' && !l.blocked && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-sm text-muted">Dein Lohnanteil<select className="field mt-1 w-28" value={share} onChange={(e) => setShare(Number(e.target.value))}>{l.shares.map((s) => <option key={s} value={s}>{s} %</option>)}</select></label>
          <button className="btn btn-primary" onClick={() => void act(() => game.borrow(id, share), 'Leihe vereinbart.')}>Ausleihen</button>
        </div>
      )}
      {!l.loan && l.state === 'own' && l.clubs.length > 0 && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-sm text-muted">Leihverein<select className="field mt-1 w-56" value={club} onChange={(e) => setClub(e.target.value === '' ? '' : Number(e.target.value))}><option value="">wählen</option>{l.clubs.map((c) => <option key={c.clubId} value={c.clubId}>{c.name}</option>)}</select></label>
          <label className="text-sm text-muted">Lohnanteil des Leihvereins<select className="field mt-1 w-28" value={share} onChange={(e) => setShare(Number(e.target.value))}>{l.shares.map((s) => <option key={s} value={s}>{s} %</option>)}</select></label>
          <button className="btn btn-primary" disabled={club === ''} onClick={() => void act(() => game.lend(id, Number(club), share), 'Der Spieler ist verliehen.')}>Verleihen</button>
        </div>
      )}
      <Feedback message={message} error={error} />
    </Card>
  );
}

const VERDICT = { accepted: 'Er sagt zu.', counter: 'Er will mehr Lohn.', rejected: 'Er lehnt ab.' } as const;

/** Vertrag verlängern: Bedingungen, Einschätzung des Spielers, Abschluss. */
export function RenewalCard({ id }: { id: number }) {
  const info = useView(() => game.renewalInfo(id).catch(() => null), [id]);
  const [terms, setTerms] = useState<ContractTerms | null>(null);
  const [check, setCheck] = useState<RenewalResult | null>(null);
  const { act, message, error } = useAct();
  useEffect(() => { if (info.data && !terms) setTerms(info.data.suggested); }, [info.data, terms]);
  useEffect(() => {
    if (!terms) return;
    const handle = setTimeout(() => { void game.checkRenewal(id, terms).then(setCheck).catch(() => setCheck(null)); }, 200);
    return () => clearTimeout(handle);
  }, [terms, id]);
  if (info.data === null) return <Card title="Vertrag verlängern"><p className="text-muted">Dieser Spieler kann gerade nicht verlängern (verliehen oder mit Vorvertrag).</p></Card>;
  if (!info.data || !terms) return <Loading error={info.error} />;
  const v = info.data;
  const field = (key: 'weeklySalary' | 'signingBonus' | 'appearanceBonus' | 'goalBonus', label: string) => (
    <label className="text-sm text-muted">{label}<input className="field mt-1" inputMode="numeric" value={terms[key]} onChange={(e) => setTerms({ ...terms, [key]: Number(e.target.value.replace(/\D/g, '')) })} /></label>
  );
  return (
    <Card title="Vertrag verlängern">
      <p className="text-sm text-muted">Noch {v.monthsLeft} Monate Vertrag.{v.early ? ' Er hat keine Eile und will einen Aufschlag.' : ''} Die neue Laufzeit zählt ab dem Ende des alten Vertrags. Freies Lohnbudget pro Woche: {money(v.wageBudgetLeft)}.</p>
      <form className="mt-3 space-y-3" aria-label="Verlängerung" onSubmit={(e) => { e.preventDefault(); void act(async () => { const r = await game.renew(id, terms); setCheck(r); if (r.kind !== 'accepted') throw new Error(r.kind === 'counter' ? 'Er will mehr Lohn. Nimm sein Gegenangebot an oder biete mehr.' : `Er lehnt ab. ${r.reason}`); }, 'Vertrag verlängert.'); }}>
        <div className="grid grid-cols-2 gap-3">
          {field('weeklySalary', 'Lohn pro Woche (CHF)')}
          <label className="text-sm text-muted">Laufzeit<select className="field mt-1" value={terms.years} onChange={(e) => setTerms({ ...terms, years: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y} {y === 1 ? 'Jahr' : 'Jahre'}</option>)}</select></label>
          {field('signingBonus', 'Handgeld')}
          {field('appearanceBonus', 'Prämie pro Einsatz')}
          {field('goalBonus', 'Prämie pro Tor')}
        </div>
        {check && <p role="status" className={`font-semibold ${check.kind === 'accepted' ? 'text-primary' : check.kind === 'counter' ? 'text-warn' : 'text-danger'}`}>{VERDICT[check.kind]} <span className="num font-normal text-muted">(Wert {check.appeal} von 100 nötig)</span></p>}
        {check?.kind === 'counter' && <button type="button" className="btn btn-quiet" onClick={() => setTerms(check.terms)}>Sein Gegenangebot übernehmen: {money(check.terms.weeklySalary)} pro Woche</button>}
        <button className="btn btn-primary" type="submit">Vertrag anbieten</button>
      </form>
      <Feedback message={message} error={error} />
      {message && <p className="mt-1"><Badge tone="good">Gilt ab heute</Badge></p>}
    </Card>
  );
}
