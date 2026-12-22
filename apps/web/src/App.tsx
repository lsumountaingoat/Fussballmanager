import { useCallback, useEffect, useState } from 'react';
import type { CareerOptions, CareerView } from '@fm/game';
import { game, GameError, onProgress } from './client.ts';
import { saveFile } from './download.ts';
import { Game } from './ui/Game.tsx';
import { NewCareer } from './ui/NewCareer.tsx';
import { Start } from './ui/Start.tsx';
import type { SaveSummary, StartInfo } from './worker/protocol.ts';

type Screen = { name: 'start' } | { name: 'new' } | { name: 'club'; id: string; view: CareerView; fresh: boolean };

const describe = (error: unknown): string =>
  error instanceof GameError && !error.expected ? `Das hat nicht geklappt. Technische Meldung: ${error.message}` : error instanceof Error ? error.message : String(error);

export function App() {
  const [info, setInfo] = useState<StartInfo | null>(null);
  const [saves, setSaves] = useState<readonly SaveSummary[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: 'start' });
  const [busy, setBusy] = useState<string | null>('Spiel wird geladen');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => onProgress(setBusy), []);
  useEffect(() => {
    game.start().then((result) => { setInfo(result); setSaves(result.saves); }, (e: unknown) => setError(describe(e))).finally(() => setBusy(null));
  }, []);

  const run = useCallback(async (label: string, work: () => Promise<void>) => {
    setError(null);
    setBusy(label);
    try { await work(); } catch (e) { setError(describe(e)); } finally { setBusy(null); }
  }, []);

  const start = (career: CareerOptions): void => void run('Deine Welt entsteht', async () => {
    // Bittet den Browser, die Spielstände bei Platzmangel nicht zu löschen.
    await navigator.storage?.persist?.().catch(() => false);
    const { id, view } = await game.createCareer({ name: `${career.manager.firstName.trim()} ${career.manager.lastName.trim()}`, createdAt: new Date().toISOString(), career });
    setScreen({ name: 'club', id, view, fresh: true });
    scrollTo(0, 0);
  });
  const open = (id: string): void => void run('Spielstand wird geladen', async () => {
    const { view } = await game.openSave(id);
    setScreen({ name: 'club', id, view, fresh: false });
    scrollTo(0, 0);
  });
  const exportSave = (id: string): void => void run('Datei wird erstellt', async () => {
    const { fileName, bytes } = await game.exportSave(id);
    await saveFile(fileName, bytes);
  });
  const home = (): void => void run('Einen Moment', async () => {
    setSaves(await game.refreshSaves());
    setScreen({ name: 'start' });
    scrollTo(0, 0);
  });

  return (
    <>
      {info && screen.name === 'start' && <Start info={info} saves={saves} onSaves={(s) => { setError(null); setSaves(s); }} onNew={() => { setError(null); setScreen({ name: 'new' }); scrollTo(0, 0); }} onOpen={open} onError={(e) => setError(describe(e))} busy={busy !== null} />}
      {screen.name === 'new' && <NewCareer onStart={start} onBack={() => { setError(null); setScreen({ name: 'start' }); }} error={error} />}
      {screen.name === 'club' && <Game key={screen.id} view={screen.view} fresh={screen.fresh} onHome={home} onExport={() => exportSave(screen.id)} onError={(e) => setError(describe(e))} />}
      {error && screen.name !== 'new' && (
        <div role="alert" className="fixed inset-x-0 bottom-0 z-20 bg-danger p-4 font-semibold text-[#2a0707]">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4"><p className="min-w-0 break-words">{error}</p>{info && <button className="btn border border-current/50" onClick={() => setError(null)}>Schliessen</button>}</div>
        </div>
      )}
      {busy && (
        <div role="status" className="fixed inset-0 z-30 grid place-items-center bg-ground/95 p-6 text-center">
          <div className="w-full max-w-sm"><p className="text-2xl font-extrabold">{busy}</p><div className="mt-5 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full w-1/3 rounded-full bg-primary" style={{ animation: 'slide 1.4s ease-in-out infinite' }} /></div></div>
        </div>
      )}
    </>
  );
}
