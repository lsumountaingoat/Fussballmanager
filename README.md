# Fussballmanager

Fussball-Manager als Browsergame. Stand: Etappe 2 abgeschlossen. Man kann eine Karriere starten, den Verein ansehen, speichern und laden. Spiele folgen in Etappe 3 und 4.

## Start

Benötigt Node 22.18 oder neuer.

```bash
npm install
npm run dev                    # App starten, dann http://localhost:5173 öffnen
npm run check                  # Typen und Tests
npm run test:browser           # Klicktest in Chrome
npm run inspect:world -- demo  # Kennzahlen einer Welt
npm run calibrate:population   # Spielerbestand über 60 Saisons
npm run calibrate:career       # Skillpunkte über eine Karriere
npm run measure:save           # Grösse eines Spielstands nach 30 Saisons
```

## Dokumente

1. [Entscheidungen](docs/01-entscheidungen.md): Widersprüche, Wettbewerbe, Korrekturen
2. [Architektur](docs/02-architektur.md)
3. [Datenmodell](docs/03-datenmodell.md)
4. [Backlog](docs/04-backlog.md)
5. [Testplan](docs/05-testplan.md)

Die vier Original-Specs liegen unverändert in [`docs/specs`](docs/specs).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `packages/config` | Alle Balancing-Werte |
| `packages/engine` | Spielregeln ohne Oberfläche und Datenbank |
| `packages/db` | SQLite-Schema und Migrationen |
| `packages/game` | Karrierestart, Spielstände, Ansichten |
| `apps/web` | Oberfläche |
| `tools` | Kalibrierung und Messungen |
