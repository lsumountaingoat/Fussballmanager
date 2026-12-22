import { useEffect, useState } from 'react';
import { FORMATION_SLOTS, FORMATIONS, MENTALITIES, STYLES, type Formation, type Position } from '@fm/config';
import type { TacticsScreen } from '@fm/game';
import { game } from '../client.ts';
import { FORMATION_NAME, INSTRUCTION, MENTALITY, STATUS, STYLE } from '../ui/labels.ts';
import { Badge, Card, Loading, Meter, PageTitle, Tabs, Tag, useNav, useView } from '../ui/kit.tsx';

const TABS = [['lineup', 'Aufstellung'], ['instructions', 'Anweisungen']] as const;
const LEFT = new Set<Position>(['LV', 'LAV', 'LM', 'LF']);
const RIGHT = new Set<Position>(['RV', 'RAV', 'RM', 'RF']);
const ROW: Record<Position, number> = { TW: 0.07, IV: 0.24, LV: 0.26, RV: 0.26, LAV: 0.44, RAV: 0.44, ZDM: 0.4, ZM: 0.54, LM: 0.57, RM: 0.57, ZOM: 0.7, LF: 0.82, RF: 0.82, ST: 0.9 };

/** Lage der elf Plätze auf dem Spielfeld, 0 bis 1. Nur Darstellung, keine Spielregel. */
export function pitchLayout(formation: Formation): { x: number; y: number }[] {
  const slots = FORMATION_SLOTS[formation];
  const rows = new Map<number, number[]>();
  slots.forEach((p, i) => rows.set(ROW[p], [...(rows.get(ROW[p]) ?? []), i]));
  const out: { x: number; y: number }[] = slots.map(() => ({ x: 0.5, y: 0 }));
  for (const [y, indexes] of rows) {
    const sorted = [...indexes].sort((a, b) => (LEFT.has(slots[a]!) ? 0 : RIGHT.has(slots[a]!) ? 2 : 1) - (LEFT.has(slots[b]!) ? 0 : RIGHT.has(slots[b]!) ? 2 : 1) || a - b);
    sorted.forEach((index, rank) => { out[index] = { x: sorted.length === 1 ? 0.5 : 0.12 + (0.76 * rank) / (sorted.length - 1), y }; });
  }
  return out;
}

type Pick = { kind: 'start' | 'bench'; index: number } | null;

export function TacticsPage() {
  const nav = useNav();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('lineup');
  const { data, error, reload } = useView(() => game.tactics());
  const [screen, setScreen] = useState<TacticsScreen | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { if (data) setScreen(data); }, [data]);
  if (!screen) return <Loading error={error} />;
  const run = async (work: () => Promise<TacticsScreen>): Promise<void> => {
    setProblem(null);
    try { setScreen(await work()); nav.bump(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); reload(); }
  };
  return (
    <>
      <PageTitle sub={`Teamchemie ${screen.chemistry}, Formation ${FORMATION_NAME[screen.tactic.formation]}`} action={!screen.lineup.automatic ? <button className="btn btn-quiet" onClick={() => void run(() => game.automaticLineup())}>Zur Automatik</button> : <Badge tone="info">Automatik: der Assistent stellt auf</Badge>}>Taktik</PageTitle>
      {problem && <p role="alert" className="mb-4 rounded-xl bg-danger p-3 font-semibold text-[#2a0707]">{problem}</p>}
      <Tabs label="Taktik" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'lineup' ? <LineupEditor screen={screen} run={run} /> : <Instructions screen={screen} run={run} />}
    </>
  );
}

function LineupEditor({ screen, run }: { screen: TacticsScreen; run: (work: () => Promise<TacticsScreen>) => Promise<void> }) {
  const [pick, setPick] = useState<Pick>(null);
  const { lineup } = screen;
  const starters = lineup.starters.map((p) => p.playerId);
  const bench = lineup.bench.map((p) => p.playerId);
  const byId = new Map(screen.squad.map((p) => [p.playerId, p]));
  const layout = pitchLayout(lineup.formation);
  const apply = (s: number[], b: number[]): void => { setPick(null); void run(() => game.setLineup(s, b)); };

  const assign = (playerId: number): void => {
    if (!pick) return;
    const s = [...starters];
    const b = [...bench];
    const here = pick.kind === 'start' ? s[pick.index] : b[pick.index];
    const fromStart = s.indexOf(playerId);
    const fromBench = b.indexOf(playerId);
    // Das gewählte Plätzchen übernimmt den Spieler; wer dort war, tauscht an den alten Platz, sonst fliegt er raus.
    if (pick.kind === 'start') s[pick.index] = playerId; else b[pick.index] = playerId;
    if (fromStart >= 0 && !(pick.kind === 'start' && fromStart === pick.index)) { if (here !== undefined) s[fromStart] = here; else s.splice(fromStart, 1); }
    if (fromBench >= 0 && !(pick.kind === 'bench' && fromBench === pick.index)) { if (here !== undefined) b[fromBench] = here; else b.splice(fromBench, 1); }
    apply(s, b);
  };
  const removeFromBench = (index: number): void => apply(starters, bench.filter((_, i) => i !== index));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="formation">Formation</label>
          <select id="formation" className="field w-auto" value={lineup.formation} onChange={(e) => void run(() => game.setTactic({ formation: e.target.value as Formation }))}>{FORMATIONS.map((f) => <option key={f} value={f}>{FORMATION_NAME[f]}{(screen.formations.find((x) => x.formation === f)?.familiarity ?? 0) > 0 ? ` (eingespielt ${screen.formations.find((x) => x.formation === f)!.familiarity})` : ''}</option>)}</select>
          <label className="sr-only" htmlFor="captain">Kapitän</label>
          <select id="captain" className="field w-auto" value={screen.captainId ?? ''} onChange={(e) => void run(() => game.captain(Number(e.target.value)))}>{screen.captainId === null && <option value="">Kein Kapitän</option>}{screen.squad.map((p) => <option key={p.playerId} value={p.playerId}>Kapitän: {p.name}</option>)}</select>
        </div>
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[460px] rounded-2xl border border-line bg-[#14432c]" role="group" aria-label="Spielfeld">
          <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/25" /><div aria-hidden className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25" />
          {lineup.starters.map((p, i) => {
            const at = layout[i]!;
            const selected = pick?.kind === 'start' && pick.index === i;
            const tone = p.status === 'injured' || p.status === 'suspended' ? 'border-danger' : p.status === 'tired' || (p.natural !== p.position) ? 'border-warn' : 'border-transparent';
            return (
              <button key={p.playerId} aria-pressed={selected} aria-label={`${p.position}: ${p.name}, Stärke ${p.overall}, Fitness ${p.fitness}${p.note ? `, ${p.note}` : ''}`} onClick={() => setPick(selected ? null : { kind: 'start', index: i })}
                className={`absolute grid min-h-[48px] w-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-lg border-2 px-1 py-0.5 text-center leading-tight ${tone} ${selected ? 'bg-info text-[#06162e]' : 'bg-ground/90'}`} style={{ left: `${at.x * 100}%`, top: `${(1 - at.y) * 100}%` }}>
                <span className="block max-w-full truncate text-[12px] font-bold">{p.name.split(' ').at(-1)}</span>
                <span className="num text-[11px]"><span className="font-extrabold">{p.position}</span> {p.overall} <span className="opacity-80">F{p.fitness}</span></span>
              </button>
            );
          })}
        </div>
        <Card title={`Bank (${bench.length} von 9)`}>
          <ul className="divide-y divide-line">
            {lineup.bench.map((p, i) => (
              <li key={p.playerId} className="flex items-center gap-2 py-1.5">
                <button className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left ${pick?.kind === 'bench' && pick.index === i ? 'bg-info text-[#06162e]' : ''}`} aria-pressed={pick?.kind === 'bench' && pick.index === i} onClick={() => setPick(pick?.kind === 'bench' && pick.index === i ? null : { kind: 'bench', index: i })}>
                  <Tag position={p.natural} /><span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span><span className="num font-bold">{p.overall}</span>{p.status !== 'ok' && <Badge tone="bad">{STATUS[p.status]}</Badge>}
                </button>
                <button className="min-h-11 px-2 text-sm text-muted" aria-label={`${p.name} von der Bank nehmen`} onClick={() => removeFromBench(i)}>Entfernen</button>
              </li>
            ))}
          </ul>
          {bench.length < 9 && <button className={`btn mt-2 w-full ${pick?.kind === 'bench' && pick.index === bench.length ? 'btn-primary' : 'btn-quiet'}`} onClick={() => setPick({ kind: 'bench', index: bench.length })}>Bankplatz besetzen</button>}
        </Card>
      </div>
      <div className="space-y-4">
        {screen.warnings.length > 0 && (
          <Card title="Warnungen"><ul className="space-y-1.5">{screen.warnings.map((w) => <li key={w} className="flex gap-2 text-sm"><Badge tone="warn">Achtung</Badge><span>{w}</span></li>)}</ul></Card>
        )}
        <Card title={pick ? (pick.kind === 'start' ? `Wer spielt ${lineup.starters[pick.index]?.position ?? ''}?` : 'Wer sitzt auf der Bank?') : 'Kader'}>
          {!pick && <p className="mb-2 text-sm text-muted">Tippe auf einen Platz im Feld oder auf der Bank und wähle dann den Spieler.</p>}
          <ul className="divide-y divide-line" aria-label="Spieler zur Auswahl">
            {screen.squad.map((p) => {
              const place = starters.includes(p.playerId) ? 'Startelf' : bench.includes(p.playerId) ? 'Bank' : null;
              return (
                <li key={p.playerId}><button disabled={!pick} onClick={() => assign(p.playerId)} className="flex min-h-12 w-full items-center gap-2 px-1 py-1 text-left disabled:cursor-default">
                  <Tag position={p.natural} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-xs text-muted">Fitness {p.fitness}, Form {p.form}{p.note && p.status !== 'ok' ? `, ${p.note}` : ''}</span></span>
                  {place && <Badge tone="info">{place}</Badge>}{p.status !== 'ok' && <Badge tone={p.status === 'tired' ? 'warn' : 'bad'}>{STATUS[p.status]}</Badge>}<span className="num w-8 text-right text-lg font-extrabold">{p.overall}</span>
                </button></li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Instructions({ screen, run }: { screen: TacticsScreen; run: (work: () => Promise<TacticsScreen>) => Promise<void> }) {
  const { tactic } = screen;
  const [draft, setDraft] = useState(tactic.instructions);
  useEffect(() => setDraft(tactic.instructions), [tactic.instructions]);
  const commit = (key: keyof typeof draft): void => { if (draft[key] !== tactic.instructions[key]) void run(() => game.setTactic({ instructions: { [key]: draft[key] } })); };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Grundhaltung">
        <div className="space-y-4">
          <label className="block"><span className="mb-1 block text-sm text-muted">Mentalität</span><select className="field" value={tactic.mentality} onChange={(e) => void run(() => game.setTactic({ mentality: e.target.value as (typeof MENTALITIES)[number] }))}>{MENTALITIES.map((m) => <option key={m} value={m}>{MENTALITY[m]}</option>)}</select></label>
          <label className="block"><span className="mb-1 block text-sm text-muted">Spielstil</span><select className="field" value={tactic.style} onChange={(e) => void run(() => game.setTactic({ style: e.target.value as (typeof STYLES)[number] }))}>{STYLES.map((m) => <option key={m} value={m}>{STYLE[m]}</option>)}</select></label>
        </div>
      </Card>
      <Card title="Anweisungen">
        <div className="space-y-4">
          {(Object.keys(INSTRUCTION) as (keyof typeof draft)[]).map((key) => (
            <label key={key} className="block">
              <span className="flex justify-between text-sm"><span className="text-muted">{INSTRUCTION[key]!.label}</span><span className="num font-bold">{draft[key]}</span></span>
              <input type="range" min={0} max={100} step={5} className="mt-1 h-8 w-full accent-[#45d483]" value={draft[key]} aria-label={INSTRUCTION[key]!.label}
                onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })} onPointerUp={() => commit(key)} onKeyUp={() => commit(key)} onBlur={() => commit(key)} />
              <span className="flex justify-between text-xs text-muted"><span>{INSTRUCTION[key]!.low}</span><span>{INSTRUCTION[key]!.high}</span></span>
            </label>
          ))}
        </div>
      </Card>
      <Card title="Eingespielt" className="md:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2"><Meter label="Teamchemie" value={screen.chemistry} />{screen.formations.map((f) => <Meter key={f.formation} label={`Formation ${FORMATION_NAME[f.formation]}`} value={f.familiarity} />)}</div>
        <p className="mt-3 text-sm text-muted">Je öfter du eine Formation spielst, desto besser ist die Mannschaft darin eingespielt. Ein Wechsel kostet am Anfang etwas Stärke.</p>
      </Card>
    </div>
  );
}
