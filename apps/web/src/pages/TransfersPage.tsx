import { useState } from 'react';
import type { MarketFilter, MarketRow, OfferView } from '@fm/game';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { AVAILABILITY, OFFER_NEEDS, OFFER_STATUS, OFFER_TYPE, TAG_LABEL } from '../ui/labels.ts';
import { Badge, Card, ClubLink, Loading, PageTitle, PlayerLink, Tabs, Tag, useNav, useView } from '../ui/kit.tsx';
import { Negotiation } from './Negotiation.tsx';

const POSITIONS = ['TW', 'IV', 'LV', 'RV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST'] as const;
const SORTS = [['overall', 'Stärke'], ['value', 'Marktwert'], ['age', 'Alter'], ['tag', 'Talent'], ['name', 'Name']] as const;

export function TransfersPage({ tab: initial }: { tab?: 'search' | 'offers' | 'watch' | undefined }) {
  const [tab, setTab] = useState<'search' | 'offers' | 'watch'>(initial ?? 'search');
  const offers = useView(() => game.offers());
  const open = (offers.data ?? []).filter((o) => o.needs !== null).length;
  return (
    <>
      <PageTitle sub="Spieler suchen, verhandeln und verpflichten">Transfers</PageTitle>
      <Tabs label="Transfers" tabs={[['search', 'Spielersuche'], ['offers', open > 0 ? `Angebote (${open})` : 'Angebote'], ['watch', 'Beobachtungsliste']] as const} value={tab} onChange={setTab} />
      {tab === 'search' && <Search />}
      {tab === 'offers' && <Offers offers={offers.data} error={offers.error} />}
      {tab === 'watch' && <Search watch />}
    </>
  );
}

const num = (v: string): number | undefined => (v.trim() === '' ? undefined : Number(v));

function Search({ watch = false }: { watch?: boolean }) {
  const [form, setForm] = useState({ name: '', position: '', maxAge: '', minOverall: '', contract: 'any', newYouth: false, scoutedOnly: false, sort: 'overall' });
  const [applied, setApplied] = useState<MarketFilter>({ sort: 'overall' });
  const [page, setPage] = useState(0);
  const filter: MarketFilter = { ...applied, ...(watch ? { shortlistOnly: true } : {}), offset: page * 25, limit: 25 };
  const { data, error } = useView(() => game.market(filter), [JSON.stringify(filter)]);
  const apply = (): void => {
    setPage(0);
    setApplied({
      ...(form.name ? { name: form.name } : {}), ...(form.position ? { position: form.position } : {}), ...(num(form.maxAge) !== undefined ? { maxAge: num(form.maxAge)! } : {}),
      ...(num(form.minOverall) !== undefined ? { minOverall: num(form.minOverall)! } : {}), contract: form.contract as NonNullable<MarketFilter['contract']>,
      ...(form.newYouth ? { newYouth: true } : {}), ...(form.scoutedOnly ? { scoutedOnly: true } : {}), sort: form.sort as NonNullable<MarketFilter['sort']>,
    });
  };
  const set = (k: keyof typeof form, v: string | boolean): void => setForm((f) => ({ ...f, [k]: v }));
  return (
    <>
      {!watch && (
        <form className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-surface p-4 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); apply(); }} aria-label="Filter">
          <label className="col-span-2 text-sm text-muted">Name<input className="field mt-1" value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label className="text-sm text-muted">Position<select className="field mt-1" value={form.position} onChange={(e) => set('position', e.target.value)}><option value="">alle</option>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="text-sm text-muted">Höchstalter<input inputMode="numeric" className="field mt-1" value={form.maxAge} onChange={(e) => set('maxAge', e.target.value)} /></label>
          <label className="text-sm text-muted">Mindeststärke<input inputMode="numeric" className="field mt-1" value={form.minOverall} onChange={(e) => set('minOverall', e.target.value)} /></label>
          <label className="text-sm text-muted">Vertrag<select className="field mt-1" value={form.contract} onChange={(e) => set('contract', e.target.value)}><option value="any">egal</option><option value="free">vereinslos</option><option value="expiring">läuft aus</option><option value="club">bei einem Verein</option></select></label>
          <label className="text-sm text-muted">Sortierung<select className="field mt-1" value={form.sort} onChange={(e) => set('sort', e.target.value)}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <div className="flex flex-col justify-end gap-1 text-sm">
            <label className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={form.newYouth} onChange={(e) => set('newYouth', e.target.checked)} />Neue 18-Jährige</label>
            <label className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={form.scoutedOnly} onChange={(e) => set('scoutedOnly', e.target.checked)} />Nur gescoutete</label>
          </div>
          <button className="btn btn-primary col-span-2 md:col-span-4" type="submit">Suchen</button>
        </form>
      )}
      {!data ? <Loading error={error} /> : data.rows.length === 0 ? <Card><p className="text-muted">{watch ? 'Deine Beobachtungsliste ist leer. Markiere Spieler auf ihrer Seite.' : 'Niemand passt zu diesen Filtern.'}</p></Card> : (
        <>
          <p className="mb-2 text-sm text-muted" role="status">{data.total} Spieler</p>
          <ul className="space-y-2">{data.rows.map((r) => <PlayerRow key={r.playerId} row={r} />)}</ul>
          <div className="mt-4 flex justify-between"><button className="btn btn-quiet" disabled={page === 0} onClick={() => setPage(page - 1)}>Zurück</button><button className="btn btn-quiet" disabled={(page + 1) * 25 >= data.total} onClick={() => setPage(page + 1)}>Weiter</button></div>
        </>
      )}
    </>
  );
}

function PlayerRow({ row: r }: { row: MarketRow }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-surface p-3">
      <Tag position={r.position} />
      <div className="min-w-0 flex-1">
        <p className="truncate"><PlayerLink id={r.playerId} name={r.name} /> <span className="text-sm text-muted">{r.age} J., {r.nationCode}</span></p>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">{r.club ? <ClubLink club={r.club} crest={20} /> : <span>{AVAILABILITY[r.availability]}</span>}
          {r.availability === 'preContract' && <Badge tone="info">Vorvertrag</Badge>}{r.newYouth && <Badge tone="good">Neu mit 18</Badge>}{r.talentTag && <Badge tone="warn">{TAG_LABEL[r.talentTag]}</Badge>}{r.priority !== null && <Badge>Priorität {r.priority}</Badge>}</p>
      </div>
      <div className="text-right">
        <p className="num text-lg font-extrabold">{r.overall ?? (r.overallRange ? `${r.overallRange[0]}–${r.overallRange[1]}` : '?')}</p>
        <p className="num text-sm text-muted">{r.marketValue !== null ? money(r.marketValue) : r.contractUntil ?? ''}</p>
      </div>
    </li>
  );
}

function Offers({ offers, error }: { offers: OfferView[] | null; error: string | null }) {
  const nav = useNav();
  if (!offers) return <Loading error={error} />;
  if (offers.length === 0) return <Card><p className="text-muted">Noch keine Angebote. Öffne ein Spielerprofil und mache eines.</p></Card>;
  return (
    <ul className="space-y-3">{offers.map((o) => (
      <li key={o.offerId} className="rounded-2xl bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Tag position={o.player.position} />
          <PlayerLink id={o.player.playerId} name={o.player.name} />
          <Badge tone={o.direction === 'in' ? 'warn' : 'info'}>{o.direction === 'in' ? 'Angebot an dich' : OFFER_TYPE[o.type] ?? o.type}</Badge>
          <Badge tone={o.status === 'completed' ? 'good' : o.status === 'rejected' || o.status === 'cancelled' ? 'bad' : 'quiet'}>{OFFER_STATUS[o.status]}</Badge>
          <span className="ml-auto num font-bold">{o.fee > 0 ? money(o.fee) : 'ablösefrei'}</span>
        </div>
        <p className="mt-1 text-sm text-muted">{o.other ? o.other.name : 'Vereinslos'}, seit {date(o.createdOn)}{o.status === 'pending' || o.status === 'negotiation' || o.status === 'accepted' ? `, gültig bis ${date(o.expiresOn)}` : ''}</p>
        {o.note && <p className="mt-2">{o.note}</p>}
        {o.needs && <p className="mt-2 font-semibold text-warn">{OFFER_NEEDS[o.needs]}</p>}
        <Negotiation offer={o} onDone={nav.bump} />
      </li>
    ))}</ul>
  );
}
