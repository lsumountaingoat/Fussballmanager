import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AdvanceResult, CareerView, ClubTag } from '@fm/game';
import { game } from '../client.ts';
import { CalendarPage } from '../pages/CalendarPage.tsx';
import { ClubPage } from '../pages/ClubPage.tsx';
import { Competitions } from '../pages/Competitions.tsx';
import { Dashboard } from '../pages/Dashboard.tsx';
import { Inbox } from '../pages/Inbox.tsx';
import { Matchday } from '../pages/Matchday.tsx';
import { PlayerPage } from '../pages/PlayerPage.tsx';
import { FinancePage } from '../pages/FinancePage.tsx';
import { ChemistryPage } from '../pages/ChemistryPage.tsx';
import { WorldPage } from '../pages/WorldPage.tsx';
import { FacilitiesPage } from '../pages/FacilitiesPage.tsx';
import { TrainingPage } from '../pages/TrainingPage.tsx';
import { BoardPage } from '../pages/BoardPage.tsx';
import { JobsPage } from '../pages/JobsPage.tsx';
import { SkillsPage } from '../pages/SkillsPage.tsx';
import { ScoutingPage } from '../pages/ScoutingPage.tsx';
import { TransfersPage } from '../pages/TransfersPage.tsx';
import { SquadPage } from '../pages/SquadPage.tsx';
import { TacticsPage } from '../pages/TacticsPage.tsx';
import { Crest } from './Crest.tsx';
import { Tutorial } from './Tutorial.tsx';
import { date } from './format.ts';
import { NavContext, type Nav, type Route } from './kit.tsx';

const SECTIONS = [
  ['dashboard', 'Dashboard'], ['inbox', 'Inbox'], ['squad', 'Kader'], ['tactics', 'Taktik'], ['transfers', 'Transfers'], ['competitions', 'Wettbewerbe'], ['club', 'Verein'],
] as const;
/** Ohne Verein bleibt nur, was ohne Verein Sinn hat. */
const FREE_SECTIONS = [['inbox', 'Inbox'], ['jobs', 'Stellen'], ['skills', 'Skilltree']] as const;
type Section = (typeof SECTIONS)[number][0] | 'jobs' | 'skills';

const sectionOf = (route: Route): Section | null => (route.name === 'player' ? 'squad' : route.name === 'scouting' ? 'transfers' : route.name === 'finance' || route.name === 'board' || route.name === 'training' || route.name === 'chemistry' || route.name === 'facilities' || route.name === 'world' ? 'club' : route.name === 'calendar' || route.name === 'match' ? null : route.name);

const ICON: Record<Section, string> = {
  dashboard: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  inbox: 'M4 5h16v11h-5l-1 3h-4l-1-3H4zM4 12h5l1 2h4l1-2h5',
  squad: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 19c0-3 3-5 6-5s6 2 6 5zm13-4c3 0 5 1.5 5 4h-4',
  tactics: 'M3 5h18v14H3zM12 5v14M3 12h4M17 12h4M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  transfers: 'M4 8h13l-3-3M20 16H7l3 3M4 12h16',
  competitions: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8',
  jobs: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  skills: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
  club: 'M5 4h14v8c0 4-3 7-7 8-4-1-7-4-7-8z',
};
const Icon = ({ section }: { section: Section }) => <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[section]} /></svg>;

interface Notice { readonly text: string; readonly action?: { readonly label: string; readonly route: Route } }

export function Game({ view, fresh, onHome, onExport, onError }: { view: CareerView; fresh: boolean; onHome: () => void; onExport: () => void; onError: (e: unknown) => void }) {
  const [stack, setStack] = useState<readonly Route[]>([{ name: 'dashboard' }]);
  const [version, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tutorial, setTutorial] = useState(fresh);
  /** Auf dem Tablet ist die Seitenleiste eine schmale Leiste mit Symbolen. Ein Tipp klappt sie auf. */
  const [railOpen, setRailOpen] = useState(false);
  const [head, setHead] = useState<{ date: string; unread: number; match: boolean; hasClub: boolean; club: ClubTag | null; manager: string }>({ date: view.gameDate, unread: 0, match: false, hasClub: true, club: view.club, manager: view.manager.name });
  const pause = useRef(false);
  const route = stack.at(-1)!;
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const go = useCallback((next: Route) => {
    setStack((s) => (next.name === 'player' || (next.name === 'club' && next.id !== undefined) ? [...s, next] : [next]));
    scrollTo(0, 0);
  }, []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ name: 'dashboard' }])), []);
  const nav: Nav = useMemo(() => ({ route, go, back, version, bump, busy: running }), [route, go, back, version, bump, running]);

  // Kopfzeile: Datum, ungelesene Nachrichten und ob heute gespielt wird.
  useEffect(() => {
    let cancelled = false;
    void game.status().then((st) => {
      if (cancelled) return;
      setHead({ date: st.date, unread: st.unread, match: st.matchToday, hasClub: st.hasClub, club: st.club, manager: st.manager });
      if (!st.hasClub && !['inbox', 'jobs', 'skills'].includes(route.name)) setStack([{ name: 'jobs' }]);
      if (st.hasClub && (route.name === 'jobs')) setStack([{ name: 'dashboard' }]);
    }, onError);
    return () => { cancelled = true; };
  }, [version, onError, route.name]);

  const handleStop = useCallback((result: AdvanceResult) => {
    const { stop } = result;
    if (!stop) return;
    if (stop.type === 'match') { setNotice({ text: 'Spieltag. Die Zeit steht still, bis du gespielt hast.' }); setStack([{ name: 'match' }]); scrollTo(0, 0); }
    else if (stop.type === 'injury') setNotice({ text: `${stop.name} fällt aus, rund ${stop.days} Tage.`, action: { label: 'Zum Spieler', route: { name: 'player', id: stop.playerId } } });
    else if (stop.type === 'offer') setNotice({ text: `Zu ${stop.playerName} wartet ein Angebot auf deine Antwort.`, action: { label: 'Zu den Angeboten', route: { name: 'transfers', tab: 'offers' } } });
    else if (stop.type === 'event') setNotice({ text: `${stop.title}. Das braucht deine Entscheidung.`, action: { label: 'Zur Inbox', route: { name: 'inbox' } } });
    else if (stop.type === 'sacked') { setNotice({ text: 'Der Vorstand hat dich entlassen. Deine Erfahrung und Skills bleiben dir.', action: { label: 'Zum Stellenmarkt', route: { name: 'jobs' } } }); setStack([{ name: 'jobs' }]); scrollTo(0, 0); }
    else if (stop.type === 'job') setNotice({ text: `${stop.clubName} bietet dir die Stelle als Trainer an.`, action: { label: 'Zu den Angeboten', route: { name: 'jobs' } } });
    else setNotice({ text: `Eine neue Saison beginnt: ${stop.season}/${String(stop.season + 1).slice(2)}.`, action: { label: 'Zum Dashboard', route: { name: 'dashboard' } } });
  }, []);

  const advance = async (days: number, keepGoing: boolean): Promise<void> => {
    if (running) return;
    setRunning(true);
    setNotice(null);
    pause.current = false;
    try {
      do {
        const result = await game.advance(days);
        bump();
        if (result.stop) { handleStop(result); break; }
      } while (keepGoing && !pause.current);
    } catch (e) { onError(e); } finally { setRunning(false); }
  };

  const sections = head.hasClub ? SECTIONS : FREE_SECTIONS;
  const matchToday = head.match || route.name === 'match';
  const onMatch = route.name === 'match';
  return (
    <NavContext.Provider value={nav}>
      <div className={`md:grid md:min-h-screen ${railOpen ? 'md:grid-cols-[220px_minmax(0,1fr)]' : 'md:grid-cols-[72px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]'}`}>
        <aside className="hidden border-r border-line bg-surface md:block" aria-label="Hauptmenü">
          <div className="sticky top-0 flex h-screen flex-col p-3">
            <div className="mb-4 flex items-center gap-3 p-2">{head.club && <Crest seed={head.club.crestSeed} primary={head.club.primaryColor} secondary={head.club.secondaryColor} label={head.club.shortName} size={44} />}<div className={`min-w-0 ${railOpen ? '' : 'sr-only lg:not-sr-only'}`}><p className="truncate font-extrabold leading-tight">{head.club?.name ?? 'Ohne Verein'}</p><p className="truncate text-sm text-muted">{head.manager}</p></div></div>
            <nav className="flex-1 space-y-1">
              {sections.map(([key, label]) => (
                <button key={key} onClick={() => go({ name: key })} aria-current={sectionOf(route) === key ? 'page' : undefined}
                  className={`relative flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-bold ${sectionOf(route) === key ? 'bg-raised text-ink' : 'text-muted hover:bg-raised'}`}>
                  <Icon section={key} /><span className={`flex-1 ${railOpen ? '' : 'sr-only lg:not-sr-only'}`}>{label}</span>{key === 'inbox' && head.unread > 0 && <span className={`num rounded-full bg-primary px-2 text-xs font-extrabold text-[#07170e] ${railOpen ? '' : 'max-lg:absolute max-lg:right-1 max-lg:top-1 max-lg:px-1.5'}`} aria-label={`${head.unread} ungelesen`}>{head.unread}</span>}
                </button>
              ))}
            </nav>
            <div className="space-y-1 border-t border-line pt-3">
              <button className="min-h-11 w-full rounded-xl px-3 text-left text-muted hover:bg-raised lg:hidden" aria-expanded={railOpen} aria-label={railOpen ? 'Seitenleiste schmal' : 'Seitenleiste breit'} onClick={() => setRailOpen(!railOpen)}>{railOpen ? '‹ Schmal' : '›'}</button>
              <button className="min-h-11 w-full rounded-xl px-3 text-left text-muted hover:bg-raised" onClick={() => setTutorial(true)}><span aria-hidden className={railOpen ? 'hidden' : 'lg:hidden'}>?</span><span className={railOpen ? '' : 'sr-only lg:not-sr-only'}>Einführung</span></button>
              <button className="min-h-11 w-full rounded-xl px-3 text-left text-muted hover:bg-raised" onClick={onExport}><span aria-hidden className={railOpen ? 'hidden' : 'lg:hidden'}>↓</span><span className={railOpen ? '' : 'sr-only lg:not-sr-only'}>Als Datei sichern</span></button>
              <button className="min-h-11 w-full rounded-xl px-3 text-left text-muted hover:bg-raised" onClick={onHome}><span aria-hidden className={railOpen ? 'hidden' : 'lg:hidden'}>⌂</span><span className={railOpen ? '' : 'sr-only lg:not-sr-only'}>Hauptmenü</span></button>
            </div>
          </div>
        </aside>
        <div className="min-w-0 pb-24 md:pb-8">
          <header className="sticky top-0 z-10 border-b border-line bg-ground/95 backdrop-blur">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-3 py-2">
              <button className="min-h-11 rounded-lg px-2 text-left" onClick={() => go({ name: 'calendar' })} aria-label={`Kalender öffnen, heute ist der ${date(head.date)}`}><span className="block text-xs text-muted">Heute</span><span className="num block font-extrabold leading-tight">{date(head.date)}</span></button>
              <div className="ml-auto flex flex-wrap items-center gap-2" role="group" aria-label="Zeitsteuerung">
                {running ? <button className="btn btn-primary min-h-11" onClick={() => { pause.current = true; }}>Pause</button> : matchToday ? (
                  <button className="btn btn-primary min-h-11" disabled={onMatch} onClick={() => go({ name: 'match' })}>Zum Spieltag</button>
                ) : <button className="btn btn-primary min-h-11" onClick={() => void advance(7, true)}>Weiter</button>}
                <button className="btn btn-quiet min-h-11" disabled={running || matchToday} onClick={() => void advance(1, false)}>Tag</button>
                <button className="btn btn-quiet min-h-11" disabled={running || matchToday} onClick={() => void advance(7, false)}>Woche</button>
                <details className="relative md:hidden"><summary className="grid min-h-11 min-w-11 list-none place-items-center rounded-lg border border-line" aria-label="Menü">⋯</summary><div className="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-line bg-surface p-1 shadow-xl"><button className="min-h-11 w-full rounded-lg px-3 text-left hover:bg-raised" onClick={(e) => { e.currentTarget.closest('details')?.removeAttribute('open'); setTutorial(true); scrollTo(0, 0); }}>Einführung</button><button className="min-h-11 w-full rounded-lg px-3 text-left hover:bg-raised" onClick={onExport}>Als Datei sichern</button><button className="min-h-11 w-full rounded-lg px-3 text-left hover:bg-raised" onClick={onHome}>Hauptmenü</button></div></details>
              </div>
            </div>
            {running && <div className="h-1 overflow-hidden bg-raised" role="status" aria-label="Zeit läuft"><div className="h-full w-1/3 bg-primary" style={{ animation: 'slide 1.2s ease-in-out infinite' }} /></div>}
          </header>
          {notice && (
            <div role="status" className="mx-auto mt-3 flex max-w-5xl flex-wrap items-center gap-3 rounded-xl bg-warn px-4 py-3 font-semibold text-[#2b1d00]">
              <span className="min-w-0 flex-1">{notice.text}</span>
              {notice.action && <button className="btn min-h-10 border border-current/50" onClick={() => { go(notice.action!.route); setNotice(null); }}>{notice.action.label}</button>}
              <button className="btn min-h-10 border border-current/50" onClick={() => setNotice(null)}>Schliessen</button>
            </div>
          )}
          {tutorial && head.hasClub && <div className="px-3 md:px-5"><Tutorial onGo={(r) => go(r)} onClose={() => setTutorial(false)} /></div>}
          <main className="mx-auto max-w-5xl px-3 pt-5 md:px-5" key={route.name === 'player' ? `p${route.id}` : route.name === 'transfers' ? `t${route.tab ?? ''}` : route.name === 'club' ? `c${route.id ?? 'own'}` : route.name}>
            {route.name === 'board' && <BoardPage />}
            {route.name === 'jobs' && <JobsPage />}
            {route.name === 'dashboard' && <Dashboard />}
            {route.name === 'inbox' && <Inbox />}
            {route.name === 'squad' && <SquadPage />}
            {route.name === 'player' && <PlayerPage id={route.id} />}
            {route.name === 'tactics' && <TacticsPage />}
            {route.name === 'competitions' && <Competitions initial={route.key} />}
            {route.name === 'club' && <ClubPage id={route.id} />}
            {route.name === 'transfers' && <TransfersPage tab={route.tab} />}
            {route.name === 'scouting' && <ScoutingPage />}
            {route.name === 'finance' && <FinancePage />}
            {route.name === 'skills' && <SkillsPage />}
            {route.name === 'training' && <TrainingPage />}
            {route.name === 'chemistry' && <ChemistryPage />}
            {route.name === 'facilities' && <FacilitiesPage />}
            {route.name === 'world' && <WorldPage />}
            {route.name === 'calendar' && <CalendarPage />}
            {route.name === 'match' && <Matchday />}
          </main>
        </div>
      </div>
      <nav aria-label="Hauptmenü" className="fixed inset-x-0 bottom-0 z-10 grid border-t border-line bg-surface md:hidden" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
        {sections.map(([key, label]) => (
          <button key={key} onClick={() => go({ name: key })} aria-current={sectionOf(route) === key ? 'page' : undefined} className={`relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${sectionOf(route) === key ? 'text-primary' : 'text-muted'}`}>
            <Icon section={key} />{label === 'Wettbewerbe' ? 'Liga' : label === 'Transfers' ? 'Markt' : label === 'Dashboard' ? 'Start' : label}{key === 'inbox' && head.unread > 0 && <span className="num absolute right-3 top-1.5 rounded-full bg-primary px-1.5 text-[10px] font-extrabold text-[#07170e]" aria-label={`${head.unread} ungelesen`}>{head.unread}</span>}
          </button>
        ))}
      </nav>
    </NavContext.Provider>
  );
}
