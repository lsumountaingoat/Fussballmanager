# Backlog

Status: ✅ erledigt, ▶ als Nächstes, offen ohne Zeichen. Jede Etappe endet mit einem getesteten, speicherbaren Stand. Die Nummern taugen direkt als GitHub-Issues.

## Etappe 1: Fundament ✅

| Nr. | Aufgabe |
|---|---|
| 1.1 | ✅ Widersprüche zwischen den Specs entscheiden |
| 1.2 | ✅ Architektur, Besitz der Werte, Tages- und Saisonablauf |
| 1.3 | ✅ Datenbankschema mit Migrationen |
| 1.4 | ✅ Zentrale `gameBalanceConfig` |
| 1.5 | ✅ Regeln für Pokal, Auf-/Abstieg, internationale Plätze und Kalender, geprüft über 50 Saisons |
| 1.6 | ✅ Kalibrierung von Skilltree und Spielerpopulation |
| 1.7 | ✅ Automatische Tests und CI-Ablauf |
| 1.8 | ✅ Echte Länder, Talentherkunft nach realer Fussballstärke |
| 1.9 | ✅ Spanien mit 3 und Schweiz mit 2 Ligen, mindestens 20 neue 18-Jährige pro Saison |

## Etappe 2: Welt ✅

**Fertig, wenn:** Eine neue Karriere startet, die Welt entsteht aus einem Seed, der Spielstand übersteht einen Neustart.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 2.1 | ✅ SQLite im Browser, geprüft in Chrome. Offen: iPhone, Android, Firefox. Sperre für zweiten Tab, Export und Import als Datei | DB 2 |
| 2.2 | ✅ Repositories und Weltzustand im Speicher | Master 43 |
| 2.3 | ✅ 59 echte Länder, reale Regionen, erfundene Liga- und Pokalnamen, Namenslisten je Land | E-01, E-16, DB 6 |
| 2.4 | ✅ 264 fiktive Vereine mit Stadion, Farben, Wappen, Charakter, Rivalen. Abgleich gegen reale Vereine und bekannte Spieler | Master 3.4, 25 |
| 2.5 | ✅ Spieler mit Nationalität nach Talentherkunft, Attributen, Potenzial, Persönlichkeit, Zielen, Beziehungen | Bible 1-4, 7, B-06 |
| 2.6 | ✅ 100 Vereinslose, davon mindestens 20 neue 18-Jährige, und 50 künftige Spieler | Bible 3.4, E-18 |
| 2.7 | ✅ Verträge, Personal, KI-Trainer, Startfinanzen | DB 7, 8 |
| 2.8 | ✅ Glaubwürdige Vereinsgeschichte und Vorsaison | DB 15 |
| 2.9 | ✅ Manager erstellen, Startverein zulosen | Master 5 |
| 2.10 | ✅ Speichern, Laden, mehrere Spielstände, Autospeicherung beim Start | Master 47 |

## Etappe 3: Simulation ohne Oberfläche ✅

**Fertig, wenn:** 30 Saisons mit allen Ligen laufen ohne Strukturfehler, die Resultate sehen realistisch aus.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 3.1 | ✅ Spielpläne mit ausgeglichenem Heimrecht, Split in der höchsten Schweizer Liga | Master 4.1 |
| 3.2 | ✅ Match Engine: Stärke, Chancen, xG, Ereignisse, Noten | Bible 14 |
| 3.3 | ✅ Taktische Wechselwirkungen | Bible 14.5 |
| 3.4 | ✅ Karten, Sperren, Verletzungen, Wechsel | Bible 15 |
| 3.5 | ✅ KI-Aufstellung mit Rotation | Bible 18.4 |
| 3.6 | ✅ Tabellen, Playoffs, Relegation, Auf- und Abstieg mit Reservepool | Bible 17 |
| 3.7 | ✅ Landespokal mit Auslosung, Verlängerung, Elfmeterschiessen | E-02 |
| 3.8 | ✅ Fitness, Form, einfache Moral | Bible 6 |
| 3.9 | ✅ Entwicklung, Alterung, Rücktritte, Jugendjahrgänge, Auslandstalente, neue 18-Jährige am 1. Juli | Bible 5, B-06, E-18 |
| 3.10 | ✅ Einfache KI-Kaderpflege: Verträge verlängern, Lücken füllen | Bible 18 |
| 3.11 | ✅ Saisonabschluss und neue Saison | Master 33 |
| 3.12 | ✅ Langzeitlauf mit Bericht und Warnsystem | DB 18 |

Der Pokal kommt früher als ursprünglich vorgeschlagen, weil Kalender und Kaderbelastung ohne ihn nicht realistisch sind.

Die tägliche Speicherung ist fertig und in Node getestet. Im Browser läuft sie, sobald Etappe 4 das Weiterspielen einbaut.

## Etappe 4: Erste spielbare Version ✅

**Fertig, wenn:** Du im Browser eine ganze Saison spielen kannst.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 4.1 | ✅ Designsystem, Navigation, Kopfzeile mit Zeitsteuerung | UI 2, 3, 16 |
| 4.2 | ✅ Neues Spiel und Managererstellung | UI 17 |
| 4.3 | ✅ Dashboard | UI 4 |
| 4.4 | ✅ Kader mit Sortieren, Filtern, Vergleichen | UI 6 |
| 4.5 | ✅ Spielerprofil mit sechs Tabs | UI 6.3 |
| 4.6 | ✅ Taktik und Aufstellung auf dem Spielfeld, Automatik, Warnungen | UI 7 |
| 4.7 | ✅ Spieltag: Vorschau, Ticker mit Tempo und Pause, Eingriffe, Bericht | UI 15 |
| 4.8 | ✅ Liga, Pokalbaum, Vereinsprofil | UI 11 |
| 4.9 | ✅ Kalender, Inbox-Grundgerüst | UI 5, 16.3 |
| 4.10 | ✅ Automatische Stopps | UI 16.2 |

## Etappe 5: Management ▶

**Fertig, wenn:** Menschen und KI auf demselben Transfermarkt handeln und die KI-Vereine über zehn Saisons zahlungsfähig bleiben.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 5.1 | ✅ Wirtschaftswerte je Liga festlegen und begründen | Bible 13 |
| 5.2 | ✅ Einnahmen, Ausgaben, Budgets, Finanzstatus mit Folgen | Bible 13 |
| 5.3 | ✅ Marktwert, Gehaltsvorstellung, Lohngefüge | Bible 12 |
| 5.4 | ✅ Verhandlung mit Verein und Spieler, Klauseln, Boni | Master 17, UI 10 |
| 5.5 | ✅ Verkauf, Vorvertrag, Vertragslose, Leihe und eigene Vertragsverlängerung. Kaufoption bei der Leihe bleibt offen | DB 7 |
| 5.6 | ✅ Scouts, Aufträge in sieben Regionen, Auslandstalente entdecken, Berichte mit Spannen, Beobachtungsliste | Bible 11, UI 9 |
| 5.7 | ✅ KI-Transfers nach sechs Vereinsstrategien | Bible 18 |
| 5.8 | ✅ Finanzseiten mit Verlauf | UI 12 |
| 5.9 | ✅ Transfermarkt-Filter «Neue 18-Jährige» und Nachricht am 1. Juli | E-18 |

## Etappe 6: Karriere

**Fertig, wenn:** Die Karriere auch ohne Verein weitergeht und Entscheide die Mannschaft messbar verändern.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 6.1 | ✅ XP, Level, Reputation | Bible 9, 19 |
| 6.2 | ✅ Wirkung aller 35 Skillstufen, vier aktive Fähigkeiten | Master 7 |
| 6.3 | ✅ Skilltree-Ansicht | Master 42 |
| 6.4 | ✅ Trainingswoche, Einzeltraining, Trainingslager | Bible 8, UI 8 |
| 6.5 | ✅ Vollständige Teamchemie, Beziehungen, Hierarchie, Massnahmen | Bible 7 |
| 6.6 | ✅ Vorstand, Saisonziele, nachvollziehbare Entlassung | Bible 19.4 |
| 6.7 | ✅ Arbeitslosigkeit, Bewerbungen, Jobangebote, sechs Kursbereiche | Bible 10 |
| 6.8 | ✅ KI-Trainerwechsel | Master 34 |

## Etappe 7: Lebendige Welt

**Fertig, wenn:** Alle Wettbewerbe laufen und keine Meldung dem Spielzustand widerspricht.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 7.1 | ✅ Qualifikation, Gruppen, K.-o. für Diamond und Gold League | Master 4.3-4.5 |
| 7.2 | ✅ Länderkoeffizient über fünf Saisons, Preisgelder | Bible 17.5 |
| 7.3 | ✅ Event Engine mit Gewichtung nach Lage | Bible 16 |
| 7.4 | ✅ Mindestens 60 Ereignisse, davon 8 seltene | Master 23, 26 |
| 7.5 | ✅ Interviews mit Folgen | Master 24 |
| 7.6 | ✅ Rivalitäten, die sich verändern, und Derbys | Master 25 |
| 7.7 | ✅ Einrichtungen ausbauen, Jugendakademie | Master 19, 28 |
| 7.8 | ✅ Karriereziele und Wechselwünsche der Spieler | Master 13 |
| 7.9 | ✅ Weltseiten: Länder, Ligen, Vereine, Spieler, Geschichte | UI 14 |

## Etappe 8: Feinschliff

**Fertig, wenn:** Alle 32 Schritte aus Master 51 funktionieren und 50 Saisons stabil laufen.

| Nr. | Aufgabe | Spec |
|---|---|---|
| 8.1 | ✅ Balancing mit 100 Saisons und zehn Managertypen | Bible 22.2 |
| 8.2 | ✅ Login und Cloud-Sicherung mit Supabase (Einrichtung durch den Besitzer nötig, siehe `06-veroeffentlichung.md`) | neu |
| 8.3 | ✅ Tablet- und Smartphone-Ansichten | UI 18 |
| 8.4 | ✅ Einführung zum Überspringen | UI 17.2 |
| 8.5 | ✅ Leistung: Messwerte und Warnschwellen (`simulate`, T-48), die 32 Schritte als Test (T-160) | Master 49, 51 |
| 8.6 | ✅ Veröffentlichung: Workflow für GitHub Pages, Anleitung | neu |

## Nicht im MVP

Nationalteams, Skilltree-Reset, Hin- und Rückspiel im Pokal, 3D-Darstellung, Mehrspieler.

## Abgleich mit den zehn Phasen des Briefings

| Phase | Etappe |
|---|---|
| 1 Technisches Fundament | 1, 2 |
| 2 Spieler und Kader | 2, 4 |
| 3 Manager und Skilltree | 6 |
| 4 Transfers und Scouting | 5 |
| 5 Teammanagement | 3, 4, 6 |
| 6 Match Engine | 3 |
| 7 Wettbewerbe | 3, 7 |
| 8 Events und Medien | 7 |
| 9 Wirtschaft und Vereinsentwicklung | 5, 7 |
| 10 Langzeitkarriere und Balancing | 3, 8 |
