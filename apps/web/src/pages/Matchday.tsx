import { useCallback, useEffect, useRef, useState } from 'react';
import { MENTALITIES, STYLES } from '@fm/config';
import type { ClubTag, EventView, LiveView, MatchPreview, ReportView } from '@fm/game';
import { game } from '../client.ts';
import { Crest } from '../ui/Crest.tsx';
import { date } from '../ui/format.ts';
import { FORMATION_NAME, INSTRUCTION, MENTALITY, STATUS, STYLE } from '../ui/labels.ts';
import { Badge, Card, Form, Loading, PageTitle, StatRow, Tag, useNav, useView } from '../ui/kit.tsx';

const crest = (c: ClubTag, size: number) => <Crest seed={c.crestSeed} primary={c.primaryColor} secondary={c.secondaryColor} label={c.shortName} size={size} />;

/** Beschreibt ein Ereignis in einem Satz. Die Namen kommen fertig aus der Spiellogik. */
const GROUP_NAME: Record<string, string> = { goalkeeper: 'Tor', centreBack: 'Innenverteidigung', leftBack: 'Linker Verteidiger', rightBack: 'Rechter Verteidiger', centralMidfield: 'Zentrales Mittelfeld', leftWing: 'Linke Seite', rightWing: 'Rechte Seite', striker: 'Sturm' };

export function eventText(e: EventView, mine: ClubTag, theirs: ClubTag): string {
  const club = e.clubId === mine.clubId ? mine.name : e.clubId === theirs.clubId ? theirs.name : '';
  const who = e.player ?? 'ein Spieler';
  switch (e.type) {
    case 'goal': return `Tor für ${club}: ${who}${e.otherPlayer ? ` (Vorlage ${e.otherPlayer})` : ''}`;
    case 'penalty_goal': return `Elfmetertor für ${club}: ${who}`;
    case 'penalty_miss': return `${who} verschiesst den Elfmeter`;
    case 'yellow': return `Gelbe Karte für ${who}`;
    case 'second_yellow': return `Gelb-Rot für ${who}`;
    case 'red': return `Rote Karte für ${who}`;
    case 'injury': return `${who} verletzt sich`;
    case 'substitution': return `Wechsel bei ${club}: ${e.otherPlayer ?? 'ein Spieler'} kommt für ${who}`;
    case 'chance': return `Grosse Chance für ${club}${e.player ? `: ${who}` : ''}`;
    case 'tactical_change': return `${club} stellt um`;
    case 'half_time': return 'Halbzeit';
    case 'full_time': return 'Spielende';
    default: return e.type;
  }
}
const IMPORTANT = new Set(['goal', 'penalty_goal', 'red', 'second_yellow', 'penalty_miss']);

type Phase = { name: 'preview' } | { name: 'live'; view: LiveView; feed: readonly EventView[] } | { name: 'report'; report: ReportView };

export function Matchday() {
  const nav = useNav();
  const [phase, setPhase] = useState<Phase>({ name: 'preview' });
  const [problem, setProblem] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const guard = async <T,>(work: () => Promise<T>): Promise<T | null> => {
    setProblem(null);
    try { return await work(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); return null; }
  };
  const goReport = async (): Promise<void> => {
    setWorking(true);
    const report = await guard(() => game.finishMatch());
    setWorking(false);
    if (report) { setPhase({ name: 'report', report }); nav.bump(); }
  };
  return (
    <>
      {problem && <p role="alert" className="mb-4 rounded-xl bg-danger p-3 font-semibold text-[#2a0707]">{problem}</p>}
      {phase.name === 'preview' && (
        <Preview
          busy={working}
          onKickOff={async () => { const view = await guard(() => game.startMatch()); if (view) setPhase({ name: 'live', view, feed: [] }); }}
          onQuick={async () => { setWorking(true); const report = await guard(() => game.quickMatch()); setWorking(false); if (report) { setPhase({ name: 'report', report }); nav.bump(); } }}
        />
      )}
      {phase.name === 'live' && <Live initial={phase.view} onFinish={goReport} guard={guard} working={working} />}
      {phase.name === 'report' && <Report report={phase.report} />}
    </>
  );
}

function Preview({ onKickOff, onQuick, busy }: { onKickOff: () => void; onQuick: () => void; busy: boolean }) {
  const nav = useNav();
  const { data, error, reload } = useView(() => game.preview());
  if (!data) return <Loading error={error} />;
  const p: MatchPreview = data;
  return (
    <>
      <PageTitle sub={`${p.derby > 0 ? 'Derby, ' : ''}${p.header.competition}, ${p.header.stage}, ${date(p.header.date)}`}>Spieltag</PageTitle>
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-surface p-4 text-center">
        <div className="flex flex-col items-center gap-1">{crest(p.header.home, 64)}<p className="font-extrabold leading-tight">{p.header.home.name}</p></div>
        <p className="text-2xl font-extrabold text-muted">gegen</p>
        <div className="flex flex-col items-center gap-1">{crest(p.header.away, 64)}<p className="font-extrabold leading-tight">{p.header.away.name}</p></div>
        <p className="col-span-3 text-sm text-muted">{p.header.stadium}{p.header.knockout ? ', K.-o.-Spiel: es gibt einen Sieger' : ''}</p>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <button className="btn btn-primary" disabled={busy} onClick={onKickOff}>Spiel starten</button>
        <button className="btn btn-quiet" disabled={busy} onClick={onQuick}>Sofort simulieren</button>
        <button className="btn btn-quiet" onClick={() => nav.go({ name: 'tactics' })}>Taktik anpassen</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Deine Aufstellung" action={<Badge tone="info">{FORMATION_NAME[p.lineup.formation]}{p.lineup.automatic ? ', Automatik' : ''}</Badge>}>
          <ul className="divide-y divide-line">{p.lineup.starters.map((x) => (
            <li key={x.playerId} className="flex items-center gap-2 py-1.5 text-sm"><Tag position={x.position} /><span className="min-w-0 flex-1 truncate font-semibold">{x.name}</span>{x.note && <span className="hidden text-xs text-warn sm:inline">{x.note}</span>}{x.status !== 'ok' && <Badge tone={x.status === 'tired' ? 'warn' : 'bad'}>{STATUS[x.status]}</Badge>}<span className="num w-7 text-right font-extrabold">{x.overall}</span></li>
          ))}</ul>
          <p className="mt-3 text-sm text-muted">Bank: {p.lineup.bench.map((b) => b.name.split(' ').at(-1)).join(', ')}</p>
          {p.warnings.length > 0 && <ul className="mt-3 space-y-1">{p.warnings.map((w) => <li key={w} className="flex gap-2 text-sm"><Badge tone="warn">Achtung</Badge><span>{w}</span></li>)}</ul>}
        </Card>
        <div className="space-y-4">
          <Card title="Vergleich">
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">{p.mine.shortName}: Tabelle</dt><dd>{p.mine.position ? `Platz ${p.mine.position.position}, ${p.mine.position.points} Punkte` : '–'}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">{p.mine.shortName}: Form</dt><dd><Form results={p.mine.form} /></dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">{p.theirs.shortName}: Tabelle</dt><dd>{p.theirs.position ? `Platz ${p.theirs.position.position}, ${p.theirs.position.points} Punkte` : '–'}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">{p.theirs.shortName}: Form</dt><dd><Form results={p.theirs.form} /></dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">Gegner spielt</dt><dd>{FORMATION_NAME[p.theirs.tactic.formation]}, {STYLE[p.theirs.tactic.style]}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">Du spielst</dt><dd>{FORMATION_NAME[p.tactic.formation]}, {STYLE[p.tactic.style]}, {MENTALITY[p.tactic.mentality]}</dd></div>
            </dl>
          </Card>
          <Card title="Schlüsselspieler des Gegners"><ul className="space-y-1.5 text-sm">{p.theirs.keyPlayers.map((k) => <li key={k.playerId} className="flex items-center gap-2"><Tag position={k.position} /><span className="min-w-0 flex-1 truncate font-semibold">{k.name}</span><span className="num font-extrabold">{k.overall}</span></li>)}</ul></Card>
          {p.analysis && <Card title="Analyse der Mannschaftsteile"><ul className="space-y-1 text-sm">{p.analysis.filter((a) => a.mine > 0 || a.theirs > 0).map((a) => <li key={a.group} className="flex justify-between"><span>{GROUP_NAME[a.group] ?? a.group}</span><span className="num">{a.mine} gegen {a.theirs}</span></li>)}</ul></Card>}
          <Card title="Ausfälle">
            {p.absent.length + p.theirs.absent.length === 0 ? <p className="text-sm text-muted">Bei beiden Teams fehlt niemand.</p> : (
              <div className="space-y-2 text-sm">{p.absent.length > 0 && <p><b>{p.mine.shortName}:</b> {p.absent.map((a) => `${a.name} (${a.note})`).join(', ')}</p>}{p.theirs.absent.length > 0 && <p><b>{p.theirs.shortName}:</b> {p.theirs.absent.map((a) => `${a.name} (${a.note})`).join(', ')}</p>}</div>
            )}
          </Card>
          <Card title="Co-Trainer">
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={p.coach} onChange={(e) => void game.setCoach(e.target.checked).then(reload)} /><span>Der Co-Trainer wechselt aus und passt die Taktik an, wenn ich nicht eingreife.</span></label>
          </Card>
        </div>
      </div>
    </>
  );
}

type Tempo = 'pause' | 'normal' | 'fast';
const DELAY: Record<Tempo, number> = { pause: 0, normal: 900, fast: 120 };

function Live({ initial, onFinish, guard, working }: { initial: LiveView; onFinish: () => Promise<void>; guard: <T>(work: () => Promise<T>) => Promise<T | null>; working: boolean }) {
  const [view, setView] = useState(initial);
  const [feed, setFeed] = useState<readonly EventView[]>([]);
  const [tempo, setTempo] = useState<Tempo>('pause');
  const [out, setOut] = useState<number | null>(null);
  const [panel, setPanel] = useState<'sub' | 'tactic' | 'stats'>('stats');
  const [coach, setCoachState] = useState(true);
  const busy = useRef(false);
  const mine = view.isHome ? view.header.home : view.header.away;
  const theirs = view.isHome ? view.header.away : view.header.home;
  const take = useCallback((next: LiveView) => {
    setView(next);
    if (next.newEvents.length > 0) setFeed((f) => [...next.newEvents.filter((e) => e.type !== 'half_time' || true).reverse(), ...f]);
    if (next.newEvents.some((e) => e.type === 'half_time' || e.type === 'full_time')) setTempo('pause');
    return next;
  }, []);
  useEffect(() => {
    if (tempo === 'pause' || view.finished) return;
    const id = setTimeout(() => {
      if (busy.current) return;
      busy.current = true;
      void guard(() => game.playMinutes(1, false)).then((next) => { busy.current = false; if (next) take(next); else setTempo('pause'); });
    }, DELAY[tempo]);
    return () => clearTimeout(id);
  }, [tempo, view, take, guard]);

  const act = async (work: () => Promise<LiveView>): Promise<void> => { setTempo('pause'); const next = await guard(work); if (next) take(next); };
  const skip = async (): Promise<void> => { setTempo('pause'); const next = await guard(() => game.playMinutes(200, true)); if (next) take(next); };
  const onPitch = view.mine.onPitch;
  const subsLeft = view.mine.stats.substitutionsLeft;
  const phaseLabel = view.finished ? 'Abpfiff' : view.phase === 'firstHalf' ? '1. Halbzeit' : view.phase === 'secondHalf' ? '2. Halbzeit' : 'Verlängerung';
  return (
    <>
      <div className="mb-4 rounded-2xl bg-surface p-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
          <div className="flex flex-col items-center gap-1">{crest(view.header.home, 52)}<p className="text-sm font-bold leading-tight">{view.header.home.shortName}</p></div>
          <div><p className="num text-[40px] font-extrabold leading-none" aria-live="polite" aria-label={`Spielstand ${view.score.home} zu ${view.score.away}`}>{view.score.home}:{view.score.away}</p><p className="num mt-1 text-sm text-muted" aria-live="off">{view.finished ? phaseLabel : `${view.minute}. Minute, ${phaseLabel}`}</p></div>
          <div className="flex flex-col items-center gap-1">{crest(view.header.away, 52)}<p className="text-sm font-bold leading-tight">{view.header.away.shortName}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {view.finished ? <button className="btn btn-primary" disabled={working} onClick={() => void onFinish()}>Spielbericht</button> : (
            <>
              <button className={`btn min-h-11 ${tempo === 'pause' ? 'btn-primary' : 'btn-quiet'}`} aria-pressed={tempo === 'pause'} onClick={() => setTempo('pause')}>Pause</button>
              <button className={`btn min-h-11 ${tempo === 'normal' ? 'btn-primary' : 'btn-quiet'}`} aria-pressed={tempo === 'normal'} onClick={() => setTempo('normal')}>Normal</button>
              <button className={`btn min-h-11 ${tempo === 'fast' ? 'btn-primary' : 'btn-quiet'}`} aria-pressed={tempo === 'fast'} onClick={() => setTempo('fast')}>Schnell</button>
              <button className="btn btn-quiet min-h-11" onClick={() => void skip()}>{view.phase === 'firstHalf' ? 'Zur Halbzeit' : 'Zum Ende'}</button>
              <button className="btn btn-quiet min-h-11" disabled={working} onClick={() => { setTempo('pause'); void onFinish(); }}>Sofort beenden</button>
            </>
          )}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="Ticker">
          {feed.length === 0 ? <p className="text-muted">Noch nichts passiert. Starte mit Normal oder Schnell.</p> : (
            <ol className="max-h-[420px] space-y-1.5 overflow-y-auto" aria-live="polite" aria-label="Spielereignisse">
              {feed.map((e, i) => (
                <li key={`${i}-${e.minute}-${e.type}`} className={`grid grid-cols-[40px_minmax(0,1fr)] gap-2 rounded-lg px-2 py-1 text-sm ${IMPORTANT.has(e.type) ? 'bg-raised font-bold' : ''} ${e.mine === true ? 'border-l-4 border-l-info' : e.mine === false ? 'border-l-4 border-l-warn' : ''}`}>
                  <span className="num text-muted">{e.minute}'</span><span>{eventText(e, mine, theirs)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <div>
          <div role="tablist" aria-label="Eingriffe" className="mb-3 flex gap-2">
            {([['stats', 'Zahlen'], ['sub', `Wechsel (${subsLeft})`], ['tactic', 'Taktik']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={panel === k} onClick={() => setPanel(k)} className={`btn min-h-11 flex-1 ${panel === k ? 'btn-primary' : 'btn-quiet'}`}>{l}</button>)}
          </div>
          {panel === 'stats' && (
            <Card>
              <StatRow label="Ballbesitz %" home={view.isHome ? view.mine.stats.possession : view.theirs.stats.possession} away={view.isHome ? view.theirs.stats.possession : view.mine.stats.possession} />
              {([['Schüsse', 'shots'], ['aufs Tor', 'shotsOnTarget'], ['Ecken', 'corners'], ['Fouls', 'fouls'], ['Gelbe Karten', 'yellowCards']] as const).map(([l, k]) => <StatRow key={k} label={l} home={(view.isHome ? view.mine : view.theirs).stats[k]} away={(view.isHome ? view.theirs : view.mine).stats[k]} />)}
              <StatRow label="Erwartete Tore" home={(view.isHome ? view.mine : view.theirs).stats.expectedGoals} away={(view.isHome ? view.theirs : view.mine).stats.expectedGoals} format={(n) => n.toFixed(1)} />
              <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={coach} onChange={(e) => { setCoachState(e.target.checked); void game.setCoach(e.target.checked); }} /><span className="text-sm">Co-Trainer wechselt und passt die Taktik an</span></label>
            </Card>
          )}
          {panel === 'sub' && (
            <Card>
              {view.finished ? <p className="text-muted">Das Spiel ist vorbei.</p> : (
                <>
                  <p className="mb-2 text-sm text-muted">{subsLeft === 0 ? 'Keine Wechsel mehr übrig.' : out === null ? 'Wähle zuerst den Spieler, der rausgeht.' : 'Wähle jetzt den Spieler, der kommt.'}</p>
                  <ul className="divide-y divide-line" aria-label="Auf dem Feld">{onPitch.map((p) => (
                    <li key={p.playerId}><button disabled={subsLeft === 0} aria-pressed={out === p.playerId} onClick={() => setOut(out === p.playerId ? null : p.playerId)} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-1 text-left ${out === p.playerId ? 'bg-info text-[#06162e]' : ''}`}>
                      <Tag position={p.position} /><span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>{p.goals > 0 && <Badge tone="good">{p.goals} Tor{p.goals > 1 ? 'e' : ''}</Badge>}{p.yellow > 0 && <Badge tone="warn">gelb</Badge>}<span className="num w-24 text-right text-sm">F {p.fitness}</span>
                    </button></li>
                  ))}</ul>
                  {out !== null && subsLeft > 0 && (
                    <>
                      <p className="mb-1 mt-4 font-bold">Auf der Bank</p>
                      <ul className="divide-y divide-line" aria-label="Bank">{view.mine.bench.map((p) => (
                        <li key={p.playerId}><button onClick={() => { const o = out; setOut(null); void act(() => game.substitute(o, p.playerId)); }} className="flex min-h-11 w-full items-center gap-2 px-1 text-left"><Tag position={p.natural} /><span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span><span className="num w-24 text-right text-sm">F {p.fitness}</span><span className="num w-8 text-right font-extrabold">{p.overall}</span></button></li>
                      ))}</ul>
                    </>
                  )}
                </>
              )}
            </Card>
          )}
          {panel === 'tactic' && (
            <Card>
              {view.finished ? <p className="text-muted">Das Spiel ist vorbei.</p> : (
                <div className="space-y-4">
                  <label className="block"><span className="mb-1 block text-sm text-muted">Mentalität</span><select className="field" value={view.tactic.mentality} onChange={(e) => void act(() => game.matchTactic({ mentality: e.target.value as (typeof MENTALITIES)[number] }))}>{MENTALITIES.map((m) => <option key={m} value={m}>{MENTALITY[m]}</option>)}</select></label>
                  <label className="block"><span className="mb-1 block text-sm text-muted">Spielstil</span><select className="field" value={view.tactic.style} onChange={(e) => void act(() => game.matchTactic({ style: e.target.value as (typeof STYLES)[number] }))}>{STYLES.map((m) => <option key={m} value={m}>{STYLE[m]}</option>)}</select></label>
                  {(['pressing', 'tempo', 'defensiveLine'] as const).map((key) => (
                    <div key={key}>
                      <p className="flex justify-between text-sm"><span className="text-muted">{INSTRUCTION[key]!.label}</span><span className="num font-bold">{view.tactic.instructions[key]}</span></p>
                      <div className="mt-1 grid grid-cols-3 gap-2">{[[-20, INSTRUCTION[key]!.low], [0, 'so lassen'], [20, INSTRUCTION[key]!.high]].map(([step, label]) => (
                        <button key={String(step)} className="btn btn-quiet min-h-11 px-2 text-sm" disabled={step === 0} onClick={() => void act(() => game.matchTactic({ instructions: { [key]: Math.max(0, Math.min(100, view.tactic.instructions[key] + Number(step))) } }))}>{label}</button>
                      ))}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Report({ report }: { report: ReportView }) {
  const nav = useNav();
  const { header } = report;
  const mineName = report.isHome ? header.home : header.away;
  const theirName = report.isHome ? header.away : header.home;
  const scorers = report.events.filter((e) => e.type === 'goal' || e.type === 'penalty_goal');
  const outcome = { win: 'Sieg', draw: 'Unentschieden', loss: 'Niederlage' }[report.outcome];
  const moraleDelta = report.morale.after - report.morale.before;
  const { before, after } = report.table;
  return (
    <>
      <PageTitle sub={`${header.competition}, ${header.stage}, ${date(header.date)}`}>Spielbericht</PageTitle>
      <div className="mb-4 rounded-2xl bg-surface p-4 text-center">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col items-center gap-1">{crest(header.home, 56)}<p className="font-bold leading-tight">{header.home.name}</p></div>
          <p className="num text-[40px] font-extrabold leading-none" aria-label={`Endstand ${report.score.home} zu ${report.score.away}`}>{report.score.home}:{report.score.away}</p>
          <div className="flex flex-col items-center gap-1">{crest(header.away, 56)}<p className="font-bold leading-tight">{header.away.name}</p></div>
        </div>
        <p className="mt-2 text-sm text-muted">{report.penalties ? `Elfmeterschiessen ${report.penalties.home}:${report.penalties.away}` : report.extraTime ? 'nach Verlängerung' : ''}</p>
        <p className={`mt-1 text-lg font-extrabold ${report.outcome === 'win' ? 'text-primary' : report.outcome === 'loss' ? 'text-danger' : ''}`}>{report.outcome === 'draw' ? outcome : `${outcome} für ${report.outcome === 'loss' ? theirName.name : mineName.name}`}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Torschützen">{scorers.length === 0 ? <p className="text-muted">Keine Tore.</p> : <ul className="space-y-1 text-sm">{scorers.map((e, i) => <li key={i}><span className="num font-bold">{e.minute}'</span> {eventText(e, mineName, theirName)}</li>)}</ul>}</Card>
        <Card title="Auswirkungen">
          <dl className="space-y-2 text-sm">
            {before && after && <div className="flex justify-between"><dt className="text-muted">Tabelle</dt><dd className="font-semibold">Platz {before.position} → {after.position} ({after.points} Punkte)</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Moral der Mannschaft</dt><dd className="num font-semibold">{report.morale.before} → {report.morale.after} ({moraleDelta >= 0 ? '+' : ''}{moraleDelta})</dd></div>
            {report.injuries.length > 0 && <div><dt className="text-muted">Verletzungen</dt><dd className="font-semibold text-danger">{report.injuries.map((i) => `${i.name} (${i.type}, rund ${i.days} Tage)`).join(', ')}</dd></div>}
          </dl>
        </Card>
        <Card title="Zahlen">
          <StatRow label="Ballbesitz %" home={report.stats.home.possession} away={report.stats.away.possession} />
          {([['Schüsse', 'shots'], ['aufs Tor', 'shotsOnTarget'], ['Ecken', 'corners'], ['Fouls', 'fouls'], ['Gelbe Karten', 'yellowCards'], ['Rote Karten', 'redCards']] as const).map(([l, k]) => <StatRow key={k} label={l} home={report.stats.home[k]} away={report.stats.away[k]} />)}
          <StatRow label="Erwartete Tore" home={report.stats.home.expectedGoals} away={report.stats.away.expectedGoals} format={(n) => n.toFixed(1)} />
        </Card>
        <Card title="Noten deiner Spieler">
          <ul className="divide-y divide-line">{report.ratings.map((r) => <li key={r.playerId} className="flex items-center gap-2 py-1.5 text-sm"><Tag position={r.position} /><span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span><span className="text-muted">{r.minutes}'{r.goals > 0 ? `, ${r.goals} Tor${r.goals > 1 ? 'e' : ''}` : ''}{r.assists > 0 ? `, ${r.assists} Vorlage${r.assists > 1 ? 'n' : ''}` : ''}</span><span className={`num w-10 text-right font-extrabold ${r.rating >= 7.5 ? 'text-primary' : r.rating < 5.5 ? 'text-danger' : ''}`}>{r.rating.toFixed(1)}</span></li>)}</ul>
        </Card>
        <Card title="Schlüsselereignisse" className="lg:col-span-2">
          <ol className="space-y-1 text-sm">{report.events.filter((e) => e.type !== 'half_time' && e.type !== 'full_time').map((e, i) => <li key={i} className="grid grid-cols-[40px_minmax(0,1fr)] gap-2"><span className="num text-muted">{e.minute}'</span><span className={IMPORTANT.has(e.type) ? 'font-bold' : ''}>{eventText(e, mineName, theirName)}</span></li>)}</ol>
        </Card>
      </div>
      <div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-primary" onClick={() => nav.go({ name: 'dashboard' })}>Zum Dashboard</button><button className="btn btn-quiet" onClick={() => nav.go({ name: 'competitions' })}>Tabelle ansehen</button></div>
    </>
  );
}
