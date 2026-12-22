import sqlite3InitModule, { type Sqlite3Static } from '@sqlite.org/sqlite-wasm';
import { readRows, SaveTooNewError, type Migration, type SqlDriver } from '@fm/db';
import { CareerInputError, EducationError, JobError, careerView, createSave, GameSession, loadSave, LoanError, ManagerError, PlayError, TrainingError, ScoutingError, TransferError, type LoadedSave } from '@fm/game';
import { UserFacingError, type GameApi, type Request, type Response, type SaveSummary, type StartInfo } from './protocol.ts';
import { createMemoryStore, createPersistentStore, createSnapshotStore, type SaveStore } from './stores.ts';

const files = import.meta.glob<string>('../../../../packages/db/migrations/*.sql', { query: '?raw', import: 'default', eager: true });
const migrations: Migration[] = Object.entries(files)
  .map(([file, sql]) => ({ name: file.split('/').at(-1)!, sql }))
  .sort((a, b) => (a.name < b.name ? -1 : 1))
  .map(({ name, sql }) => ({ version: Number.parseInt(name, 10), name, sql }));

const send = (message: Response, transfer: Transferable[] = []): void => postMessage(message, { transfer });
const progress = (text: string): void => send({ progress: text });

let sqlite3: Sqlite3Static;
let store: SaveStore;
let current: { id: string; db: SqlDriver; save: LoadedSave; session: GameSession } | null = null;
let startInfo: Promise<StartInfo> | null = null;

/** Nur ein Tab darf den Speicher öffnen. Die Sperre gilt, bis dieser Worker endet. */
async function acquireLock(): Promise<void> {
  if (!navigator.locks) return;
  const granted = await new Promise<boolean>((resolve) => {
    navigator.locks
      .request('football-manager-storage', { ifAvailable: true }, (lock) => {
        resolve(lock !== null);
        return lock ? new Promise<never>(() => undefined) : undefined;
      })
      // Manche eingebetteten Seiten verbieten Sperren; dort gibt es auch keinen gemeinsamen Speicher.
      .catch(() => resolve(true));
  });
  if (!granted) throw new UserFacingError('Das Spiel ist schon in einem anderen Tab offen. Schliesse den anderen Tab und lade diese Seite neu.');
}

async function initialise(): Promise<StartInfo> {
  await acquireLock();
  sqlite3 = await sqlite3InitModule();
  const reasons: string[] = [];
  const forced = self.name;
  const attempts: [string, () => Promise<SaveStore>][] = [
    ['persistent', () => createPersistentStore(sqlite3)],
    ['snapshot', () => createSnapshotStore(sqlite3)],
    ['memory', async () => createMemoryStore(sqlite3)],
  ];
  for (const [mode, create] of attempts) {
    if (forced && mode !== forced && mode !== 'memory') continue;
    try {
      store = await create();
      break;
    } catch (error) {
      reasons.push(`${mode}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { mode: store.mode, sqliteVersion: sqlite3.version.libVersion, saves: await summaries(), fallbackReason: reasons.length > 0 ? reasons.join(' | ') : null };
}

async function summarize(id: string, db: SqlDriver): Promise<SaveSummary> {
  const [info] = readRows<{ name: string; gameDate: string; createdAt: string }>(db, 'save_game');
  if (!info) throw new UserFacingError('Diese Datei enthält keinen Spielstand.');
  const [row] = db.all(`
    SELECT m.first_name || ' ' || m.last_name AS manager, c.name AS club, c.short_name AS short, c.primary_color AS primary_color, c.secondary_color AS secondary_color, c.crest_seed AS crest, l.name AS league
    FROM manager m
    LEFT JOIN manager_tenure t ON t.manager_id = m.manager_id AND t.end_date IS NULL
    LEFT JOIN club c ON c.club_id = t.club_id
    LEFT JOIN league l ON l.league_id = c.league_id
    WHERE m.is_user = 1`);
  const text = (key: string, fallback: string): string => String(row?.[key] ?? fallback);
  return {
    id, name: info.name, managerName: text('manager', ''), clubName: text('club', 'Ohne Verein'), leagueName: text('league', ''), gameDate: info.gameDate, createdAt: info.createdAt, sizeBytes: await store.size(id),
    primaryColor: text('primary_color', '#5b9cff'), secondaryColor: text('secondary_color', '#ffffff'), crestSeed: text('crest', id), shortName: text('short', '–'),
  };
}

async function summaries(): Promise<SaveSummary[]> {
  const result: SaveSummary[] = [];
  for (const id of await store.list()) {
    const db = current?.id === id ? current.db : await store.open(id);
    try {
      result.push(await summarize(id, db));
    } catch {
      // Angefangene oder fremde Datei: nicht anzeigen, aber auch nicht löschen.
    } finally {
      if (db !== current?.db) db.close();
    }
  }
  return result.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function closeCurrent(): void {
  current?.db.close();
  current = null;
}

const newId = (): string => crypto.randomUUID();
const fileName = (club: string, date: string): string => `${club.replace(/[^\p{L}\p{N}]+/gu, '-')}-${date}.sqlite`;

/** Die laufende Karriere. Ohne geöffneten Spielstand gibt es nichts zu tun. */
const session = (): GameSession => {
  if (!current) throw new UserFacingError('Es ist kein Spielstand geöffnet.');
  return current.session;
};
/** Befehle verändern den Spielstand: danach sichern, damit auch der Ersatzspeicher im Browser nachzieht. */
async function change<T>(work: (s: GameSession) => T): Promise<T> {
  const s = session();
  const result = work(s);
  await store.flush(current!.id);
  return result;
}

const api: { [M in keyof GameApi]: (...args: Parameters<GameApi[M]>) => Promise<ReturnType<GameApi[M]>> } = {
  start: () => (startInfo ??= initialise()),
  refreshSaves: () => summaries(),

  async createCareer({ name, createdAt, career }) {
    closeCurrent();
    const id = newId();
    progress('Vereine, Spieler und Vorgeschichte entstehen');
    try {
      const save = await store.create(id, (db) => createSave(db, migrations, { saveId: id, name, createdAt, career }));
      const db = await store.open(id);
      current = { id, db, save, session: new GameSession(save, db) };
      await store.flush(id);
      return { id, view: careerView(save, save.info.gameDate) };
    } catch (error) {
      await store.remove(id);
      throw error;
    }
  },

  async openSave(id) {
    if (current?.id !== id) {
      closeCurrent();
      const db = await store.open(id);
      try {
        const save = loadSave(db, migrations);
        current = { id, db, save, session: new GameSession(save, db) };
        await store.flush(id);
      } catch (error) {
        db.close();
        throw error;
      }
    }
    return { id, view: careerView(current!.save, current!.save.info.gameDate) };
  },

  async deleteSave(id) {
    if (current?.id === id) closeCurrent();
    await store.remove(id);
    return summaries();
  },

  async exportSave(id) {
    const summary = (await summaries()).find((s) => s.id === id);
    if (!summary) throw new UserFacingError('Diesen Spielstand gibt es nicht mehr.');
    return { fileName: fileName(summary.clubName, summary.gameDate), bytes: await store.exportBytes(id) };
  },

  async importSave({ bytes }) {
    const header = new TextDecoder().decode(bytes.slice(0, 15));
    if (header !== 'SQLite format 3') throw new UserFacingError('Das ist keine Spielstand-Datei. Erwartet wird eine Datei mit der Endung .sqlite, die dieses Spiel exportiert hat.');
    const id = newId();
    await store.importBytes(id, bytes);
    const db = await store.open(id);
    try {
      loadSave(db, migrations);
      await store.flush(id);
      db.close();
    } catch (error) {
      db.close();
      await store.remove(id);
      if (error instanceof SaveTooNewError) throw error;
      throw new UserFacingError('Die Datei liess sich nicht als Spielstand öffnen. Deine anderen Spielstände sind unverändert.');
    }
    return summaries();
  },

  async overview() { return session().overview(); },
  async dashboard() { return session().dashboard(); },
  async squad() { return session().squad(); },
  async player(id) { return session().player(id); },
  async club(id) { return session().club(id); },
  async calendar() { return session().calendar(); },
  async competitions(key) { return session().competitions(key); },
  async inbox() { return session().inbox(); },
  async world() { return session().world(); },
  async worldClubs(filter) { return session().worldClubs(filter); },
  async facilities() { return session().facilities(); },
  async tactics() { return session().tactics(); },
  async preview() { return session().preview(); },

  async market(filter) { return session().market(filter); },
  async transferInfo(id) { return session().transferInfo(id); },
  async offers() { return session().offers(); },
  async checkTerms(id, terms) { return session().checkTerms(id, terms); },
  async loanInfo(id) { return session().loanInfo(id); },
  async renewalInfo(id) { return session().renewalInfo(id); },
  async checkRenewal(id, terms) { return session().checkRenewal(id, terms); },
  borrow: (id, share) => change((s) => s.borrow(id, share)),
  lend: (id, clubId, share) => change((s) => s.lend(id, clubId, share)),
  renew: (id, terms) => change((s) => s.renew(id, terms)),
  async finance() { return session().finance(); },
  async scouting() { return session().scouting(); },
  async status() { return session().status(); },
  async board() { return session().board(); },
  async jobs() { return session().jobs(); },
  apply: (id) => change((s) => s.apply(id)),
  withdrawApplication: (id) => change((s) => s.withdrawApplication(id)),
  declineJob: (id) => change((s) => s.declineJob(id)),
  acceptJob: (id) => change((s) => s.acceptJob(id)),
  startCourse: (c, k) => change((s) => s.startCourse(c, k)),
  cancelCourse: () => change((s) => s.cancelCourse()),
  async skills() { return session().skills(); },
  async training() { return session().training(); },
  async chemistry() { return session().chemistry(); },
  async campCheck(start, intensity) { return session().campCheck(start, intensity); },
  setSession: (d, f, i) => change((s) => s.setSession(d, f, i)),
  setIndividualFocus: (id, f) => change((s) => s.setIndividualFocus(id, f)),
  scheduleCamp: (d, i) => change((s) => s.scheduleCamp(d, i)),
  cancelCamp: (id) => change((s) => s.cancelCamp(id)),
  runMeasure: (k, id) => change((s) => s.runMeasure(k, id)),
  unlockSkill: (category, stage) => change((s) => s.unlockSkill(category, stage)),
  useAbility: (ability) => change((s) => s.useAbility(ability)),
  makeOffer: (id, fee, kind) => change((s) => s.makeOffer(id, fee, kind)),
  answerClub: (id, fee) => change((s) => s.answerClub(id, fee)),
  submitTerms: (id, terms) => change((s) => s.submitTerms(id, terms)),
  acceptCounter: (id) => change((s) => s.acceptCounter(id)),
  withdrawOffer: (id) => change((s) => s.withdrawOffer(id)),
  answerIncoming: (id, answer) => change((s) => s.answerIncoming(id, answer)),
  assignScout: (input) => change((s) => s.assignScout(input)),
  cancelScout: (id) => change((s) => s.cancelScout(id)),
  shortlist: (id, priority, note) => change((s) => s.shortlist(id, priority, note)),

  setTactic: (c) => change((s) => s.setTactic(c)),
  setLineup: (starters, bench) => change((s) => s.setLineup(starters, bench)),
  automaticLineup: () => change((s) => s.automaticLineup()),
  captain: (id) => change((s) => s.captain(id)),
  markRead: (ids) => change((s) => s.markRead(ids)),
  upgradeFacility: (type) => change((s) => s.upgradeFacility(type)),
  answerEvent: (eventId, optionKey) => change((s) => s.answerEvent(eventId, optionKey)),

  advance: (days) => change((s) => s.advance(days)),
  async setCoach(on) { session().setCoach(on); },
  async startMatch() { return session().startMatch(); },
  async playMinutes(minutes, untilBreak) { return session().playMinutes(minutes, untilBreak); },
  async substitute(outId, inId) { return session().substitute(outId, inId); },
  async matchTactic(c) { return session().matchTactic(c); },
  finishMatch: () => change((s) => s.finishMatch()),
  quickMatch: () => change((s) => s.quickMatch()),

  async testStorage() {
    const id = `test-${newId()}`;
    const steps: { label: string; ok: boolean; ms: number; detail: string }[] = [];
    const step = async (label: string, work: () => Promise<string> | string): Promise<void> => {
      const started = performance.now();
      try {
        const detail = await work();
        steps.push({ label, ok: true, ms: performance.now() - started, detail });
      } catch (error) {
        steps.push({ label, ok: false, ms: performance.now() - started, detail: error instanceof Error ? error.message : String(error) });
      }
    };
    let db: SqlDriver | null = null;
    await step('20 000 Zeilen schreiben', async () => {
      db = await store.open(id);
      const target = db;
      target.exec('CREATE TABLE IF NOT EXISTS probe (id INTEGER PRIMARY KEY, value TEXT NOT NULL) STRICT');
      target.transaction(() => { for (let i = 1; i <= 20_000; i++) target.run('INSERT INTO probe VALUES (?, ?)', [i, `Wert ${i}`]); });
      await store.flush(id);
      return `${((await store.size(id)) / 1e6).toFixed(1)} MB`;
    });
    await step('Schliessen und neu öffnen', async () => {
      db?.close();
      db = await store.open(id);
      const count = Number(db.all('SELECT COUNT(*) AS n FROM probe')[0]!['n']);
      if (count !== 20_000) throw new Error(`${count} statt 20 000 Zeilen gefunden`);
      return 'alles wieder da';
    });
    await step('Unversehrtheit prüfen', () => {
      const result = String(db!.all('PRAGMA integrity_check')[0]!['integrity_check']);
      if (result !== 'ok') throw new Error(result);
      return 'ok';
    });
    await step('50 kleine Speicherungen', async () => {
      for (let i = 1; i <= 50; i++) db!.transaction(() => db!.run('UPDATE probe SET value = ? WHERE id = ?', [`neu ${i}`, i]));
      await store.flush(id);
      return 'wie 50 Spieltage';
    });
    (db as SqlDriver | null)?.close();
    await store.remove(id);
    return { mode: store.mode, steps };
  },
};

// Aufrufe laufen streng nacheinander, damit sich zwei nie gegenseitig die Datenbank schliessen.
let queue: Promise<unknown> = Promise.resolve();
addEventListener('message', (event: MessageEvent<Request>) => {
  const { id, method, args } = event.data;
  queue = queue.then(async () => {
    try {
      const result = await (api[method] as (...a: unknown[]) => Promise<unknown>)(...args);
      send({ id, ok: true, result });
    } catch (error) {
      const expected = error instanceof UserFacingError || error instanceof CareerInputError || error instanceof PlayError || error instanceof TransferError || error instanceof ScoutingError || error instanceof LoanError || error instanceof ManagerError || error instanceof TrainingError || error instanceof JobError || error instanceof EducationError || error instanceof SaveTooNewError;
      if (!expected) console.error(error);
      send({ id, ok: false, message: error instanceof Error ? error.message : String(error), expected });
    }
  });
});
