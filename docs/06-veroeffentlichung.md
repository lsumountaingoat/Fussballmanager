# Veröffentlichung und Cloud-Sicherung

Das Spiel ist eine statische Webseite. Alles läuft im Browser, ein Spielstand ist eine SQLite-Datei im Browser (E-20). Supabase speichert nur Konten und Sicherungskopien, nie Spiellogik.

## 1. Cloud-Sicherung einrichten (einmalig)

1. Bei Supabase ein Projekt anlegen.
2. Im SQL-Editor den Inhalt von `supabase/migrations/20260101000000_saves_bucket.sql` ausführen. Das legt den privaten Speicher `saves` an. Jeder Nutzer sieht und ändert nur den Ordner mit seiner eigenen Nutzer-ID.
3. Unter Authentication > Providers «Email» eingeschaltet lassen. Ob eine Bestätigung per E-Mail nötig ist, steht unter Authentication > Sign In / Up. Beides funktioniert, die App zeigt den passenden Hinweis.
4. Unter Authentication > URL Configuration bei «Site URL» die Adresse der veröffentlichten Seite eintragen.
5. Unter Project Settings > API die **Project URL** und den **anon public**-Schlüssel kopieren. Der `anon`-Schlüssel ist öffentlich gedacht, der `service_role`-Schlüssel ist geheim und gehört **nie** in dieses Projekt, in den Chat oder in eine Variable der App.

Lokal entwickeln: Datei `apps/web/.env.local` anlegen (sie ist nicht im Repository):

```
VITE_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-schluessel
```

Ohne diese zwei Werte zeigt die Startseite «Cloud-Sicherung: nicht eingerichtet», das Spiel läuft trotzdem vollständig.

Gesichert wird die ganze Spielstand-Datei, gepackt (gzip). Supabase erlaubt im Gratisplan 50 MB pro Datei. Ein Spielstand nach 30 Saisons ist rund 77 MB gross, gepackt deutlich kleiner. Wird er trotzdem zu gross, meldet die App das und empfiehlt «Als Datei sichern».

## 2. Auf GitHub Pages veröffentlichen

1. Im Repository unter Settings > Pages als Quelle «GitHub Actions» wählen.
2. Unter Settings > Secrets and variables > Actions > Variables `SUPABASE_URL` und `SUPABASE_ANON_KEY` anlegen (als Variablen, nicht als Secrets: Beide Werte stehen später ohnehin im Browser).
3. Ein Push auf `main` startet `.github/workflows/deploy.yml`: Prüfung, Bau, Veröffentlichung. Von Hand geht es unter Actions > «Veröffentlichen» > Run workflow.

Jeder andere Hoster für statische Seiten genügt auch: `npm run build`, dann den Ordner `apps/web/dist` hochladen. Die App nutzt relative Pfade und läuft deshalb unter jeder Adresse und in jedem Unterordner.

## 3. Vor jeder Veröffentlichung

| Prüfung | Befehl |
|---|---|
| Typen und alle Tests, inklusive der 32 Schritte aus Master 51 (T-160) | `npm run check` |
| Klicktest auf Handy, Tablet und Computer | `npm run test:browser` |
| Langzeitlauf über 50 Saisons, zwei Seeds, ohne Warnungen | `npm run simulate -- 50 7` und `-- 50 11` |
| Zehn Managertypen | `npm run simulate:managers -- 10 manager` |
