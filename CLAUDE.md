# Arbeitsregeln für dieses Projekt

Fussball-Manager als Browsergame. Vor jeder Aufgabe lesen: `docs/01-entscheidungen.md` und den passenden Abschnitt in `docs/04-backlog.md`. Bei Widersprüchen gilt die Rangfolge in `docs/01-entscheidungen.md`.

## Regeln
- Balancing-Werte stehen nur in `packages/config`. Keine Spielkonstanten in Engines, Datenbankcode oder Oberfläche.
- Engines sind reine Berechnung: kein Datenbankzugriff, keine Systemzeit, kein `Math.random`. Zufall nur über `createRng(seed, zweck, id)`.
- Jede Engine schreibt nur die Werte, die ihr laut `docs/02-architektur.md` gehören.
- Die Oberfläche zeigt Ansichten und sendet Befehle. Sie berechnet keine Spielwerte.
- `player_potential` darf nie in eine Ansicht, ein Log oder eine Fehlermeldung gelangen.
- Nach Änderungen an Erzeugung oder Regeln muss `checkWorld` für neue Welten leer bleiben.
- Nach Änderungen an Match Engine, Entwicklung oder Kaderplanung `npm run simulate` mit mindestens zwei Seeds über 30 Saisons laufen lassen. Es darf keine Warnungen geben.
- Was der Saisonwechsel aus dem Speicher nimmt (`simulation/season.ts`), muss zu den Ladefiltern in `save.ts` passen. T-28 prüft das.
- Veröffentlichte Migrationen nie ändern, immer eine neue Datei anlegen.
- Pokal: genau einer pro Land, alle Ligen gemischt, nur K.-o.-Spiele, ein Sieger.
- Ligen: England 4, Deutschland 3, Spanien 3, Schweiz 2.
- Vor jeder Saison kommen mindestens 20 neue 18-Jährige ohne Verein auf den Markt (`selectMarketYouth`).
- Länder und Regionen heissen wie in Wirklichkeit. Ligen, Pokale, Vereine, Stadien, Logos und Spieler sind immer erfunden.
- Nationalität und Potenzial neuer Spieler kommen aus `talentGroups()`: starke Fussballnationen bringen mehr gute Talente hervor.
- Keine Platzhalter für Kernfunktionen. Was sichtbar ist, muss mit der Spiellogik verbunden sein.

## Ablauf
1. Aufgabe aus dem Backlog nehmen, Tests aus `docs/05-testplan.md` zuerst schreiben.
2. Umsetzen, dann `npm run check`. Erst bei grünem Ergebnis weiter.
3. Formeländerungen in `docs/01-entscheidungen.md` festhalten: ursprünglich, Problem, neu, Auswirkung, Testergebnis.
4. Status im Backlog nachführen.

## Sprache
Oberfläche, Dokumente und Testnamen auf Deutsch mit Schweizer Schreibweise (ss statt ß). Code und Datenbank auf Englisch.

## Befehle
`npm run dev` · `npm run check` · `npm run test:browser` · `npm run inspect:world -- seed` · `npm run simulate -- 30 seed [--save]` · `npm run calibrate:match` · `npm run calibrate:population` · `npm run calibrate:career` · `npm run measure:save`
