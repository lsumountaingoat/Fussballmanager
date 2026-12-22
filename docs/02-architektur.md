# Architektur

## 1. Überblick

```mermaid
flowchart TD
  UI["Oberfläche (React)"] -->|"Befehle"| GW["Game Worker"]
  GW -->|"Ansichten ohne Geheimwerte"| UI
  GW --> SIM["Simulator: Tages- und Saisonablauf"]
  SIM --> ENG["13 Engines"]
  ENG --> CFG["gameBalanceConfig"]
  SIM <--> WORLD["Weltzustand im Speicher"]
  WORLD <--> REPO["Repositories"]
  REPO <--> DB[("SQLite-Datei im Browser")]
  DB -.->|"Sicherungskopie der Datei"| SB["Supabase"]
```

Die Simulation läuft in einem eigenen Thread (Web Worker). Die Oberfläche bleibt bedienbar, während eine Woche oder Saison gerechnet wird. Derselbe Code läuft ohne Oberfläche in Node für Tests und Langzeitläufe.

| Paket | Aufgabe | Darf nutzen |
|---|---|---|
| `packages/config` | Alle Balancing-Werte | nichts |
| `packages/engine` | Spielregeln, reine Berechnung | config |
| `packages/db` | Schema, Migrationen, Repositories | config |
| `packages/game` | Karrierestart, Spielstände, Ansichten, Weltprüfung, der Simulator | engine, db, config |
| `apps/web` | React-Oberfläche und Hintergrund-Worker | nur Befehle und Ansichten aus game |

## 2. Technik und Begründung

| Bereich | Wahl | Warum |
|---|---|---|
| Sprache | TypeScript, strikt | Vorgabe, eine Sprache für alles |
| Oberfläche | React, Vite, Tailwind | Vorgabe. Vite liefert statische Dateien, es braucht keinen Server. |
| Datenbank | SQLite als WebAssembly im Browser | Vorgabe SQLite mit Fremdschlüsseln und Migrationen, ohne Serverkosten und offline spielbar |
| Tests | Vitest, SQLite in Node | Dieselben SQL-Dateien wie im Browser |
| Code | GitHub mit automatischen Tests | Jeder Stand ist geprüft |
| Cloud | Supabase, seit Etappe 8 | Login und Sicherung der ganzen Datei, keine Spiellogik |

**Warum nicht alles in Supabase?** Eine Saison erzeugt rund 130'000 Spieler-Match-Zeilen pro Spielstand, und jeder simulierte Tag bräuchte viele Netzwerkabfragen. Als Datei ist ein Spielstand nach 30 Saisons rund 77 MB gross (gemessen mit `npm run simulate -- 30 langzeit --save`, noch ohne Buchungen und Nachrichten).

### Risiken beim Speichern im Browser
- Vorgesehen ist der Speichermodus `opfs-sahpool`. Er braucht keine speziellen Server-Header und läuft laut SQLite-Dokumentation ab Safari 16.4.
- Er erlaubt nur **einen offenen Tab**. Schlägt die Initialisierung fehl, kann er ausserdem seinen Speicher leeren, wenn man das nicht abschaltet. Deshalb: Sperre gegen den zweiten Tab vor dem Öffnen, `preserveOnInitFailure` einschalten (ab SQLite 3.54) und Export als Datei schon in Etappe 2.
- Umgesetzt sind drei Stufen: Dateien im Browser (`persistent`), sonst Arbeitsspeicher mit Sicherung in IndexedDB (`snapshot`), sonst nur Arbeitsspeicher mit Warnung (`memory`). Der Rest des Codes kennt nur die Schnittstelle `SqlDriver`.
- Ein Klicktest prüft `persistent` und `snapshot` in Chrome: neu laden, Datei sichern, löschen, importieren, zweiter Tab. **Safari auf dem iPhone, Firefox und Android sind noch offen.** Dafür gibt es in der App den Knopf «Speicher testen».
- SQLite ist fest auf 3.54.1 gesetzt. Dort wirft `sqlite3_bind_text` bei Text den Fehler «pMem is not defined»; `apps/web/src/worker/sqlite.ts` umgeht das. Beim nächsten Update prüfen.

## 3. Engines

Jeder Wert hat genau eine Besitzerin. Nur sie schreibt ihn. Andere Engines lesen ihn oder melden ein Ereignis.

| Engine | Besitzt | Liest | Meldet |
|---|---|---|---|
| World Generation | Startwelt, Jugendjahrgänge, Personal | Konfiguration | `PlayersCreated` |
| Season | Datum, Saisonstatus, Reihenfolge | Kalender | `DayStarted`, `SeasonEnded` |
| Competition | Auslosungen, Spielpläne, Duelle, Tabellen, Auf-/Abstieg, Koeffizienten | Resultate | `RoundDrawn`, `TitleWon`, `ClubMoved` |
| Match | Resultate, Matchereignisse, Noten, Form, Sperren | Aufstellung, Taktik, Fitness, Moral, Chemie | `MatchPlayed` |
| Player Development | Attribute, Fitness, Verletzungen, Rücktritt | Training, Einsätze, Potenzial | `PlayerInjured`, `PlayerRetired` |
| Chemistry | Beziehungen, Moral, Teamchemie, Eingespieltheit | Resultate, Löhne, Rollen | `PlayerUnhappy` |
| Transfer | Verträge, Leihen, Angebote, Marktwerte | Budgets, Ziele der Spieler | `OfferMade`, `TransferCompleted` |
| Scouting | Aufträge, Berichte | Potenzial | `ReportReady` |
| Financial | Konten, Budgets, Buchungen, Einrichtungen | Verträge, Zuschauer | `FinanceStatusChanged` |
| Event | Ereignisse, Nachrichten, Interviews | alles ausser Potenzial | `EventResolved` |
| AI Manager | Entscheide der KI-Vereine | eigener Verein, eigene Berichte | Befehle wie ein Mensch |
| Career | XP, Reputation, Anstellung, Vorstandsvertrauen, Saisonziele | Resultate, Finanzen | `ManagerSacked`, `JobOffered` |
| Skilltree | Skillstufen, aktive Fähigkeiten | XP | `SkillUnlocked` |

### Schnittstelle

Engines sind reine Funktionen: Sie bekommen Werte, rechnen und geben Ergebnisse zurück. Sie kennen keine Datenbank. Nur die World Generation hängt neue Zeilen direkt an die Welttabellen an. Der Simulator in `packages/game/src/simulation` liest die Werte, ruft die Engine und schreibt das Ergebnis.

| Datei | Aufgabe |
|---|---|
| `simulator.ts` | Tagesablauf, Speichern |
| `store.ts` | Weltzustand, merkt sich neue, geänderte und gelöschte Zeilen |
| `context.ts` | Datum und Nachschlagewerke der laufenden Saison |
| `competitions.ts` | Spielpläne, Auslosung, Split, Aufstiegsspiele |
| `match-day.ts` | Aufstellung, Spiel, Statistik, Sperren, Form, Moral, Chemie |
| `daily.ts` | Erholung, Training, Entwicklung, späte Verpflichtungen |
| `squads.ts` | Verträge, Rollen, Kapitän |
| `season.ts` | Saisonabschluss und neue Saison |
| `finance.ts` | Buchungen, Status, Rettung, Saisonbeginn des Geldes |
| `transfers.ts` | Fenster, Angebote, Antworten, Vollzug, KI-Markt, Vorverträge |
| `scouting.ts` | Aufträge, Berichte mit Spannen, Beobachtungsliste |
| `messages.ts` | Nachrichten an den Menschen |

Die Engines dazu (`packages/engine/src/market`, `finance`): `negotiation.ts` (Mindestpreis, Antworten, Bedingungen), `ai-market.ts` (Wahl des Ziels nach Strategie), `scouting.ts` (Genauigkeit, Spannen, Talentindikator). Die Ansichten für Markt, Angebote, Finanzen und Scouting stehen in `packages/game/src/play/market.ts`.

Geplant war, dass Engines Änderungslisten zurückgeben und der Simulator den Besitz jeder Änderung prüft. Das wäre bei rund 4900 Spielen pro Saison langsamer und unübersichtlicher. Der Besitz der Werte aus der Tabelle oben gilt weiter, wird aber nicht automatisch geprüft.

`LiveMatch` spielt ein Spiel Minute für Minute und erlaubt Wechsel und Taktikänderungen dazwischen. Schnelle Simulation und Ticker nutzen denselben Code. Ab Etappe 4 laufen Entscheide des Menschen und der KI über dieselben Befehle.

### Kritische Abhängigkeiten

| Kreislauf | Gefahr | Lösung |
|---|---|---|
| Sieg → Moral → Chemie → Leistung → Sieg | Selbstverstärkung, immer gleiche Meister | Moral strebt langsam zur Mitte, Chemie ändert sich pro Woche begrenzt |
| Erfolg → Geld → bessere Spieler → Erfolg | Wenige Vereine dominieren | Lohnbudget an Einnahmen gebunden, Preisgelder gedeckelt, Langzeittest |
| Transfer → Lohngefüge → Moral → Transferwunsch | Kettenreaktion im Kader | Pro Spieler höchstens eine Beschwerde in 30 Tagen |
| Event gegen Spielzustand | Widersprüchliche Meldungen | Event Engine läuft zuletzt und prüft den aktuellen Zustand nochmals beim Öffnen |
| Auf-/Abstieg, Pokal, internationale Plätze | Falsche Teilnehmer | Fester Saisonabschluss in dieser Reihenfolge, siehe unten |

## 4. Zeitablauf

**Ein Tag:** Termine prüfen → Training und Erholung → Verletzungen → Spiele → Moral und Chemie → Verhandlungen und KI → Scouting → Finanzen (wöchentlich Löhne, monatlich Sponsoring) → Karriere → Ereignisse und Nachrichten → speichern → allenfalls anhalten.

**Saisonabschluss:** Playoffs und Relegation → Titel und Schlusstabellen → Koeffizienten → Auf- und Abstieg → internationale Startplätze → Ziele, XP, Reputation, Vorstandsentscheid → Entwicklung und Alterung → Rücktritte → Verträge laufen aus → Jugend → neue 18-Jährige auf den Markt → Marktwerte und Budgets → aufräumen → neue Spielpläne und Auslosung.

Jeder Schritt trägt sich in `processed_step` ein. Nach einem Absturz läuft kein Schritt doppelt.

**Die Simulation hält an bei:** Spieltag, Transferangebot, Verletzung eines Stammspielers, Spielerbeschwerde, Vertragsentscheid, Medienanfrage, Vorstandsgespräch, Jobangebot.

## 5. Zufall und Wiederholbarkeit

`createRng(worldSeed, 'match', matchId)` gibt jedem Zweck einen eigenen Zufallsstrom. Ein neuer Würfelwurf im Scouting ändert dadurch kein Spielresultat. Gleicher Seed, gleiche Version und gleiche Entscheide ergeben dieselbe Welt.

Regeln: kein `Math.random`, keine Systemzeit in Engines, Einträge immer nach ID sortiert verarbeiten. Funktionen wie `Math.exp` können sich zwischen Browsern in der letzten Stelle unterscheiden. Vor jedem Vergleich mit einer Zufallszahl wird das Ergebnis deshalb gerundet.

## 6. Verborgenes Potenzial

Drei Schranken halten den echten Wert geheim:

1. Eigene Tabelle `player_potential`, gelesen nur von Entwicklung, Markt und Scouting.
2. Die Oberfläche erhält fertige Ansichten. Deren Typen enthalten kein Feld für Potenzial, nur Spannen und Talent-Tags aus `scouting_report`.
3. Ein Test durchsucht jede Ansicht nach dem echten Wert. Auch der Marktwert darf ihn nicht verraten, deshalb ist der Potenzialeinfluss klein und verrauscht.

Die Datei liegt auf dem Gerät des Spielers. Wer sie mit Spezialwerkzeug öffnet, kann schummeln. Für ein Einzelspielerspiel ist das in Ordnung.

## 7. Leistung

| Messgrösse | Ziel |
|---|---|
| Karriere starten: Welt erzeugen, speichern, anzeigen (264 Vereine, rund 10'300 Spieler) | unter 5 s, gemessen 3.5 bis 4 s in Chrome auf zwei Kernen |
| Ein Tag ohne Spiele | unter 50 ms |
| Ein Spieltag mit rund 115 Spielen | unter 500 ms |
| Eine ganze Saison | unter 60 s, gemessen in Node rund 10 s, mit täglichem Speichern bis 20 s. Im Browser noch nicht gemessen |
| Spielstand laden | unter 2 s |

Alle Spiele nutzen dieselbe Stärkeberechnung. Für fremde Spiele werden Details nur gezählt, nicht gespeichert. KI-Vereine planen Transfers wöchentlich statt täglich, gestaffelt nach Verein.

## 8. Spielstände

- Autospeicherung nach jedem Tag in einer Transaktion. Zusätzlich manuelle Spielstände als Kopie der Datei.
- `PRAGMA user_version` hält die Schemaversion. Migrationen laufen beim Öffnen, vorher wird eine Kopie angelegt. Veröffentlichte Migrationen werden nie geändert.
- `balance_version` hält fest, mit welchen Werten gespielt wurde. Neue Werte gelten ab der nächsten Saison.
- Spielstände einer neueren App werden mit einer klaren Meldung abgelehnt statt beschädigt.
