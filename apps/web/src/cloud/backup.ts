/**
 * Cloud-Sicherung: Die Spielstand-Datei geht komprimiert in einen privaten Supabase-Speicher.
 * Supabase kennt nur Login und Dateien, keine Spiellogik (E-20). Der Client wird von aussen übergeben, damit sich alles ohne Netz prüfen lässt.
 */
export const BUCKET = 'saves';
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export interface CloudUser { readonly id: string; readonly email: string }
export interface CloudBackup { readonly path: string; readonly saveId: string; readonly label: string; readonly updatedAt: string; readonly sizeBytes: number }

/** Der kleine Teil des Supabase-Clients, den wir brauchen. */
export interface SupabaseLike {
  readonly auth: {
    getUser(): Promise<{ data: { user: { id: string; email?: string | null } | null }; error: { message: string } | null }>;
    signInWithPassword(input: { email: string; password: string }): Promise<{ data: { user: { id: string; email?: string | null } | null }; error: { message: string } | null }>;
    signUp(input: { email: string; password: string }): Promise<{ data: { user: { id: string; email?: string | null } | null; session: unknown }; error: { message: string } | null }>;
    signOut(): Promise<{ error: { message: string } | null }>;
  };
  storage: { from(bucket: string): {
    upload(path: string, body: Blob | Uint8Array, options?: { upsert?: boolean; contentType?: string }): Promise<{ error: { message: string } | null }>;
    download(path: string): Promise<{ data: Blob | null; error: { message: string } | null }>;
    list(folder: string, options?: { limit?: number; sortBy?: { column: string; order: string } }): Promise<{ data: { name: string; updated_at?: string | null; metadata?: { size?: number } | null }[] | null; error: { message: string } | null }>;
    remove(paths: string[]): Promise<{ error: { message: string } | null }>;
  } };
}

export class CloudError extends Error {}

/** Übersetzt die häufigsten Meldungen des Dienstes in verständliches Deutsch. */
export function plainError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'E-Mail oder Passwort stimmen nicht.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Zu dieser E-Mail gibt es schon ein Konto. Melde dich an.';
  if (m.includes('password') && (m.includes('short') || m.includes('least'))) return 'Das Passwort ist zu kurz. Nimm mindestens 8 Zeichen.';
  if (m.includes('email not confirmed')) return 'Bestätige zuerst deine E-Mail-Adresse. Der Link steht in der Nachricht, die wir dir geschickt haben.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Keine Verbindung. Prüfe dein Netz und versuche es nochmals.';
  if (m.includes('payload too large') || m.includes('exceeded')) return 'Die Datei ist zu gross für die Cloud. Sichere sie stattdessen als Datei.';
  return `Das hat nicht geklappt. Technische Meldung: ${message}`;
}

/** Nur Zeichen, die in Dateinamen des Speichers erlaubt sind. */
export const safeLabel = (text: string): string => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'Karriere';

export const pathOf = (userId: string, saveId: string, label: string): string => `${userId}/${saveId}__${safeLabel(label)}.sqlite.gz`;

export function parsePath(name: string): { saveId: string; label: string } | null {
  const m = /^(.+?)__(.+)\.sqlite\.gz$/.exec(name);
  return m ? { saveId: m[1]!, label: m[2]!.replace(/-/g, ' ') } : null;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));
  return new Uint8Array(await out.arrayBuffer());
}
export const compress = (bytes: Uint8Array): Promise<Uint8Array> => pipe(bytes, new CompressionStream('gzip'));
export const decompress = (bytes: Uint8Array): Promise<Uint8Array> => pipe(bytes, new DecompressionStream('gzip'));

export class Cloud {
  readonly #client: SupabaseLike;
  constructor(client: SupabaseLike) { this.#client = client; }

  async user(): Promise<CloudUser | null> {
    const { data } = await this.#client.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? '' } : null;
  }

  async signIn(email: string, password: string): Promise<CloudUser> {
    const { data, error } = await this.#client.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) throw new CloudError(plainError(error?.message ?? 'Anmeldung fehlgeschlagen'));
    return { id: data.user.id, email: data.user.email ?? email };
  }

  /** Legt ein Konto an. Ohne Bestätigung per E-Mail ist man sofort angemeldet, sonst kommt `needsConfirmation`. */
  async signUp(email: string, password: string): Promise<{ user: CloudUser | null; needsConfirmation: boolean }> {
    if (password.length < 8) throw new CloudError(plainError('Password should be at least 8 characters (too short)'));
    const { data, error } = await this.#client.auth.signUp({ email: email.trim(), password });
    if (error) throw new CloudError(plainError(error.message));
    if (!data.user) throw new CloudError('Das Konto konnte nicht angelegt werden.');
    return data.session ? { user: { id: data.user.id, email: data.user.email ?? email }, needsConfirmation: false } : { user: null, needsConfirmation: true };
  }

  async signOut(): Promise<void> {
    const { error } = await this.#client.auth.signOut();
    if (error) throw new CloudError(plainError(error.message));
  }

  /** Sichert eine Spielstand-Datei. Eine frühere Sicherung desselben Spielstands wird ersetzt. */
  async backup(user: CloudUser, saveId: string, label: string, bytes: Uint8Array): Promise<CloudBackup> {
    const packed = await compress(bytes);
    if (packed.byteLength > MAX_UPLOAD_BYTES) throw new CloudError(plainError('payload too large'));
    const bucket = this.#client.storage.from(BUCKET);
    // Alte Sicherung desselben Spielstands entfernen, auch wenn der Name sich geändert hat.
    const old = (await this.list(user)).filter((b) => b.saveId === saveId).map((b) => b.path);
    const path = pathOf(user.id, saveId, label);
    const { error } = await bucket.upload(path, packed, { upsert: true, contentType: 'application/gzip' });
    if (error) throw new CloudError(plainError(error.message));
    const stale = old.filter((p) => p !== path);
    if (stale.length > 0) await bucket.remove(stale);
    return { path, saveId, label: safeLabel(label).replace(/-/g, ' '), updatedAt: new Date().toISOString(), sizeBytes: packed.byteLength };
  }

  async list(user: CloudUser): Promise<CloudBackup[]> {
    const { data, error } = await this.#client.storage.from(BUCKET).list(user.id, { limit: 100, sortBy: { column: 'updated_at', order: 'desc' } });
    if (error) throw new CloudError(plainError(error.message));
    const out: CloudBackup[] = [];
    for (const f of data ?? []) {
      const parsed = parsePath(f.name);
      if (parsed) out.push({ path: `${user.id}/${f.name}`, saveId: parsed.saveId, label: parsed.label, updatedAt: f.updated_at ?? '', sizeBytes: f.metadata?.size ?? 0 });
    }
    return out;
  }

  /** Lädt eine Sicherung und gibt die Spielstand-Datei zurück. */
  async restore(path: string): Promise<Uint8Array> {
    const { data, error } = await this.#client.storage.from(BUCKET).download(path);
    if (error || !data) throw new CloudError(plainError(error?.message ?? 'Die Sicherung wurde nicht gefunden.'));
    return decompress(new Uint8Array(await data.arrayBuffer()));
  }

  async remove(path: string): Promise<void> {
    const { error } = await this.#client.storage.from(BUCKET).remove([path]);
    if (error) throw new CloudError(plainError(error.message));
  }
}
