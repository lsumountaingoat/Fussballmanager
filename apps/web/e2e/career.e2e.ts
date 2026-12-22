/**
 * Klicktest im echten Browser: Karriere starten, neu laden, sichern, importieren, löschen, zweiter Tab.
 * Aufruf: npm run test:browser. Nutzt ein vorhandenes Chrome oder Chromium (CHROME_PATH).
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, devices, type BrowserContext, type Page } from 'playwright-core';
import { preview } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.env['SHOTS'];
if (shots) mkdirSync(shots, { recursive: true });
const executablePath = [process.env['CHROME_PATH'], '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
const server = await preview({ root, preview: { port: 4179, strictPort: true } });
const base = 'http://localhost:4179/';
// Ohne UTF-8 kann Chrome Vereinsnamen mit Akzent nicht als Dateinamen schreiben.
const env = { ...process.env, LC_ALL: 'C.UTF-8' } as Record<string, string>;
const browser = await chromium.launch(executablePath ? { executablePath, env } : { channel: 'chrome', env });

const problems: string[] = [];
function watch(page: Page): Page {
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`Konsole: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`Seitenfehler: ${e.message}`));
  return page;
}
const shot = async (page: Page, name: string): Promise<void> => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const noOverflow = async (page: Page, where: string): Promise<void> => {
  const wide = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  assert.equal(wide, 0, `${where}: Seite ist ${String(wide)} px zu breit`);
};
const idle = async (page: Page): Promise<void> => { await page.waitForFunction(`!document.querySelector('[role=status].fixed')`, undefined, { timeout: 60_000 }); };

async function startCareer(page: Page, first: string, league: string): Promise<string> {
  await page.getByRole('button', { name: 'Neue Karriere' }).click();
  await page.locator('#first-name').fill(first);
  await page.locator('#last-name').fill('Testerin');
  await page.getByText(league, { exact: true }).click();
  await page.getByRole('button', { name: 'Karriere starten' }).click();
  await page.locator('aside, nav[aria-label="Hauptmenü"]').getByRole('button', { name: /^(Dashboard|Start)/ }).waitFor({ timeout: 60_000 });
  await page.locator('main h1').waitFor();
  await idle(page);
  const club = (await page.locator('main h1').textContent())!;
  // Die Einführung erscheint bei jeder neuen Karriere: Sie lässt sich überspringen.
  const card = page.getByRole('region', { name: 'Einführung' });
  await card.waitFor();
  await card.getByRole('button', { name: 'Überspringen' }).click();
  assert.equal(await card.count(), 0, 'Einführung blieb nach dem Überspringen offen');
  return club;
}

/** Auf dem Handy liegt das Hauptmenü hinter dem Menü-Knopf, am Computer in der Seitenleiste. */
async function mainMenu(page: Page): Promise<void> {
  const more = page.getByLabel('Menü', { exact: true });
  const home = page.getByRole('button', { name: 'Hauptmenü', exact: true });
  if (!(await home.isVisible()) && (await more.isVisible())) await more.click();
  await home.click();
}
const section = async (page: Page, name: string): Promise<void> => { await page.locator('aside, nav[aria-label="Hauptmenü"]').getByRole('button', { name: new RegExp(name === 'Dashboard' ? '^(Dashboard|Start)' : `^${name}`) }).click(); await idle(page); };
const settled = async (page: Page): Promise<void> => { await page.waitForFunction(`![...document.querySelectorAll('button')].some((b) => b.textContent === 'Pause' && b.closest('header'))`, undefined, { timeout: 120_000 }); };

/** Lässt die Zeit laufen, bis der Spieltag da ist. Verletzungen halten unterwegs an. */
async function toMatchday(page: Page): Promise<void> {
  for (let i = 0; i < 80; i++) {
    if ((await page.locator('main h1').textContent()) === 'Spieltag') return;
    const next = page.getByRole('button', { name: 'Weiter', exact: true });
    if (await next.count() === 0) throw new Error('Weder Spieltag noch Weiter-Knopf');
    await next.click();
    await settled(page);
    const go = page.getByRole('button', { name: 'Zum Spieltag' });
    if (await go.isEnabled().catch(() => false)) await go.click();
    await page.waitForTimeout(150);
  }
  throw new Error('Kein Spieltag erreicht');
}

async function journey(context: BrowserContext, mode: 'persistent' | 'snapshot', label: string): Promise<void> {
  const url = mode === 'persistent' ? base : `${base}?speicher=${mode}`;
  let page = watch(await context.newPage());
  await page.goto(url);
  await idle(page);
  await page.getByText('Technische Angaben').click();
  assert.match((await page.locator('details p').textContent())!, new RegExp(`Modus: ${mode}`), `${label}: falscher Speichermodus`);
  await noOverflow(page, `${label} Start`);
  await shot(page, `${label}-1-start`);

  await page.getByRole('button', { name: 'Speicher testen' }).click();
  await page.getByText('Alles in Ordnung').waitFor({ timeout: 60_000 });
  console.log(`${label}: Speichertest ${(await page.locator('[role=status] dl').innerText()).replace(/\s*\n\s*/g, ' ')}`);

  await page.getByRole('region', { name: 'Cloud-Sicherung' }).getByText('nicht eingerichtet').waitFor();
  await noOverflow(page, `${label} Cloud-Hinweis`);
  await page.getByRole('button', { name: 'Neue Karriere' }).click();
  await noOverflow(page, `${label} Formular`);
  await shot(page, `${label}-2-formular`);
  await page.getByRole('button', { name: 'Zurück' }).click();

  const started = performance.now();
  const club = await startCareer(page, 'Nora', 'Talliga');
  console.log(`${label}: Karriere bei «${club}» in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  await noOverflow(page, `${label} Dashboard`);
  await shot(page, `${label}-3-dashboard`);
  // Einführung wieder öffnen und durchklicken.
  await (label === 'handy' ? page.locator('summary[aria-label="Menü"]').click().then(() => page.getByRole('button', { name: 'Einführung' }).click()) : page.getByRole('button', { name: 'Einführung' }).click());
  const intro = page.getByRole('region', { name: 'Einführung' });
  await intro.getByText('Schritt 1 von 8').waitFor();
  await noOverflow(page, `${label} Einführung`);
  await shot(page, `${label}-3-einfuehrung`);
  await intro.getByRole('button', { name: 'Weiter zum nächsten Schritt' }).click();
  await intro.getByText('Schritt 2 von 8').waitFor();
  await intro.getByRole('button', { name: 'Vorheriger Schritt' }).click();
  await intro.getByText('Schritt 1 von 8').waitFor();
  await intro.getByRole('button', { name: 'Überspringen' }).click();
  assert.ok((await page.locator('main').innerText()).includes('Nächstes Spiel'), `${label}: Dashboard ohne nächstes Spiel`);

  // Alle Bereiche öffnen und prüfen, dass nichts über den Rand läuft.
  for (const [name, check] of [['Inbox', 'Inbox'], ['Kader', 'Kader'], ['Taktik', 'Taktik'], [label === 'handy' ? 'Liga' : 'Wettbewerbe', 'Tabelle'], ['Verein', 'Neue 18-Jährige']] as const) {
    await section(page, name);
    await noOverflow(page, `${label} ${name}`);
    await shot(page, `${label}-4-${name.toLowerCase()}`);
    await page.locator('main').getByText(check, { exact: false }).first().waitFor({ timeout: 20_000 }).catch(() => assert.fail(`${label}: ${name} zeigt «${check}» nicht`));
  }

  // Transfers: Suche mit Filter «Neue 18-Jährige», Profil mit Transfer-Reiter, Scouting und Finanzen.
  await section(page, label === 'handy' ? 'Markt' : 'Transfers');
  await noOverflow(page, `${label} Transfers`);
  await page.getByLabel('Neue 18-Jährige').check();
  await page.getByRole('button', { name: 'Suchen' }).click();
  await page.getByText(/\d+ Spieler/).waitFor();
  await shot(page, `${label}-4-transfers`);
  await page.locator('main ul li button').first().click();
  await page.getByRole('tab', { name: 'Transfer' }).click();
  await page.getByRole('heading', { name: 'Scoutingbericht' }).waitFor();
  await noOverflow(page, `${label} Transfer-Reiter`);
  assert.ok(!/hiddenPotential/.test(await page.locator('main').innerText()), `${label}: Potenzial sichtbar`);
  await shot(page, `${label}-4-transfer-reiter`);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Scouting', exact: true }).click();
  await page.getByRole('heading', { name: 'Neuer Suchauftrag' }).waitFor();
  await noOverflow(page, `${label} Scouting`);
  await shot(page, `${label}-4-scouting`);
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Finanzen', exact: true }).click();
  await page.getByRole('heading', { name: 'Letzte Buchungen' }).waitFor();
  await noOverflow(page, `${label} Finanzen`);
  await shot(page, `${label}-4-finanzen`);
  // Skilltree: eine Stufe freischalten, danach ist sie als frei markiert.
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Skilltree', exact: true }).click();
  await page.getByRole('heading', { name: 'Skilltree' }).waitFor();
  await noOverflow(page, `${label} Skilltree`);
  const unlock = page.getByRole('button', { name: /freischalten/ }).and(page.locator(':not([disabled])')).first();
  if (await unlock.count() > 0) { await unlock.click(); await page.getByText('frei', { exact: true }).first().waitFor(); }
  await shot(page, `${label}-4-skilltree`);
  // Vorstand: Ziele, Vertrauen und Gründe.
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Vorstand', exact: true }).click();
  await page.getByRole('heading', { name: 'Vorstand', exact: true }).waitFor();
  await page.getByText('Vertrauen des Vorstands').waitFor();
  await noOverflow(page, `${label} Vorstand`);
  await shot(page, `${label}-4-vorstand`);
  // Training und Teamchemie.
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Training', exact: true }).click();
  await page.getByRole('heading', { name: 'Wochenplan' }).waitFor();
  await noOverflow(page, `${label} Training`);
  await page.getByRole('combobox', { name: 'Schwerpunkt Montag' }).selectOption('finishing');
  await page.getByText('Gegenüber dem Standardplan').waitFor();
  await shot(page, `${label}-4-training`);
  await section(page, 'Verein');
  await page.getByRole('button', { name: 'Teamchemie', exact: true }).click();
  await page.getByRole('heading', { name: /^Teamchemie \d/ }).waitFor();
  await noOverflow(page, `${label} Teamchemie`);
  await shot(page, `${label}-4-chemie`);

  // Spielerprofil mit allen sechs Bereichen.
  await section(page, 'Kader');
  await page.locator('main ul button').filter({ hasText: /\S/ }).first().click();
  for (const tab of ['Überblick', 'Attribute', 'Entwicklung', 'Leistung', 'Vertrag', 'Karriere']) {
    await page.getByRole('tab', { name: tab }).click();
    await noOverflow(page, `${label} Profil ${tab}`);
    if (tab === 'Vertrag') {
      await page.waitForFunction(`document.querySelector('main')?.innerText.includes('Vertrag verlängern') && document.querySelector('main')?.innerText.includes('Leihe')`, undefined, { timeout: 15_000 }).catch(async () => { throw new Error(`${label}: Verlängern oder Leihe fehlt im Vertragsreiter: ${(await page.locator('main').innerText()).slice(-600)}`); });
      await shot(page, `${label}-5-vertrag`);
    }
  }
  await page.getByRole('tab', { name: 'Attribute' }).click();
  await shot(page, `${label}-5-profil`);
  assert.ok((await page.locator('main').innerText()).includes('Passen'), `${label}: Attribute fehlen`);
  await page.getByRole('button', { name: 'Zurück' }).click();

  // Taktik ändern: bleibt nach dem Neustart erhalten.
  await section(page, 'Taktik');
  await page.locator('#formation').selectOption('3-5-2');
  await page.getByRole('tab', { name: 'Anweisungen' }).click();
  await page.getByLabel('Mentalität').selectOption('attacking');
  await idle(page);
  await page.getByRole('tab', { name: 'Aufstellung' }).click();
  await shot(page, `${label}-6-taktik`);
  await noOverflow(page, `${label} Taktik gross`);

  // Spieltag: Vorschau, Ticker mit Eingriffen, Bericht.
  await section(page, 'Dashboard');
  await toMatchday(page);
  await noOverflow(page, `${label} Vorschau`);
  await shot(page, `${label}-7-vorschau`);
  await page.getByRole('button', { name: 'Spiel starten' }).click();
  await page.getByText('Noch nichts passiert').waitFor();
  await page.getByRole('button', { name: 'Schnell', exact: true }).click();
  await page.waitForFunction(`/\\d+\\. Minute/.test(document.querySelector('main')?.innerText ?? '') && Number(/(\\d+)\\. Minute/.exec(document.querySelector('main').innerText)[1]) >= 12`, undefined, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('tab', { name: /^Wechsel/ }).click();
  await page.getByRole('list', { name: 'Auf dem Feld' }).getByRole('button').nth(3).click();
  await page.getByRole('list', { name: 'Bank' }).getByRole('button').first().click();
  await page.getByText(/Wechsel bei .*kommt für/).first().waitFor();
  await page.getByRole('tab', { name: 'Taktik' }).click();
  await page.getByLabel('Mentalität').selectOption('veryAttacking');
  await page.getByText(/stellt um/).first().waitFor();
  await noOverflow(page, `${label} Ticker`);
  await shot(page, `${label}-8-ticker`);
  for (let i = 0; i < 6 && (await page.getByRole('button', { name: 'Spielbericht' }).count()) === 0; i++) {
    await page.getByRole('button', { name: /^Zur Halbzeit|^Zum Ende/ }).click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Spielbericht' }).click();
  await page.getByRole('heading', { name: 'Noten deiner Spieler' }).waitFor();
  await noOverflow(page, `${label} Bericht`);
  await shot(page, `${label}-9-bericht`);
  await page.getByRole('button', { name: 'Zum Dashboard' }).click();
  await page.getByText('Letzte Resultate').waitFor();
  assert.ok(!(await page.locator('main').innerText()).includes('noch kein Spiel bestritten'), `${label}: Resultat fehlt im Dashboard`);
  await section(page, 'Inbox');
  await page.getByRole('tab', { name: 'Spielberichte' }).click();
  await page.locator('main ul li').first().waitFor();
  // Entscheidungen: Falls ein Ereignis wartet, lässt es sich beantworten und zeigt danach die Folgen.
  await page.getByRole('tab', { name: 'Entscheidungen' }).click();
  const decisions = page.locator('main ul li');
  if (await decisions.count() > 0) {
    await decisions.first().locator('button').first().click();
    const answer = decisions.first().getByRole('button').nth(1);
    await answer.waitFor();
    await answer.click();
    await page.getByRole('tab', { name: 'Alle' }).click();
    await page.getByText(/Deine Antwort:/).first().waitFor();
  }
  await section(page, 'Dashboard');
  await page.getByText('Schnellzugriff').waitFor();
  const dashboard = await page.locator('main').innerText();

  // Neustart: Seite schliessen, frisch öffnen, weiterspielen.
  await page.close();
  page = watch(await context.newPage());
  await page.goto(url);
  await idle(page);
  await page.getByText(club, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await page.locator('main h1').waitFor();
  await page.getByText('Schnellzugriff').waitFor();
  await idle(page);
  assert.equal(await page.locator('main').innerText(), dashboard, `${label}: Dashboard nach Neustart verändert`);
  await section(page, 'Taktik');
  assert.equal(await page.locator('#formation').inputValue(), '3-5-2', `${label}: Formation nach Neustart verloren`);

  // Sichern, löschen, aus der Datei wiederherstellen.
  const more = page.getByLabel('Menü', { exact: true });
  if (await more.isVisible()) await more.click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Als Datei sichern' }).click()]);
  const file = (await download.path())!;
  assert.equal(readFileSync(file).subarray(0, 15).toString(), 'SQLite format 3');
  assert.match(download.suggestedFilename(), /^[\p{L}\p{N}-]+-20\d\d-\d\d-\d\d\.sqlite$/u);
  await idle(page);
  await mainMenu(page);
  await page.getByRole('button', { name: 'Löschen …' }).click();
  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await page.getByText('Noch keine.').waitFor();
  await page.locator('#import-file').setInputFiles({ name: 'ferien.sqlite', mimeType: 'application/octet-stream', buffer: Buffer.from('kein Spielstand') });
  await page.getByText('Das ist keine Spielstand-Datei').waitFor();
  await page.locator('#import-file').setInputFiles(file);
  await page.getByText(club, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await page.locator('main h1').waitFor();
  await page.getByText('Schnellzugriff').waitFor();
  await idle(page);
  assert.equal(await page.locator('main').innerText(), dashboard, `${label}: Dashboard nach Import verändert`);

  // Zweiter Tab darf den Speicher nicht anfassen.
  const second = await context.newPage();
  await second.goto(url);
  await second.getByText('schon in einem anderen Tab offen').waitFor();
  await shot(second, `${label}-5-zweiter-tab`);
  await second.close();

  // Zweite Karriere daneben.
  await mainMenu(page);
  await idle(page);
  const other = await startCareer(page, 'Lea', 'Lantern League');
  await mainMenu(page);
  await idle(page);
  assert.equal(await page.getByRole('button', { name: 'Weiterspielen' }).count(), 2);
  assert.notEqual(other, club);
  await shot(page, `${label}-6-zwei-karrieren`);
  await page.close();
}

try {
  const phone = await browser.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined as never, acceptDownloads: true, locale: 'de-CH' } as never);
  await journey(phone, 'persistent', 'handy');
  const tablet = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, acceptDownloads: true, locale: 'de-CH' });
  await journey(tablet, 'snapshot', 'tablet');
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, locale: 'de-CH' });
  await journey(desktop, 'snapshot', 'desktop');
  assert.deepEqual(problems, []);
  console.log('Browsertest bestanden');
} finally {
  await browser.close();
  await server.close();
}
