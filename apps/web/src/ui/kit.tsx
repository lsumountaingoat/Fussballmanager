import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ClubTag } from '@fm/game';
import { Crest } from './Crest.tsx';

/** Wohin man in der Karriere navigieren kann. */
export type Route =
  | { name: 'dashboard' } | { name: 'inbox' } | { name: 'squad' } | { name: 'player'; id: number } | { name: 'tactics' }
  | { name: 'competitions'; key?: string } | { name: 'club'; id?: number } | { name: 'calendar' } | { name: 'match' }
  | { name: 'transfers'; tab?: 'search' | 'offers' | 'watch' } | { name: 'scouting' } | { name: 'finance' } | { name: 'skills' } | { name: 'training' } | { name: 'chemistry' } | { name: 'facilities' } | { name: 'world' } | { name: 'board' } | { name: 'jobs' };

export interface Nav {
  readonly route: Route;
  go(route: Route): void;
  back(): void;
  /** Zählt hoch, sobald sich der Spielstand geändert hat. Ansichten laden dann neu. */
  readonly version: number;
  bump(): void;
  readonly busy: boolean;
}
export const NavContext = createContext<Nav | null>(null);
export const useNav = (): Nav => {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('Navigation fehlt');
  return nav;
};

/** Lädt eine Ansicht beim Öffnen und nach jeder Änderung des Spielstands neu. */
export function useView<T>(load: () => Promise<T>, deps: readonly unknown[] = []): { data: T | null; error: string | null; reload: () => void } {
  const { version } = useNav();
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let cancelled = false;
    load().then((data) => { if (!cancelled) setState({ data, error: null }); }, (e: unknown) => { if (!cancelled) setState((s) => ({ ...s, error: e instanceof Error ? e.message : String(e) })); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, again, ...deps]);
  return { ...state, reload: () => setAgain((n) => n + 1) };
}

export function Loading({ error }: { error?: string | null }) {
  return error ? <p role="alert" className="rounded-xl bg-danger p-4 font-semibold text-[#2a0707]">{error}</p> : <p className="py-10 text-center text-muted" role="status">Wird geladen</p>;
}

export const Card = ({ title, children, action, className = '' }: { title?: string; children: ReactNode; action?: ReactNode; className?: string }) => (
  <section className={`rounded-2xl bg-surface p-4 ${className}`}>
    {(title || action) && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-[17px] font-bold">{title}</h2>{action}</div>}
    {children}
  </section>
);

export const PageTitle = ({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[24px] font-extrabold leading-tight sm:text-[26px]">{children}</h1>{sub && <p className="text-muted">{sub}</p>}</div>{action}</div>
);

export const Tag = ({ position }: { position: string }) => <span className="inline-block min-w-[44px] rounded-lg bg-raised px-1 py-1 text-center text-sm font-bold">{position}</span>;

const TONES = { good: 'bg-primary text-[#07170e]', warn: 'bg-warn text-[#2b1d00]', bad: 'bg-danger text-[#2a0707]', info: 'bg-info text-[#06162e]', quiet: 'bg-raised text-ink' } as const;
export const Badge = ({ tone = 'quiet', children }: { tone?: keyof typeof TONES; children: ReactNode }) => <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-extrabold ${TONES[tone]}`}>{children}</span>;

/** Balken mit Zahl. Der Wert steht immer auch als Text da, die Farbe ist nur Zugabe. */
export function Meter({ value, label, max = 100, goodAbove = 70, badBelow = 40 }: { value: number; label: string; max?: number; goodAbove?: number; badBelow?: number }) {
  const tone = value >= goodAbove ? 'bg-primary' : value < badBelow ? 'bg-danger' : 'bg-warn';
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="text-muted">{label}</span><span className="num font-bold">{value}</span></div>
      <div className="mt-1 h-2 rounded-full bg-raised" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} /></div>
    </div>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange, label }: { tabs: readonly (readonly [K, string])[]; value: K; onChange: (key: K) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="mb-5 flex overflow-x-auto border-b border-line">
      {tabs.map(([key, text]) => (
        <button key={key} role="tab" aria-selected={value === key} onClick={() => onChange(key)} className={`min-h-12 shrink-0 border-b-[3px] px-3 font-bold ${value === key ? 'border-primary text-ink' : 'border-transparent text-muted'}`}>{text}</button>
      ))}
    </div>
  );
}

export function ClubLink({ club, crest = 28, bold = false }: { club: ClubTag; crest?: number; bold?: boolean }) {
  const nav = useNav();
  return (
    <button className="inline-flex min-h-8 items-center gap-2 text-left hover:underline" onClick={() => nav.go({ name: 'club', id: club.clubId })}>
      <Crest seed={club.crestSeed} primary={club.primaryColor} secondary={club.secondaryColor} label={club.shortName} size={crest} />
      <span className={bold ? 'font-bold' : ''}>{club.name}</span>
    </button>
  );
}

export function PlayerLink({ id, name }: { id: number; name: string }) {
  const nav = useNav();
  return <button className="text-left font-semibold hover:underline" onClick={() => nav.go({ name: 'player', id })}>{name}</button>;
}

export const Form = ({ results }: { results: readonly { result: 'S' | 'U' | 'N' }[] }) => (
  <span className="inline-flex gap-1" role="img" aria-label={results.length === 0 ? 'noch keine Spiele' : `Form: ${results.map((r) => ({ S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' })[r.result]).join(', ')}`}>
    {results.length === 0 && <span className="text-sm text-muted">noch keine Spiele</span>}
    {[...results].reverse().map((r, i) => <span key={i} aria-hidden className={`grid h-6 w-6 place-items-center rounded text-xs font-extrabold ${r.result === 'S' ? 'bg-primary text-[#07170e]' : r.result === 'N' ? 'bg-danger text-[#2a0707]' : 'bg-raised'}`}>{r.result}</span>)}
  </span>
);

export const StatRow = ({ label, home, away, format = (n: number) => String(n) }: { label: string; home: number; away: number; format?: (n: number) => string }) => {
  const total = home + away;
  const share = total === 0 ? 50 : (home / total) * 100;
  return (
    <div className="py-1.5">
      <div className="flex justify-between text-sm"><span className="num font-bold">{format(home)}</span><span className="text-muted">{label}</span><span className="num font-bold">{format(away)}</span></div>
      <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-raised"><div className="bg-info" style={{ width: `${share}%` }} /><div className="bg-warn" style={{ width: `${100 - share}%` }} /></div>
    </div>
  );
};

export const readableOn = (hex: string): string => {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.057 ? '#ffffff' : '#10141c';
};
