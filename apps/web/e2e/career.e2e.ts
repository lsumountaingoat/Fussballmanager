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
  await page.getByRole('button', { name: 'Hauptmenü' }).waitFor({ timeout: 60_000 });
  await idle(page);
  return (await page.locator('h1').textContent())!;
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

  await page.getByRole('button', { name: 'Neue Karriere' }).click();
  await noOverflow(page, `${label} Formular`);
  await shot(page, `${label}-2-formular`);
  await page.getByRole('button', { name: 'Zurück' }).click();

  const started = performance.now();
  const club = await startCareer(page, 'Nora', 'Talliga');
  console.log(`${label}: Karriere bei «${club}» in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  await noOverflow(page, `${label} Verein`);
  await shot(page, `${label}-3-verein`);
  for (const [tab, name] of [['Kader', 'kader'], ['Neue 18-Jährige', 'markt'], ['Geschichte', 'geschichte']] as const) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await noOverflow(page, `${label} ${tab}`);
    await shot(page, `${label}-4-${name}`);
  }
  await page.getByRole('button', { name: 'Kader', exact: true }).click();
  const squad = await page.locator('main ul').innerText();

  // Neustart: Seite schliessen, frisch öffnen, weiterspielen.
  await page.close();
  page = watch(await context.newPage());
  await page.goto(url);
  await idle(page);
  await page.getByText(club, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await page.getByRole('button', { name: 'Hauptmenü' }).waitFor();
  await page.getByRole('button', { name: 'Kader', exact: true }).click();
  assert.equal(await page.locator('main ul').innerText(), squad, `${label}: Kader nach Neustart verändert`);

  // Sichern, löschen, aus der Datei wiederherstellen.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Als Datei sichern' }).click()]);
  const file = (await download.path())!;
  assert.equal(readFileSync(file).subarray(0, 15).toString(), 'SQLite format 3');
  assert.match(download.suggestedFilename(), /^[\p{L}\p{N}-]+-2026-07-01\.sqlite$/u);
  await idle(page);
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await page.getByRole('button', { name: 'Löschen …' }).click();
  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await page.getByText('Noch keine.').waitFor();
  await page.locator('#import-file').setInputFiles({ name: 'ferien.sqlite', mimeType: 'application/octet-stream', buffer: Buffer.from('kein Spielstand') });
  await page.getByText('Das ist keine Spielstand-Datei').waitFor();
  await page.locator('#import-file').setInputFiles(file);
  await page.getByText(club, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await page.getByRole('button', { name: 'Hauptmenü' }).waitFor();
  await page.getByRole('button', { name: 'Kader', exact: true }).click();
  assert.equal(await page.locator('main ul').innerText(), squad, `${label}: Kader nach Import verändert`);

  // Zweiter Tab darf den Speicher nicht anfassen.
  const second = await context.newPage();
  await second.goto(url);
  await second.getByText('schon in einem anderen Tab offen').waitFor();
  await shot(second, `${label}-5-zweiter-tab`);
  await second.close();

  // Zweite Karriere daneben.
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await idle(page);
  const other = await startCareer(page, 'Lea', 'Lantern League');
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await idle(page);
  assert.equal(await page.getByRole('button', { name: 'Weiterspielen' }).count(), 2);
  assert.notEqual(other, club);
  await shot(page, `${label}-6-zwei-karrieren`);
  await page.close();
}

try {
  const phone = await browser.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined as never, acceptDownloads: true, locale: 'de-CH' } as never);
  await journey(phone, 'persistent', 'handy');
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, locale: 'de-CH' });
  await journey(desktop, 'snapshot', 'desktop');
  assert.deepEqual(problems, []);
  console.log('Browsertest bestanden');
} finally {
  await browser.close();
  await server.close();
}
