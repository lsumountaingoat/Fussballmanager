import { useState } from 'react';
import { game } from '../client.ts';
import { Crest } from '../ui/Crest.tsx';
import { History, Market, Overview } from '../ui/Club.tsx';
import { Card, Form, Loading, PageTitle, PlayerLink, Tabs, Tag, readableOn, useNav, useView } from '../ui/kit.tsx';

/** Eigener Verein mit Überblick, Neuverpflichtungen und Geschichte, fremde Vereine mit Profil. */
export function ClubPage({ id }: { id?: number | undefined }) {
  const nav = useNav();
  const dashboard = useView(() => game.dashboard());
  const ownId = dashboard.data?.club.clubId;
  const target = id ?? ownId;
  if (target === undefined) return <Loading error={dashboard.error} />;
  return target === ownId ? <OwnClub /> : <OtherClub id={target} onBack={nav.back} />;
}

function OwnClub() {
  const nav = useNav();
  const [tab, setTab] = useState<'overview' | 'market' | 'history'>('overview');
  const { data, error } = useView(() => game.overview());
  if (!data) return <Loading error={error} />;
  const { club } = data;
  const ink = readableOn(club.primaryColor);
  return (
    <>
      <div className="mb-5 flex items-center gap-4 rounded-2xl p-4" style={{ background: club.primaryColor, color: ink }}>
        <Crest seed={club.crestSeed} primary={club.primaryColor} secondary={club.secondaryColor} label={club.shortName} size={72} title={`Wappen von ${club.name}`} />
        <div className="min-w-0"><h1 className="text-[26px] font-extrabold leading-tight">{club.name}</h1><p>{club.league}, {club.region}</p></div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2"><button className="btn btn-quiet" onClick={() => nav.go({ name: 'finance' })}>Finanzen</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'scouting' })}>Scouting</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'board' })}>Vorstand</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'skills' })}>Skilltree</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'training' })}>Training</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'chemistry' })}>Teamchemie</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'facilities' })}>Einrichtungen</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'world' })}>Welt</button></div>
      <Tabs label="Verein" tabs={[['overview', 'Überblick'], ['market', 'Neue 18-Jährige'], ['history', 'Geschichte']] as const} value={tab} onChange={setTab} />
      {tab === 'overview' && <Overview view={data} />}
      {tab === 'market' && <Market view={data} />}
      {tab === 'history' && <History view={data} />}
    </>
  );
}

function OtherClub({ id, onBack }: { id: number; onBack: () => void }) {
  const { data, error } = useView(() => game.club(id), [id]);
  if (!data) return <Loading error={error} />;
  const { club } = data;
  const ink = readableOn(club.primaryColor);
  return (
    <>
      <button className="mb-3 min-h-10 font-bold text-info" onClick={onBack}>Zurück</button>
      <div className="mb-5 flex items-center gap-4 rounded-2xl p-4" style={{ background: club.primaryColor, color: ink }}>
        <Crest seed={club.crestSeed} primary={club.primaryColor} secondary={club.secondaryColor} label={club.shortName} size={72} title={`Wappen von ${club.name}`} />
        <div className="min-w-0"><h1 className="text-[26px] font-extrabold leading-tight">{club.name}</h1><p>{club.league}, {club.region}, {club.country}</p></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Lage">
          <dl className="divide-y divide-line text-sm">
            <div className="flex justify-between py-2"><dt className="text-muted">Tabelle</dt><dd className="font-semibold">{data.position ? `Platz ${data.position.position} von ${data.position.of}, ${data.position.points} Punkte` : 'ohne Tabelle'}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">Form</dt><dd><Form results={data.form} /></dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">Stärke der besten 14</dt><dd className="num font-semibold">{data.strength ?? '–'}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">Gegründet</dt><dd className="font-semibold">{club.foundedYear}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted">Stadion</dt><dd className="font-semibold">{club.stadium.name}, {club.stadium.capacity.toLocaleString('de-CH')}</dd></div>
          </dl>
          {data.rivals.length > 0 && <p className="mt-3 text-sm text-muted">Rivalen: {data.rivals.map((r) => r.name).join(', ')}</p>}
        </Card>
        <Card title="Letzte Resultate">
          {data.results.length === 0 ? <p className="text-muted">Noch kein Spiel.</p> : <ul className="space-y-2 text-sm">{data.results.map((r) => <li key={r.matchId} className="flex justify-between gap-2"><span className="min-w-0 truncate">{r.home} – {r.away}</span><span className="num font-bold">{r.score}</span></li>)}</ul>}
        </Card>
        <Card title="Kader" className="md:col-span-2">
          <ul className="grid gap-x-6 sm:grid-cols-2">{data.squad.map((p) => <li key={p.playerId} className="flex items-center gap-2 border-b border-line py-1.5"><Tag position={p.position} /><span className="min-w-0 flex-1 truncate"><PlayerLink id={p.playerId} name={p.name} /><span className="text-sm text-muted"> {p.age} J.</span></span><span className="num font-extrabold">{p.overall}</span></li>)}</ul>
        </Card>
        {data.honours.length > 0 && <Card title="Titel" className="md:col-span-2"><ul className="space-y-1 text-sm">{data.honours.slice(0, 10).map((h) => <li key={h.description}><span className="num font-bold">{h.year}</span> {h.description}</li>)}</ul></Card>}
      </div>
    </>
  );
}
