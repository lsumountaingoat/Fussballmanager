import { describe, expect, it } from 'vitest';
import { Cloud, CloudError, compress, decompress, parsePath, pathOf, plainError, safeLabel, type SupabaseLike } from '../src/cloud/backup.ts';

/** Ein Speicher im Arbeitsspeicher, der sich wie der Dienst verhält: Konten, Ordner pro Nutzer, Ersetzen beim Hochladen. */
function fake() {
  const accounts = new Map<string, { id: string; password: string }>();
  const files = new Map<string, Uint8Array>();
  let current: { id: string; email: string } | null = null;
  const err = (message: string) => ({ message });
  const client: SupabaseLike = {
    auth: {
      async getUser() { return { data: { user: current }, error: null }; },
      async signInWithPassword({ email, password }) {
        const a = accounts.get(email);
        if (!a || a.password !== password) return { data: { user: null }, error: err('Invalid login credentials') };
        current = { id: a.id, email };
        return { data: { user: current }, error: null };
      },
      async signUp({ email, password }) {
        if (accounts.has(email)) return { data: { user: null, session: null }, error: err('User already registered') };
        const id = `u${accounts.size + 1}`;
        accounts.set(email, { id, password });
        if (!confirm) current = { id, email };
        return { data: { user: { id, email }, session: confirm ? null : {} }, error: null };
      },
      async signOut() { current = null; return { error: null }; },
    },
    storage: { from: () => ({
      async upload(path, body) {
        if (!current || !path.startsWith(`${current.id}/`)) return { error: err('new row violates row-level security policy') };
        files.set(path, body instanceof Uint8Array ? body : new Uint8Array());
        return { error: null };
      },
      async download(path) {
        const f = files.get(path);
        if (!current || !path.startsWith(`${current.id}/`) || !f) return { data: null, error: err('Object not found') };
        return { data: new Blob([f as BlobPart]), error: null };
      },
      async list(folder) {
        if (!current || folder !== current.id) return { data: [], error: null };
        return { data: [...files.entries()].filter(([p]) => p.startsWith(`${folder}/`)).map(([p, b]) => ({ name: p.slice(folder.length + 1), updated_at: '2027-01-01T00:00:00Z', metadata: { size: b.byteLength } })), error: null };
      },
      async remove(paths) { for (const p of paths) if (current && p.startsWith(`${current.id}/`)) files.delete(p); return { error: null }; },
    }) },
  };
  let confirm = false;
  return { client, files, setConfirm: (v: boolean) => { confirm = v; } };
}

const bytes = (n: number): Uint8Array => Uint8Array.from({ length: n }, (_, i) => (i * 31 + (i >> 3)) % 251);

describe('Cloud-Sicherung (T-153 bis T-156)', () => {
  it('T-153: Dateien werden verlustfrei komprimiert, Namen sind sauber und lesbar zurück', async () => {
    const data = bytes(200_000);
    const packed = await compress(data);
    expect(packed.byteLength).toBeLessThan(data.byteLength);
    expect(await decompress(packed)).toEqual(data);
    expect(safeLabel('Nora Beispiel, FC Brünnrüti & Co.')).toBe('Nora-Beispiel-FC-Brunnruti-Co');
    expect(safeLabel('***')).toBe('Karriere');
    const path = pathOf('u1', 'save-42', 'Nora Beispiel');
    expect(path).toBe('u1/save-42__Nora-Beispiel.sqlite.gz');
    expect(parsePath('save-42__Nora-Beispiel.sqlite.gz')).toEqual({ saveId: 'save-42', label: 'Nora Beispiel' });
    expect(parsePath('irgendwas.txt')).toBeNull();
  });

  it('T-154: Konto anlegen, abmelden, anmelden: falsche Eingaben werden verständlich erklärt', async () => {
    const { client, setConfirm } = fake();
    const cloud = new Cloud(client);
    expect(await cloud.user()).toBeNull();
    await expect(cloud.signUp('a@b.ch', 'kurz')).rejects.toThrow('mindestens 8 Zeichen');
    expect((await cloud.signUp('a@b.ch', 'sehr-lang-genug')).user?.email).toBe('a@b.ch');
    await expect(cloud.signUp('a@b.ch', 'sehr-lang-genug')).rejects.toThrow('schon ein Konto');
    await cloud.signOut();
    expect(await cloud.user()).toBeNull();
    await expect(cloud.signIn('a@b.ch', 'falsch')).rejects.toThrow('E-Mail oder Passwort stimmen nicht');
    expect((await cloud.signIn('a@b.ch', 'sehr-lang-genug')).id).toBe('u1');
    setConfirm(true);
    expect(await cloud.signUp('c@d.ch', 'sehr-lang-genug')).toEqual({ user: null, needsConfirmation: true });
  });

  it('T-155: Sichern und Wiederherstellen ergibt dieselben Bytes, eine neue Sicherung ersetzt die alte', async () => {
    const { client, files } = fake();
    const cloud = new Cloud(client);
    await cloud.signUp('a@b.ch', 'sehr-lang-genug');
    const user = (await cloud.user())!;
    const first = bytes(120_000);
    const one = await cloud.backup(user, 's1', 'Nora Beispiel', first);
    expect(one.path).toBe('u1/s1__Nora-Beispiel.sqlite.gz');
    const second = bytes(121_000);
    await cloud.backup(user, 's1', 'Nora Beispiel, FC Neu', second);
    await cloud.backup(user, 's2', 'Lea', first);
    const list = await cloud.list(user);
    expect(list.map((b) => b.saveId).sort()).toEqual(['s1', 's2']);
    expect(files.size).toBe(2);
    const s1 = list.find((b) => b.saveId === 's1')!;
    expect(await cloud.restore(s1.path)).toEqual(second);
    await cloud.remove(s1.path);
    expect((await cloud.list(user)).map((b) => b.saveId)).toEqual(['s2']);
  });

  it('T-156: Fremde Dateien bleiben unerreichbar, Fehler des Dienstes werden übersetzt', async () => {
    const { client } = fake();
    const cloud = new Cloud(client);
    await cloud.signUp('a@b.ch', 'sehr-lang-genug');
    const a = (await cloud.user())!;
    await cloud.backup(a, 's1', 'Nora', bytes(1000));
    await cloud.signOut();
    await cloud.signUp('x@y.ch', 'sehr-lang-genug');
    const other = (await cloud.user())!;
    expect(await cloud.list(other)).toEqual([]);
    await expect(cloud.restore('u1/s1__Nora.sqlite.gz')).rejects.toBeInstanceOf(CloudError);
    await expect(cloud.backup(other, 's9', 'Hack', bytes(10))).resolves.toBeTruthy();
    expect(plainError('TypeError: Failed to fetch')).toContain('Keine Verbindung');
    expect(plainError('weird')).toContain('Technische Meldung: weird');
  });
});
