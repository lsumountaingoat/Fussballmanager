import { useEffect, useState } from 'react';
import type { ContractTerms, OfferView, TermsCheck } from '@fm/game';
import { game } from '../client.ts';
import { money } from '../ui/format.ts';

const VERDICT = { accepts: 'Er würde zusagen.', wantsMore: 'Er will etwas mehr.', refuses: 'Er würde ablehnen.' } as const;

/** Die Aktionen zu einem Angebot, je nachdem, wer am Zug ist. */
export function Negotiation({ offer, onDone }: { offer: OfferView; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<unknown>): Promise<void> => {
    setError(null);
    try { await work(); onDone(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  const open = offer.status === 'pending' || offer.status === 'negotiation' || offer.status === 'accepted';
  if (!open) return null;
  return (
    <div className="mt-3 space-y-3">
      {offer.direction === 'out' && offer.needs === 'club' && <ClubCounter offer={offer} run={run} />}
      {offer.direction === 'out' && (offer.needs === 'terms') && <TermsForm offer={offer} run={run} />}
      {offer.direction === 'out' && offer.needs === 'confirm' && offer.counter && (
        <div className="flex flex-wrap items-center gap-2"><span>Gehalt neu: <b className="num">{money(offer.counter.weeklySalary)}</b> pro Woche</span>
          <button className="btn btn-primary" onClick={() => void run(() => game.acceptCounter(offer.offerId))}>Zustimmen</button></div>
      )}
      {offer.direction === 'in' && offer.needs === 'incoming' && <Incoming offer={offer} run={run} />}
      <div className="flex flex-wrap gap-2"><button className="btn btn-quiet min-h-10" onClick={() => void run(() => game.withdrawOffer(offer.offerId))}>{offer.direction === 'in' ? 'Ablehnen' : 'Zurückziehen'}</button></div>
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
    </div>
  );
}

type Run = (work: () => Promise<unknown>) => Promise<void>;

function ClubCounter({ offer, run }: { offer: OfferView; run: Run }) {
  const [fee, setFee] = useState(String(offer.fee));
  return (
    <div className="flex flex-wrap items-end gap-2">
      <button className="btn btn-primary" onClick={() => void run(() => game.answerClub(offer.offerId, offer.fee))}>Zustimmen ({money(offer.fee)})</button>
      <label className="text-sm text-muted">Andere Ablöse in CHF<input className="field mt-1 w-40" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ''))} /></label>
      <button className="btn btn-quiet" onClick={() => void run(() => game.answerClub(offer.offerId, Number(fee)))}>Neues Angebot</button>
    </div>
  );
}

function Incoming({ offer, run }: { offer: OfferView; run: Run }) {
  const [fee, setFee] = useState(String(Math.round(offer.fee * 1.15)));
  return (
    <div className="flex flex-wrap items-end gap-2">
      <button className="btn btn-primary" onClick={() => void run(() => game.answerIncoming(offer.offerId, 'accept'))}>Verkaufen für {money(offer.fee)}</button>
      {offer.status === 'pending' && <>
        <label className="text-sm text-muted">Gegenforderung in CHF<input className="field mt-1 w-40" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ''))} /></label>
        <button className="btn btn-quiet" onClick={() => void run(() => game.answerIncoming(offer.offerId, { counter: Number(fee) }))}>Mehr verlangen</button>
      </>}
    </div>
  );
}

const WEEKS = { signingBonus: 26 } as const;

export function TermsForm({ offer, run }: { offer: OfferView; run: Run }) {
  const [info, setInfo] = useState<{ suggested: ContractTerms | null; demand: number } | null>(null);
  const [t, setT] = useState<ContractTerms | null>(offer.terms);
  const [check, setCheck] = useState<TermsCheck | null>(null);
  useEffect(() => {
    void game.transferInfo(offer.player.playerId).then((i) => { if (i) { setInfo({ suggested: i.suggested, demand: i.weeklyDemand }); setT((cur) => cur ?? i.suggested); } });
  }, [offer.player.playerId]);
  useEffect(() => {
    if (!t) return;
    const handle = setTimeout(() => { void game.checkTerms(offer.offerId, t).then(setCheck); }, 200);
    return () => clearTimeout(handle);
  }, [t, offer.offerId]);
  if (!t || !info) return <p className="text-muted" role="status">Bedingungen werden vorbereitet</p>;
  const field = (key: 'weeklySalary' | 'signingBonus' | 'appearanceBonus' | 'goalBonus', label: string) => (
    <label className="text-sm text-muted">{label}<input className="field mt-1" inputMode="numeric" value={t[key]} onChange={(e) => setT({ ...t, [key]: Number(e.target.value.replace(/\D/g, '')) })} /></label>
  );
  return (
    <form className="space-y-3 rounded-xl bg-raised p-3" onSubmit={(e) => { e.preventDefault(); void run(() => game.submitTerms(offer.offerId, t)); }} aria-label="Vertragsbedingungen">
      <p className="text-sm text-muted">Er erwartet etwa {money(info.demand)} pro Woche.</p>
      <div className="grid grid-cols-2 gap-3">
        {field('weeklySalary', 'Lohn pro Woche (CHF)')}
        <label className="text-sm text-muted">Laufzeit<select className="field mt-1" value={t.years} onChange={(e) => setT({ ...t, years: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y} {y === 1 ? 'Jahr' : 'Jahre'}</option>)}</select></label>
        {field('signingBonus', `Handgeld (höchstens ${WEEKS.signingBonus} Wochenlöhne)`)}
        {field('appearanceBonus', 'Prämie pro Einsatz')}
        {field('goalBonus', 'Prämie pro Tor')}
        <label className="text-sm text-muted">Ausstiegsklausel (CHF, leer = keine)<input className="field mt-1" inputMode="numeric" value={t.releaseClause ?? ''} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); setT({ ...t, releaseClause: v === '' ? null : Number(v) }); }} /></label>
      </div>
      {check && <p role="status" className={`font-semibold ${check.verdict === 'accepts' ? 'text-primary' : check.verdict === 'wantsMore' ? 'text-warn' : 'text-danger'}`}>{VERDICT[check.verdict]} <span className="num font-normal text-muted">(Wert {check.appeal} von 100 nötig)</span></p>}
      {check && <p className="text-sm text-muted">Freies Lohnbudget pro Woche: {money(check.wageBudgetLeft)}</p>}
      <button className="btn btn-primary" type="submit">Angebot abschicken</button>
    </form>
  );
}
