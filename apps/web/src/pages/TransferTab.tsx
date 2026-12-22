import { useState } from 'react';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { OFFER_TYPE, TAG_LABEL } from '../ui/labels.ts';
import { LoanCard } from './ContractCards.tsx';
import { Badge, Card, Loading, useNav, useView } from '../ui/kit.tsx';

/** Reiter «Transfer» im Spielerprofil: Verfügbarkeit, Scoutingbericht, Angebot und Beobachtungsliste. */
export function TransferTab({ id, marketValue }: { id: number; marketValue: number }) {
  const nav = useNav();
  const info = useView(() => game.transferInfo(id), [id]);
  const scouting = useView(() => game.scouting());
  const [fee, setFee] = useState(String(Math.max(1000, Math.round(marketValue / 1000) * 1000)));
  const [weeks, setWeeks] = useState(4);
  const [scout, setScout] = useState<number | ''>('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const act = async (work: () => Promise<unknown>, ok: string): Promise<void> => {
    setError(null); setMessage(null);
    try { await work(); setMessage(ok); nav.bump(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  if (!info.data) return <Loading error={info.error} />;
  const t = info.data;
  const mark = scouting.data?.shortlist.find((r) => r.playerId === id)?.priority ?? null;
  const free = scouting.data?.scouts.filter((s) => s.busyUntil === null) ?? [];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Verfügbarkeit">
        <p>{t.kind === null ? 'Er gehört schon zu deinem Verein.' : t.kind === 'free' ? 'Vereinslos: ohne Ablöse zu haben.' : t.kind === 'pre_contract' ? 'Sein Vertrag läuft aus. Du kannst einen Vorvertrag anbieten, er wechselt ablösefrei zum Saisonbeginn.' : 'Unter Vertrag. Der Verein verlangt eine Ablöse.'}</p>
        <p className="mt-2 text-sm text-muted">Fenster: {t.window.open ? 'offen' : `geschlossen, nächstes ab ${date(t.window.next)}`}. Erwarteter Lohn: {money(t.weeklyDemand)} pro Woche. Transferbudget: {money(t.transferBudget)}.</p>
        {t.releaseClause !== null && <p className="mt-2 text-sm">Ausstiegsklausel: {money(t.releaseClause)}</p>}
        {t.blocked && <p className="mt-3 font-semibold text-warn" role="status">{t.blocked}</p>}
        {t.offerId !== null ? <button className="btn btn-quiet mt-3" onClick={() => nav.go({ name: 'transfers', tab: 'offers' })}>Zum laufenden Angebot</button> : t.kind && !t.blocked && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            {t.kind === 'permanent' && <label className="text-sm text-muted">Ablöse in CHF<input className="field mt-1 w-40" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ''))} /></label>}
            <button className="btn btn-primary" onClick={() => void act(() => game.makeOffer(id, t.kind === 'permanent' ? Number(fee) : 0, t.kind!), 'Angebot abgeschickt. Die Antwort kommt in den nächsten Tagen.')}>{OFFER_TYPE[t.kind]} anbieten</button>
          </div>
        )}
        {message && <p role="status" className="mt-2 text-primary">{message}</p>}
        {error && <p role="alert" className="mt-2 font-semibold text-danger">{error}</p>}
      </Card>
      <Card title="Scoutingbericht">
        {t.report ? (
          <>
            <dl className="divide-y divide-line">
              <div className="flex justify-between py-2"><dt className="text-muted">Stärke</dt><dd className="num font-semibold">{t.report.overall[0]}–{t.report.overall[1]}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-muted">Potenzial</dt><dd className="num font-semibold">{t.report.potential ? `${t.report.potential[0]}–${t.report.potential[1]}` : 'unklar'}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-muted">Einschätzung</dt><dd>{t.report.tag ? <Badge tone="warn">{TAG_LABEL[t.report.tag]}</Badge> : 'kein besonderes Talent erkannt'}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-muted">Lohn</dt><dd className="num font-semibold">{t.report.wage[0] !== null ? `${money(t.report.wage[0])}–${money(t.report.wage[1]!)}` : '–'}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-muted">Genauigkeit</dt><dd className="num font-semibold">{Math.round(t.report.accuracy)} von 100, {t.report.weeks} {t.report.weeks === 1 ? 'Woche' : 'Wochen'} beobachtet</dd></div>
            </dl>
            <p className="mt-2 text-sm text-muted">Stand {date(t.report.updatedOn)}. Längeres Beobachten macht die Spannen enger, ein Rest Unsicherheit bleibt immer.</p>
          </>
        ) : <p className="text-muted">Noch kein Bericht. Schicke einen Scout, dann siehst du Spannen für Stärke und Potenzial.</p>}
        {t.kind !== null && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-sm text-muted">Scout<select className="field mt-1 w-44" value={scout} onChange={(e) => setScout(e.target.value === '' ? '' : Number(e.target.value))}><option value="">wählen</option>{free.map((s) => <option key={s.staffId} value={s.staffId}>{s.name}</option>)}</select></label>
            <label className="text-sm text-muted">Dauer<select className="field mt-1 w-28" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>{(scouting.data?.durations ?? []).map((d) => <option key={d.weeks} value={d.weeks}>{d.weeks} Wo.</option>)}</select></label>
            <button className="btn btn-quiet" disabled={scout === ''} onClick={() => void act(() => game.assignScout({ staffId: Number(scout), weeks, playerId: id }), 'Der Scout ist unterwegs.')}>Beobachten lassen</button>
          </div>
        )}
        {t.kind !== null && (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Beobachtungsliste">
            <span className="text-sm text-muted">Beobachtungsliste:</span>
            {[1, 2, 3].map((p) => <button key={p} className={`btn min-h-10 px-3 ${mark === p ? 'btn-primary' : 'btn-quiet'}`} aria-pressed={mark === p} onClick={() => void act(() => game.shortlist(id, p), `Auf der Liste mit Priorität ${p}.`)}>{p}</button>)}
            {mark !== null && <button className="btn btn-quiet min-h-10" onClick={() => void act(() => game.shortlist(id, null), 'Von der Liste genommen.')}>Entfernen</button>}
          </div>
        )}
      </Card>
      {t.kind === 'permanent' || t.kind === 'pre_contract' ? <LoanCard id={id} /> : null}
    </div>
  );
}
