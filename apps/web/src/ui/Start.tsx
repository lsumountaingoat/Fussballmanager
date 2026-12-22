import { useRef, useState } from 'react';
import { game } from '../client.ts';
import type { SaveSummary, StartInfo, StorageTestResult } from '../worker/protocol.ts';
import { CloudPanel } from './CloudPanel.tsx';
import { Crest } from './Crest.tsx';
import { date, megabytes } from './format.ts';

const MODE_TEXT = {
  persistent: 'Spielstände werden dauerhaft in diesem Browser gespeichert.',
  snapshot: 'Spielstände werden in diesem Browser gesichert (Ausweichlösung).',
  memory: 'Dieser Browser erlaubt kein dauerhaftes Speichern. Sichere deinen Spielstand als Datei, bevor du die Seite schliesst.',
};

interface Props {
  info: StartInfo;
  saves: readonly SaveSummary[];
  onSaves: (saves: readonly SaveSummary[]) => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onError: (error: unknown) => void;
  busy: boolean;
}

export function Start({ info, saves, onSaves, onNew, onOpen, onError, busy }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [test, setTest] = useState<StorageTestResult | 'running' | null>(null);

  const importFile = async (chosen: File | undefined): Promise<void> => {
    if (!chosen) return;
    try {
      onSaves(await game.importSave({ bytes: new Uint8Array(await chosen.arrayBuffer()) }));
    } catch (error) {
      onError(error);
    }
    if (file.current) file.current.value = '';
  };
  const remove = async (id: string): Promise<void> => {
    setConfirming(null);
    try { onSaves(await game.deleteSave(id)); } catch (error) { onError(error); }
  };
  const runTest = async (): Promise<void> => {
    setTest('running');
    try { setTest(await game.testStorage()); } catch (error) { setTest(null); onError(error); }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:pt-16">
      <h1 className="text-[34px] font-extrabold leading-tight sm:text-[44px]">Fussballmanager</h1>
      <p className="mt-2 max-w-xl text-muted">Übernimm einen schwachen Verein in einer unteren Liga und führe ihn nach oben. Sommer 2026.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={onNew} disabled={busy}>Neue Karriere</button>
        <button className="btn btn-quiet" onClick={() => file.current?.click()} disabled={busy}>Spielstand importieren</button>
        <input ref={file} id="import-file" type="file" accept=".sqlite,application/vnd.sqlite3,application/octet-stream" className="sr-only" aria-label="Spielstand-Datei wählen" tabIndex={-1} onChange={(e) => void importFile(e.target.files?.[0])} />
      </div>

      <h2 className="mt-12 text-xl font-bold">Deine Karrieren</h2>
      {saves.length === 0 ? (
        <p className="mt-2 text-muted">Noch keine. Starte eine neue Karriere, sie wird automatisch gespeichert.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {saves.map((save) => (
            <li key={save.id} className="rounded-2xl bg-surface p-4">
              <div className="flex items-center gap-4">
                <Crest seed={save.crestSeed} primary={save.primaryColor} secondary={save.secondaryColor} label={save.shortName} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold leading-snug">{save.clubName}</p>
                  <p className="text-sm text-muted">{save.managerName}, {save.leagueName}</p>
                  <p className="num text-sm text-muted">{date(save.gameDate)}, {megabytes(save.sizeBytes)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {confirming === save.id ? (
                  <>
                    <p className="w-full text-sm">Diese Karriere endgültig löschen?</p>
                    <button className="btn bg-danger text-[#2a0707]" onClick={() => void remove(save.id)}>Löschen</button>
                    <button className="btn btn-quiet" onClick={() => setConfirming(null)}>Behalten</button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-primary" onClick={() => onOpen(save.id)} disabled={busy}>Weiterspielen</button>
                    <button className="btn btn-quiet" onClick={() => setConfirming(save.id)} disabled={busy}>Löschen …</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <CloudPanel saves={saves} busy={busy} onSaves={onSaves} onError={onError} />

      <section className="mt-12 rounded-2xl border border-line p-4">
        <h2 className="text-lg font-bold">Speicher auf diesem Gerät</h2>
        <p className={`mt-1 text-sm ${info.mode === 'memory' ? 'text-warn' : 'text-muted'}`}>{MODE_TEXT[info.mode]}</p>
        <button className="btn btn-quiet mt-4" onClick={() => void runTest()} disabled={busy || test === 'running'}>{test === 'running' ? 'Test läuft …' : 'Speicher testen'}</button>
        {test && test !== 'running' && (
          <div className="mt-4" role="status">
            <p className={`font-bold ${test.steps.every((s) => s.ok) ? 'text-primary' : 'text-danger'}`}>{test.steps.every((s) => s.ok) ? 'Alles in Ordnung' : 'Der Test ist fehlgeschlagen'}</p>
            <dl className="mt-2 divide-y divide-line text-sm">
              {test.steps.map((s) => (
                <div key={s.label} className="flex items-baseline justify-between gap-4 py-2">
                  <dt>{s.label}<span className={`block ${s.ok ? 'text-muted' : 'text-danger'}`}>{s.detail}</span></dt>
                  <dd className="num shrink-0">{Math.round(s.ms)} ms</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <details className="mt-3 text-sm text-muted">
          <summary className="py-2">Technische Angaben</summary>
          <p className="break-words">Modus: {info.mode}, SQLite {info.sqliteVersion}{info.fallbackReason ? `. Grund für die Ausweichlösung: ${info.fallbackReason}` : ''}</p>
        </details>
      </section>
    </main>
  );
}
