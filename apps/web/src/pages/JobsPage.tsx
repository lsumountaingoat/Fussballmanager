import { useState } from 'react';
import { COURSE_CATEGORIES } from '@fm/config';
import { game } from '../client.ts';
import { date, money } from '../ui/format.ts';
import { COURSE_KIND, FIT, OFFER_ORIGIN, SKILL_CATEGORY } from '../ui/labels.ts';
import { Badge, Card, ClubLink, Loading, PageTitle, useNav, useView } from '../ui/kit.tsx';

export function JobsPage() {
  const nav = useNav();
  const { data, error } = useView(() => game.jobs(), [nav.version]);
  const [problem, setProblem] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const run = async (work: () => Promise<unknown>): Promise<void> => {
    setProblem(null);
    try { await work(); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <>
      <PageTitle sub={<span>Level {data.level}, Reputation {data.reputation}, Eignung {data.qualification}, Erspartes <span className="num">{money(data.funds)}</span></span>}>Stellenmarkt und Weiterbildung</PageTitle>
      {!data.hasClub && <p className="mb-4 rounded-xl bg-raised p-3 text-sm">Du bist ohne Verein. Erfahrung und Skills bleiben dir. Bewirb dich oder warte auf Angebote, die Zeit läuft weiter.</p>}
      {problem && <p role="alert" className="mb-3 rounded-lg bg-raised p-3 text-sm text-bad">{problem}</p>}

      {data.offers.length > 0 && (
        <Card title="Angebote" className="mb-4">
          <ul className="divide-y divide-line">{data.offers.map((o) => (
            <li key={o.offerId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0"><ClubLink club={o.club} /> <span className="text-sm text-muted">{o.leagueName}</span><p className="text-sm text-muted">{OFFER_ORIGIN[o.origin] ?? o.origin}, <span className="num">{money(o.salary)}</span> pro Woche, gültig bis {date(o.expiresOn)}</p></div>
              <div className="flex gap-2"><button className="btn btn-primary min-h-11" onClick={() => void run(() => game.acceptJob(o.offerId))}>Annehmen</button><button className="btn btn-quiet min-h-11" onClick={() => void run(() => game.declineJob(o.offerId))}>Ablehnen</button></div>
            </li>))}</ul>
        </Card>
      )}
      {data.applications.length > 0 && (
        <Card title="Laufende Bewerbungen" className="mb-4">
          <ul className="divide-y divide-line">{data.applications.map((a) => (
            <li key={a.offerId} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><ClubLink club={a.club} /><p className="text-sm text-muted">Antwort bis {date(a.answerOn)}</p></div><button className="btn btn-quiet min-h-11" onClick={() => void run(() => game.withdrawApplication(a.offerId))}>Zurückziehen</button></li>))}</ul>
        </Card>
      )}
      {!data.hasClub && (
        <Card title="Offene Stellen" className="mb-4">
          {data.vacancies.length === 0 ? <p className="text-muted">Zurzeit sucht kein Verein einen Trainer. Warte auf Entlassungen oder neue Angebote.</p> : (
            <ul className="divide-y divide-line">{data.vacancies.map((v) => { const fit = FIT[v.verdict]!; return (
              <li key={v.club.clubId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0"><ClubLink club={v.club} /> <span className="text-sm text-muted">{v.leagueName}</span><p className="text-sm text-muted">Gesucht ab Eignung {v.requirement}, <span className="num">{money(v.salary)}</span> pro Woche, seit {v.days} Tagen offen <Badge tone={fit.tone}>{fit.label}</Badge></p></div>
                <button className="btn btn-quiet min-h-11" disabled={v.applied || data.applications.length >= data.maxApplications} onClick={() => void run(() => game.apply(v.club.clubId))}>{v.applied ? 'Beworben' : 'Bewerben'}</button>
              </li>); })}</ul>
          )}
          <p className="mt-2 text-sm text-muted">Höchstens {data.maxApplications} Bewerbungen gleichzeitig.</p>
        </Card>
      )}
      <Card title="Weiterbildung" className="mb-4">
        {data.activeCourse && (
          <p className="mb-3 rounded-lg bg-raised p-3 text-sm">Du besuchst: <b>{SKILL_CATEGORY[data.activeCourse.category]}, {COURSE_KIND[data.activeCourse.kind]?.name}</b>, fertig am {date(data.activeCourse.endDate)}. <button className="btn btn-quiet ml-2 min-h-10" onClick={() => void run(() => game.cancelCourse())}>Abbrechen</button></p>
        )}
        <div className="space-y-4">{COURSE_CATEGORIES.map((c) => (
          <div key={c}><h3 className="mb-1 font-bold">{SKILL_CATEGORY[c]}</h3>
            <ul className="grid gap-2 sm:grid-cols-2">{data.courses.filter((x) => x.category === c).map((x) => (
              <li key={x.key} className="rounded-xl bg-raised p-3">
                <p className="font-bold">{COURSE_KIND[x.kind]!.name} <span className="text-sm font-normal text-muted">({COURSE_KIND[x.kind]!.text})</span></p>
                <p className="num text-sm text-muted">{money(x.cost)}, {x.xp} XP</p>
                {x.blocked ? <p className="mt-1 text-sm text-muted">{x.blocked}</p> : <button className="btn btn-quiet mt-2 min-h-11" onClick={() => void run(() => game.startCourse(x.category, x.kind))}>Belegen</button>}
              </li>))}</ul>
          </div>))}</div>
        <p className="mt-3 text-sm text-muted">Kurse bringen XP in ihrem Bereich. Wiederholungen bringen weniger, und pro Saison gibt es nur begrenzt XP aus Kursen. Dein Lohn im Verein füllt das Ersparte.</p>
      </Card>
    </>
  );
}
