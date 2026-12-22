import { useCallback, useEffect, useState } from 'react';
import { game } from '../client.ts';
import { cloudConfigured, getCloud } from '../cloud/index.ts';
import type { CloudBackup, CloudUser } from '../cloud/backup.ts';
import type { SaveSummary } from '../worker/protocol.ts';
import { date, megabytes } from './format.ts';

interface Props { saves: readonly SaveSummary[]; busy: boolean; onSaves: (saves: readonly SaveSummary[]) => void; onError: (error: unknown) => void }

/** Login und Sicherungskopien in der Cloud. Ohne Einrichtung bleibt es bei einem Hinweis, das Spiel läuft ganz ohne. */
export function CloudPanel({ saves, busy, onSaves, onError }: Props) {
  const [user, setUser] = useState<CloudUser | null | 'loading'>('loading');
  const [backups, setBackups] = useState<readonly CloudBackup[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [working, setWorking] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const refresh = useCallback(async (who: CloudUser): Promise<void> => {
    setBackups(await (await getCloud()).list(who));
  }, []);

  useEffect(() => {
    if (!cloudConfigured) return;
    let cancelled = false;
    void (async () => {
      try {
        const who = await (await getCloud()).user();
        if (cancelled) return;
        setUser(who);
        if (who) await refresh(who);
      } catch { if (!cancelled) setUser(null); }
    })();
    return () => { cancelled = true; };
  }, [refresh]);

  if (!cloudConfigured) {
    return (
      <section className="mt-12 rounded-2xl border border-line p-4" aria-label="Cloud-Sicherung">
        <h2 className="text-lg font-bold">Cloud-Sicherung</h2>
        <p className="mt-1 text-sm text-muted">In dieser Installation ist die Cloud nicht eingerichtet. Deine Spielstände bleiben in diesem Browser. Mit «Als Datei sichern» im Spiel nimmst du eine Kopie mit.</p>
      </section>
    );
  }

  const work = async (label: string, job: () => Promise<void>): Promise<void> => {
    setWorking(label); setNote(null);
    try { await job(); } catch (error) { onError(error); } finally { setWorking(null); }
  };
  const login = (mode: 'in' | 'up') => work(mode === 'in' ? 'Anmelden' : 'Konto anlegen', async () => {
    const cloud = await getCloud();
    if (mode === 'in') { const who = await cloud.signIn(email, password); setUser(who); await refresh(who); setPassword(''); return; }
    const result = await cloud.signUp(email, password);
    setPassword('');
    if (result.user) { setUser(result.user); await refresh(result.user); } else setNote('Wir haben dir eine E-Mail geschickt. Bestätige sie und melde dich danach an.');
  });
  const out = () => work('Abmelden', async () => { await (await getCloud()).signOut(); setUser(null); setBackups([]); });
  const upload = (save: SaveSummary) => work('Sichern', async () => {
    const cloud = await getCloud();
    const { bytes } = await game.exportSave(save.id);
    await cloud.backup(user as CloudUser, save.id, `${save.managerName} ${save.clubName}`, bytes);
    await refresh(user as CloudUser);
    setNote(`«${save.clubName}» ist in der Cloud gesichert.`);
  });
  const restore = (b: CloudBackup) => work('Wiederherstellen', async () => {
    const bytes = await (await getCloud()).restore(b.path);
    onSaves(await game.importSave({ bytes }));
    setNote(`«${b.label}» ist wieder auf diesem Gerät.`);
  });
  const remove = (b: CloudBackup) => work('Löschen', async () => { await (await getCloud()).remove(b.path); setConfirming(null); await refresh(user as CloudUser); });

  const inCloud = new Set(backups.map((b) => b.saveId));
  return (
    <section className="mt-12 rounded-2xl border border-line p-4" aria-label="Cloud-Sicherung">
      <h2 className="text-lg font-bold">Cloud-Sicherung</h2>
      {user === 'loading' ? <p className="mt-1 text-sm text-muted">Einen Moment …</p> : user === null ? (
        <form className="mt-2 space-y-3" onSubmit={(e) => { e.preventDefault(); void login('in'); }}>
          <p className="text-sm text-muted">Melde dich an, um Spielstände zu sichern und auf einem anderen Gerät weiterzuspielen. Das Spiel selbst läuft weiter in deinem Browser.</p>
          <label className="block text-sm font-bold" htmlFor="cloud-email">E-Mail<input id="cloud-email" type="email" autoComplete="email" required className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-ground px-3 font-normal" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block text-sm font-bold" htmlFor="cloud-password">Passwort<input id="cloud-password" type="password" autoComplete="current-password" required minLength={8} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-ground px-3 font-normal" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={working !== null || busy}>Anmelden</button>
            <button type="button" className="btn btn-quiet" disabled={working !== null || busy || !email || password.length < 8} onClick={() => void login('up')}>Konto anlegen</button>
          </div>
        </form>
      ) : (
        <div className="mt-2 space-y-4">
          <p className="text-sm">Angemeldet als <strong>{user.email}</strong> <button className="btn btn-quiet ml-2" onClick={() => void out()} disabled={working !== null}>Abmelden</button></p>
          {saves.length > 0 && (
            <div>
              <h3 className="font-bold">Auf diesem Gerät</h3>
              <ul className="mt-2 divide-y divide-line">
                {saves.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0"><span className="block font-semibold">{s.clubName}</span><span className="block text-sm text-muted">{s.managerName}, {date(s.gameDate)}{inCloud.has(s.id) ? ', schon in der Cloud' : ''}</span></span>
                    <button className="btn btn-quiet" onClick={() => void upload(s)} disabled={working !== null || busy}>{inCloud.has(s.id) ? 'Cloud aktualisieren' : 'In die Cloud sichern'}</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <h3 className="font-bold">In der Cloud</h3>
            {backups.length === 0 ? <p className="mt-1 text-sm text-muted">Noch keine Sicherung.</p> : (
              <ul className="mt-2 divide-y divide-line">
                {backups.map((b) => (
                  <li key={b.path} className="py-2">
                    <span className="block font-semibold">{b.label}</span>
                    <span className="block text-sm text-muted">{b.updatedAt ? date(b.updatedAt.slice(0, 10)) : ''} {megabytes(b.sizeBytes)}</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {confirming === b.path ? (
                        <><span className="w-full text-sm">Diese Sicherung endgültig löschen?</span><button className="btn bg-danger text-[#2a0707]" onClick={() => void remove(b)}>Löschen</button><button className="btn btn-quiet" onClick={() => setConfirming(null)}>Behalten</button></>
                      ) : (
                        <><button className="btn btn-quiet" onClick={() => void restore(b)} disabled={working !== null || busy}>Auf dieses Gerät holen</button><button className="btn btn-quiet" onClick={() => setConfirming(b.path)} disabled={working !== null}>Löschen …</button></>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {working && <p role="status" className="mt-3 text-sm text-muted">{working} …</p>}
      {note && <p role="status" className="mt-3 text-sm font-semibold text-primary">{note}</p>}
    </section>
  );
}
