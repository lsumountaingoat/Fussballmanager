/**
 * Misst Grösse und Schreibzeit eines Spielstands mit realistischen Mengen über 30 Saisons.
 * Die Inhalte sind Fülldaten, nur Anzahl und Form der Zeilen zählen. Aufruf: npm run measure:save
 */
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { ATTRIBUTES } from '@fm/config';
import { migrate } from '@fm/db';
import { loadMigrations, openNodeDatabase } from '@fm/db/node';
import { createRng } from '@fm/engine';

const SEASONS = 30;
const CLUBS = 264;
const PROS = 6436;
const NEW_PROS = 350;
const MATCHES = 4658 + 211 + 130;
const USER_MATCHES = 50;

const dir = mkdtempSync(join(tmpdir(), 'fm-'));
const file = join(dir, 'save.sqlite');
const db = openNodeDatabase(file);
migrate(db, loadMigrations());
db.exec('PRAGMA foreign_keys = OFF;'); // Fülldaten ohne vollständige Verknüpfungen
const rng = createRng('measure', 1);
const attributeColumns = ATTRIBUTES.map((a) => a.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`));
const one = (n: number): number => Math.round(n * 10) / 10;

let playerId = 0;
function addPlayer(year: number): void {
  const id = ++playerId;
  db.run(
    `INSERT INTO player VALUES (?, 'Vorname', 'Nachname', ?, 1, NULL, ?, 182, 'right', 'ZM', 50, 50, 50, 50, 50, 30, 'active', NULL, ?, ?)`,
    [id, `${year - 18}-04-12`, rng.int(1, 60), `${year}-07-01`, `youth:${year}:${id}`],
  );
  db.run(`INSERT INTO player_attributes (player_id, ${attributeColumns.join(', ')}) VALUES (?${', ?'.repeat(attributeColumns.length)})`, [id, ...attributeColumns.map(() => one(30 + rng.next() * 50))]);
  db.run('INSERT INTO player_potential VALUES (?, 72, 1.0, 1.0, 28, ?)', [id, JSON.stringify(ATTRIBUTES.map(() => rng.int(40, 90)))]);
  db.run('INSERT INTO player_state VALUES (?, 60, 95.5, 60, 55, 400000, 100)', [id]);
  for (const trait of ['loyal', 'leader']) db.run('INSERT INTO player_trait VALUES (?, ?, 60)', [id, trait]);
  for (let i = 1; i <= 4 && id > i; i++) db.run('INSERT INTO player_relationship VALUES (?, ?, ?)', [id - i, id, rng.int(-60, 80)]);
  db.run(`INSERT INTO player_career_goal (player_id, type, priority, status, created_on) VALUES (?, 'regular_starter', 1, 'active', ?)`, [id, `${year}-07-01`]);
}

const size = (): number => {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  return statSync(file).size / 1e6;
};

db.transaction(() => {
  for (let i = 0; i < PROS; i++) addPlayer(2026);
});
console.log(`Startwelt: ${size().toFixed(1)} MB`);

let matchId = 0;
let slowest = 0;
for (let year = 2026; year < 2026 + SEASONS; year++) {
  const started = performance.now();
  db.transaction(() => {
    if (year > 2026) for (let i = 0; i < NEW_PROS; i++) addPlayer(year);
    for (let m = 0; m < MATCHES; m++) {
      const id = ++matchId;
      db.run(
        `INSERT INTO match (match_id, competition_season_id, stage_id, matchday, match_date, home_club_id, away_club_id, status, home_goals, away_goals, attendance) VALUES (?, ?, ?, ?, ?, ?, ?, 'played', ?, ?, 8000)`,
        [id, year, year * 10, m % 46, `${year}-${m}`, 1 + (m % CLUBS), 1 + ((m + 7) % CLUBS), rng.int(0, 4), rng.int(0, 3)],
      );
      if (m >= USER_MATCHES) continue;
      for (let e = 0; e < 30; e++) db.run(`INSERT INTO match_event VALUES (?, ?, ?, 'chance', 1, ?, NULL, 0.12)`, [id, e, e * 3, rng.int(1, playerId)]);
      for (const club of [1, 2]) db.run('INSERT INTO match_stats VALUES (?, ?, 50, 12, 5, 1.4, 5, 11, 2, 0)', [id, club]);
      for (let p = 0; p < 30; p++) db.run(`INSERT INTO player_match_stats VALUES (?, ?, 1, 1, 'ZM', 90, 0, 0, 6.7)`, [id, p + 1]);
    }
    const first = playerId - PROS + 1;
    for (let id = first; id <= playerId; id++) {
      db.run('INSERT INTO player_season_stats VALUES (?, ?, ?, 1, 30, 25, 2300, 4, 3, 5, 0, 198.5)', [id, year, 1 + (id % CLUBS)]);
      if (id % 2 === 0) db.run('INSERT INTO player_season_stats VALUES (?, ?, ?, 2, 2, 1, 120, 0, 0, 0, 0, 13.1)', [id, year, 1 + (id % CLUBS)]);
      db.run('INSERT INTO player_development VALUES (?, ?, 61, NULL)', [id, year]);
    }
    for (let i = 0; i < 2500; i++) {
      db.run(`INSERT INTO contract (player_id, club_id, start_date, end_date, weekly_salary, squad_role, status) VALUES (?, ?, ?, ?, 4200, 'regular', 'expired')`, [rng.int(first, playerId), rng.int(1, CLUBS), `${year}-07-01`, `${year + 3}-06-30`]);
    }
    for (let i = 0; i < 1500; i++) {
      db.run(`INSERT INTO transfer (player_id, from_club_id, to_club_id, transfer_date, season_id, type, fee, weekly_salary) VALUES (?, 1, 2, ?, ?, 'permanent', 350000, 4200)`, [rng.int(first, playerId), `${year}-08-01`, year]);
    }
    for (let club = 1; club <= CLUBS; club++) {
      const entries = club === 1 ? 600 : 12; // Aufbewahrungsregel: KI-Vereine nach Saisonende nur Jahressumme je Art
      for (let i = 0; i < entries; i++) db.run(`INSERT INTO finance_entry (club_id, season_id, entry_date, type, amount, source_key) VALUES (?, ?, ?, 'tickets', 120000, ?)`, [club, year, `${year}-09-30`, `${club}:${year}:${i}`]);
    }
    const text = 'Ein kurzer Absatz mit zwei Sätzen zu einem echten Ereignis in der Spielwelt. Er nennt Verein, Spieler und Folgen. '.repeat(2);
    for (let i = 0; i < 800; i++) db.run(`INSERT INTO inbox_message (category, sender, subject, body, sent_on, importance) VALUES ('general', 'Vorstand', 'Betreff der Nachricht', ?, ?, 1)`, [text, `${year}-10-01`]);
    for (let i = 0; i < 1500; i++) db.run(`INSERT INTO news_article (published_on, category, headline, body, match_id) VALUES (?, 'transfer', 'Schlagzeile zum Ereignis', ?, ?)`, [`${year}-10-01`, text, matchId]);
    db.run('DELETE FROM news_article WHERE published_on < ?', [`${year - 2}-07-01`]); // Aufbewahrungsregel: drei Saisons
  });
  slowest = Math.max(slowest, performance.now() - started);
  if ([2026, 2035, 2045, 2055].includes(year)) console.log(`Nach Saison ${year - 2025}: ${size().toFixed(1)} MB`);
}
size();
console.log(`Komprimiert nach ${SEASONS} Saisons: ${(gzipSync(readFileSync(file)).length / 1e6).toFixed(1)} MB`);
console.log(`Langsamste Saison (nur Schreiben): ${slowest.toFixed(0)} ms`);
db.exec('PRAGMA foreign_keys = OFF;');
for (const row of db.all(`SELECT name, SUM(pgsize) / 1e6 AS mb FROM dbstat GROUP BY name ORDER BY mb DESC LIMIT 8`)) console.log(`  ${String(row['name']).padEnd(40)} ${Number(row['mb']).toFixed(1)} MB`);
db.close();
rmSync(dir, { recursive: true });
