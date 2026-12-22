# Entscheidungen

Stand: 16. Dezember 2026, Etappe 3. Dieses Dokument löst Widersprüche zwischen den vier Specs auf.

**Rangfolge bei Widersprüchen:** dieses Dokument, dann Balancing Bible, Master-Briefing, Database-Spec, UI-Spec. Ausnahme: Für Bildschirme, Navigation und Taktikoptionen geht die UI-Spec vor.

## 1. Spielregeln und Umfang

| Nr. | Thema | Entscheidung |
|---|---|---|
| E-01 | Länder | **Länder heissen wie in Wirklichkeit.** Von dir festgelegt, ersetzt die Platzhalter Albion, Germania, Helvetia, Iberia, Caledonia und Gallia. Ligen haben England, Deutschland, die Schweiz und Spanien. 55 weitere Länder liefern Nationalitäten und Talente. |
| E-02 | Pokal | **Ein Pokal pro Land, alle Ligen gemischt, nur K.-o.-Spiele, ein Sieger.** Von dir festgelegt, ersetzt «ein Pokal pro Liga» aus Master 4.2 und Bible 17.2. Details in Abschnitt 2. |
| E-03 | Reservevereine | Pro Land gibt es 8 Vereine unter der letzten Liga. Sie haben volle Kader, spielen aber keine simulierten Spiele. Von dort kommen Aufsteiger, dorthin gehen Absteiger. |
| E-04 | Abstieg aus der letzten Liga | Steigt der Verein des Spielers in den Reservepool ab, endet sein Vertrag. Er ist arbeitslos und erhält sicher mindestens ein Angebot aus einer unteren Liga. |
| E-05 | Startverein | Wählbar sind nur Ligen ab Stufe 2. Zugelost wird ein Verein aus dem schwächsten Drittel der Liga. In der Schweiz ist das immer die 2. Liga. |
| E-06 | Attribute | Es gelten die 28 Attribute der Bible, weil nur sie zu den Overall-Gewichten passen. Die abweichende Liste der Database-Spec entfällt. |
| E-07 | Positionen | Alle 14 Positionen der Bible mit deutschen Kürzeln. LAV und RAV sind Schienenspieler (3-5-2, 5-3-2). LM und RM haben in der Bible keine Gewichte und nutzen die der Flügelspieler. |
| E-08 | Potenzialklassen | Es gelten die sechs Klassen der Bible (40-60 bis 95-100). |
| E-09 | Taktik | Sieben Formationen inklusive 4-1-4-1, sechs Mentalitäten und sechs Spielstile nach UI-Spec. |
| E-10 | Navigation | Elf Hauptbereiche nach UI-Spec. Die 16 Bereiche des Masters werden Unterseiten: Finanzen und Vereinsentwicklung unter Verein, Pokal und Diamond/Gold League unter Wettbewerbe, Medien unter Inbox, Skilltree und Karriere unter Manager. Der Kalender ist über die Kopfzeile erreichbar. |
| E-11 | Weiterbildung | Kurse geben XP, sind aber nie Pflicht für eine Skillstufe. Sonst müsste man sich entlassen lassen, um weiterzukommen. |
| E-12 | Sprache und Währung | Oberfläche auf Deutsch (Schweizer Schreibweise), Code auf Englisch. Währung ist CHF. |
| E-13 | Nationalteams | Nicht im MVP. Das Ereignis «Spieler wird Nationalspieler» wirkt nur auf Reputation und Moral. |
| E-14 | Zusätzliche Spieler | 100 vereinslose ab 2026. 50 weitere werden bei Spielstart erzeugt und erscheinen zwischen Sommer 2028 und Sommer 2029. |
| E-15 | Langzeittest | Die strengste Vorgabe gilt: 30 Saisons ohne Strukturfehler, vor einem Release 50. |
| E-16 | Erfundene Namen | Ligen, Pokale, internationale Wettbewerbe, Vereine, Stadien, Logos und Spieler sind immer erfunden. Reale Regionen wie Bern oder Bayern sind erlaubt. Zufällige Treffer mit realen Vereinen oder bekannten Spielern werden beim Erzeugen aussortiert. |
| E-17 | Ligen pro Land | **England 4, Deutschland 3, Spanien 3, Schweiz 2.** Spanien und Schweiz von dir festgelegt. Das reale Vorbild der 3. spanischen Liga hat 40 Vereine in zwei Gruppen. Im Spiel ist es eine Liga mit 20 Vereinen, also der Grösse einer Gruppe. |
| E-18 | Neue 18-Jährige | **Vor jeder Saison kommen am 1. Juli mindestens 20 neue 18-Jährige ohne Verein auf den Markt**, auch vor der ersten. Von dir festgelegt. Details in Abschnitt 2. |
| E-19 | Ligastärke nach Land | Die Ligen starten verschieden stark, England und Spanien vorn, die Schweiz schwächer. Werte in Abschnitt 2. |

## 2. Wettbewerbe

### Landespokal

| Land | Vereine | Runden | Freilose in Runde 1 | Spiele |
|---|---|---|---|---|
| England | 92 | 7 | 36 | 91 |
| Deutschland | 56 | 6 | 8 | 55 |
| Schweiz | 22 | 5 | 10 | 21 |
| Spanien | 62 | 6 | 2 | 61 |

- Alle Ligavereine nehmen teil, die Reservevereine nicht.
- Freilose braucht es, damit ab Runde 2 eine Zweierpotenz übrig bleibt. Sie gehen an die bestplatzierten Vereine des Landes. Danach gibt es keine mehr.
- Jede Runde wird frei gelost, ohne Setzliste. Der unterklassige Verein hat Heimrecht, der Final findet auf neutralem Platz statt.
- Bei Gleichstand folgen Verlängerung und Elfmeterschiessen.
- Der Sieger erhält Titel, Preisgeld, Reputation und einen Platz in der Gold League. Ist er schon international qualifiziert, rückt der nächste Verein der Ligatabelle nach.

### Ligaformate

Vorbild sind die realen Formate 2026/27. Änderungen sind in `packages/config/src/competition.ts` möglich.

| Liga | Vereine | Spieltage | Aufstieg direkt | Playoff um Aufstieg | Abstieg direkt |
|---|---|---|---|---|---|
| England 1 | 20 | 38 | – | – | 3 |
| England 2 | 24 | 46 | 2 | Plätze 3-8 | 3 |
| England 3 | 24 | 46 | 2 | Plätze 3-6 | 4 |
| England 4 | 24 | 46 | 3 | Plätze 4-7 | 2 |
| Deutschland 1 | 18 | 34 | – | – | 2, Platz 16 in die Relegation |
| Deutschland 2 | 18 | 34 | 2 | Platz 3 gegen Platz 16 oben | 2, Platz 16 in die Relegation |
| Deutschland 3 | 20 | 38 | 2 | Platz 3 gegen Platz 16 oben | 4 |
| Schweiz 1 | 12 | 33 + 5 | – | – | 1, Platz 11 in die Barrage |
| Schweiz 2 | 10 | 36 | 1 | Platz 2 gegen Platz 11 oben | 1 |
| Spanien 1 | 20 | 38 | – | – | 3 |
| Spanien 2 | 22 | 42 | 2 | Plätze 3-6 | 4 |
| Spanien 3 | 20 | 38 | 2 | Plätze 3-6, zwei Aufsteiger | 4 |

Die höchste Schweizer Liga spielt drei Runden und teilt sich nach 33 Spieltagen in zwei Sechsergruppen, die Punkte bleiben. Bei sechs Playoff-Teilnehmern (England 2) haben die Plätze 3 und 4 in der ersten Runde frei. In Spanien 3 gibt es keinen Playoff-Final, beide Halbfinalsieger steigen auf. So kommen wie beim Vorbild vier Vereine hoch.

### Ligastärke zum Start

Mittlerer Overall der Kader. Vereine weichen um bis zu etwa 5 Punkte ab. Alle Namen sind erfunden.

| Land | 1. Liga | 2. Liga | 3. Liga | 4. Liga | Reserve |
|---|---|---|---|---|---|
| England | Crown League 71 | Castle League 63 | Anchor League 57 | Lantern League 52 | 47 |
| Spanien | Liga Sol 70 | Liga Luna 61 | Liga Estrella 55 | – | 49 |
| Deutschland | Eichenliga 69 | Buchenliga 62 | Lindenliga 56 | – | 50 |
| Schweiz | Gipfelliga 62 | Talliga 55 | – | – | 48 |

Über alle Länder bleibt der Schnitt der ersten Ligen bei den 68 bis 69 aus der Bible. Pokale: Crown Shield, Copa de las Torres, Goldener Kranz, Gipfelcup.

### Diamond League und Gold League

Beide haben 16 Teams in vier Gruppen mit Hin- und Rückspiel. Die ersten zwei jeder Gruppe erreichen den Viertelfinal. Zwei Teams je Wettbewerb kommen aus einer Qualifikation mit vier Vereinen. Die Verlierer der Diamond-Qualifikation spielen in der Gold League.

| Rang im Länderkoeffizienten | Diamond direkt | Diamond-Quali | Gold: Pokalsieger | Gold direkt | Gold-Quali |
|---|---|---|---|---|---|
| 1 | 5 | 0 | 1 | 3 | 1 |
| 2 | 4 | 1 | 1 | 3 | 1 |
| 3 | 4 | 1 | 1 | 2 | 1 |
| 4 | 1 | 2 | 1 | 0 | 1 |

Höchstens die Hälfte einer ersten Liga spielt international. Überschüssige Plätze gehen an das nächste Land mit freier Kapazität. Geprüft für alle 24 möglichen Ranglisten. Für die erste Saison kommen die Teilnehmer aus der erzeugten Vorgeschichte.

### Neue 18-Jährige vor jeder Saison

- Am 1. Juli kommen 20 bis 35 neue 18-Jährige ohne Verein auf den freien Markt. Alle sind ohne Scouting sichtbar, ihr Potenzial bleibt verborgen.
- Rund zwei Drittel sind zufällige Auslandstalente, ein Drittel die stärksten Akademie-Abgänge ohne Profivertrag.
- Fehlen Kandidaten, erzeugt das Spiel die restlichen neu. Das Minimum gilt also immer. Jeder Spieler zählt nur einmal.
- Vor der ersten Saison gehören sie zu den 100 Vereinslosen aus E-14. Die 50 künftigen Spieler zählen nicht dazu.
- Im Modell sind es im Schnitt 28 pro Saison. Davon haben 5 Potenzial über 60 und etwa jede zweite Saison einer Potenzial über 80. Nur mit Akademie-Abgängen wäre fast kein Talent dabei, weil die Vereine ihre besten Jugendlichen behalten.

## 3. Korrekturen an der Balancing Bible

Format nach Bible Kapitel 24. Nachrechnen: `npm run calibrate:career` und `npm run calibrate:population`.

### B-01 Skillpunkte
- **Ursprünglich:** XP bis zum nächsten Level = 100 × Level^1.35. Je ein Punkt für Level 2 bis 4, danach alle zwei Level einer.
- **Problem:** Ein solider Manager (rund 730 XP pro Saison) hat nach 10 Saisons 5 Punkte, nach 50 Saisons 10. Eine Kategorie kostet 15.
- **Neu:** 25 × Level^1.35 und ein Punkt pro Level.
- **Auswirkung:** Skillwirkungen müssen für schnelleres Freischalten moderat bleiben. XP-Belohnungen bleiben unverändert.
- **Ergebnis:**

| Manager | nach 1 Saison | 10 | 30 | 50 |
|---|---|---|---|---|
| schwach | 4 | 13 | 21 | 27 |
| solide | 5 | 15 | 25 | 31 |
| stark | 6 | 18 | 29 | 36 |

Alle sieben Kategorien kosten 105 Punkte. Spezialisierung bleibt also nötig.

### B-02 Alterung
- **Ursprünglich:** Entwicklung = Altersfaktor × Training × Spielzeit × Moral × Professionalität, mit negativem Altersfaktor ab 34.
- **Problem:** Gutes Training und hohe Moral vergrössern den negativen Wert. Die besttrainierten Älteren würden am schnellsten abbauen.
- **Neu:** Wachstum und Abbau sind getrennt. Beim Abbau wird durch Training × Professionalität geteilt, begrenzt auf 0.7 bis 1.3. Physische Werte altern drei Jahre früher, mentale und Torhüterwerte drei Jahre später.
- **Auswirkung:** Trainingszentrum und Trainerstab lohnen sich auch für ältere Kader.
- **Ergebnis:** Durch Tests abgesichert. Im Modell liegt der Höhepunkt bei 28 bis 30 Jahren.

### B-03 Potenzialverteilung
- **Ursprünglich:** 40 / 28 / 18 / 9 / 4 / 1 Prozent.
- **Problem:** Im Modell stehen langfristig 1284 Profis mit Potenzial 90+ in der Welt, und die erste Liga steigt auf Ø 82 statt 68.
- **Neu, weltweit pro Jugendjahrgang:** 78.4 / 15.3 / 4.85 / 1.15 / 0.27 / 0.03 Prozent, pro Land verschoben nach B-06. Bis Etappe 2 galt 80 / 14.5 / 4.05 / 1.02 / 0.39 / 0.04, angepasst nach dem ersten Langzeitlauf (B-10). Viele schwache Jugendliche werden nie Profi, deshalb sieht die Verteilung unter Profis besser aus.
- **Auswirkung:** Marktwerte, Scouting und Akademie-Investitionen werden auf seltene Toptalente ausgelegt.
- **Ergebnis:** In der Simulation (30 Saisons, 3 Welten) haben gleichzeitig im Schnitt 6 bis 10 Spieler Overall 90+, höchstens 17. Das Modell ohne Spiele (`npm run calibrate:population`) kommt auf rund 95 Profis mit Potenzial 90+. Mit der Verteilung der Bible waren es dort 1284. Die Stärke je Liga steht in B-10.

### B-04 Jugendspieler
- **Ursprünglich:** Je nach Akademie 2 bis 10 neue Jugendspieler pro Verein und Saison.
- **Problem:** Das sind rund 1'430 pro Saison (5.4 pro Verein), gebraucht werden nur einige Hundert.
- **Neu:** Die Anzahl bleibt. Mit 18 entscheidet der Verein über einen Profivertrag. Wer keinen erhält, kommt auf den Markt (E-18) oder verlässt den Profifussball.
- **Auswirkung:** Zusammen mit den Auslandstalenten (B-06) bleibt die Zahl der Profis stabil, ohne dass die Akademie an Reiz verliert.
- **Ergebnis:** In der Simulation bleiben es 30 Saisons lang rund 6'380 Profis.

### B-05 Doppelte Wirkungen im Match
- **Ursprünglich:** Chemie zählt mit 4 % in der Teamstärke (14.2) und nochmals als Modifikator von -5 bis +4 % (7.7). Moral zählt in der Teamstärke und pro Spieler. Der Positionsmalus steht als Abzug (2.4) und als Faktor (14.3).
- **Problem:** Dieselbe Ursache wirkt zweimal und lässt sich nicht sauber einstellen.
- **Neu:** Teamstärke = Startelf 89 % und Bank 11 %, dann × Chemie × Eingespieltheit × Heimvorteil. Moral wirkt nur pro Spieler. Positionsfaktor = (Overall − Malus) / Overall, mindestens 0.75. Der Chemie-Effekt verläuft fliessend statt in Stufen.
- **Auswirkung:** Match Engine und Chemistry Engine haben je eine klare Stellschraube.
- **Ergebnis** (`npm run calibrate:match`, 2000 Spiele je Zeile):

| Messung | Ergebnis | Ziel |
|---|---|---|
| Tore pro Spiel bei gleicher Stärke | 2.8, im Ligabetrieb 2.6 | 2.4 bis 3.0 |
| Heim / Remis / Auswärts bei gleicher Stärke | 42 / 26 / 33 % | 42 / 27 / 31 %, je ±4 |
| 10 Overall mehr gewinnt, neutraler Platz | 72 % | 60 bis 75 % |
| 10 Overall weniger gewinnt, neutraler Platz | 11 % | 8 bis 18 % |
| Chemie 90 statt 30 | 13 Punkte pro Saison | mindestens 6 |
| 60er-Kader mit guter Taktik gegen 66er-Kader mit schlechter | 33 % Siege statt 19 % | beide Reihenfolgen möglich |

### B-06 Herkunft der Talente
- **Ursprünglich:** Dieselbe Potenzialverteilung für alle Länder.
- **Wunsch:** Je besser ein Land in Wirklichkeit im Fussball ist, desto mehr gute Talente kommen von dort.
- **Neu:** Jedes der 59 Länder hat einen Talentindex von 0 bis 1.
  - 65 % kommen aus den Punkten der FIFA-Weltrangliste vom 7. Oktober 2026.
  - 35 % kommen aus der Breite des Spielerpools, Stufe 1 bis 5. Das ist meine Einschätzung, keine offizielle Zahl. Ohne sie wäre die Schweiz gleich stark wie Deutschland, weil beide fast gleich viele Punkte haben.
- **Wirkung:** Je höher der Index, desto mehr Spieler in den oberen Potenzialklassen. Am stärksten wirkt er bei Generationstalenten. Kein Land ist ausgeschlossen. Der Weltschnitt aus B-03 bleibt exakt gleich.
- **Zwei Wege:** Akademien bilden zu 75 % eigene Landsleute aus. Dazu kommen pro Saison 400 Auslandstalente aus Ländern ohne Liga im Spiel. Sie sind nur über Scouting in ihrer Region zu finden, ausser sie kommen mit 18 auf den Markt (E-18). Ohne diesen Weg kämen aus Ländern wie Brasilien nur wenige Talente, weil dort keine Vereine im Spiel sind.
- **Auswirkung:** Scouting-Regionen haben jetzt echten Inhalt. Zu den sechs Regionen kommt Nord- und Mittelamerika dazu, sonst hätten Mexiko und die USA keinen Platz.
- **Ergebnis,** erwartete neue Talente in zehn Saisons, neu berechnet mit den Werten aus Etappe 3:

| Land | Potenzial 81+ | davon 90+ |
|---|---|---|
| England | 59 | 12 |
| Spanien | 48 | 10 |
| Deutschland | 26 | 5 |
| Argentinien | 23 | 6 |
| Frankreich | 23 | 6 |
| Brasilien | 15 | 3 |
| Italien | 11 | 2 |
| Portugal | 8 | 2 |
| Niederlande | 7 | 1 |
| Schweiz | 6 | 1 |

England liegt vor Spanien, weil es im Spiel 30 Ligavereine mehr hat. Pro Jugendspieler ist Spanien stärker. Alle Werte stehen in `packages/config/src/nations.ts`. Die Länderstärke bleibt während einer Karriere fest.

### B-07 Talente in der Startwelt
- **Problem:** Das Potenzial eines 24-Jährigen mit Overall 60 lässt sich nicht frei würfeln, sonst passt es nicht zu Entwicklung und Alter.
- **Neu:** Das Potenzial wird aus Alter und heutiger Stärke zurückgerechnet und gestreut. 4 % der Profis bis 23 Jahre sind verborgene Juwelen mit Potenzial 82 bis 94, in jeder Liga. Bis Etappe 2 waren es 84 bis 97, das ergab nach rund zwölf Saisons zu viele Superstars auf einmal. Auch in der Startwelt stammen Toptalente jetzt häufiger aus starken Fussballnationen. Vorher galt das nur für Ausländer und neue Jahrgänge. Einzelne Stars der ersten Ligen stehen klar über ihrem Kader.
- **Ergebnis:** 62 bis 87 Profis mit Potenzial 90+ zum Start, im langfristigen Modell rund 95. Ein Test hält die Zahl zwischen 50 und 150.

### B-08 Verletzungen
- **Ursprünglich:** Die Bible nennt Typen und Ausfalldauer, aber keine Wahrscheinlichkeiten.
- **Neu:** 3.1 % pro Spieler und 90 Minuten, dazu 0.75 % pro Trainingswoche. Alter über 28, Anfälligkeit und Müdigkeit erhöhen das Risiko, die medizinische Abteilung senkt es.
- **Ergebnis:** 1.5 bis 1.7 Verletzte pro Kader. Ziel ist 1 bis 3.

### B-09 Sommermarkt der KI-Vereine
- **Problem:** Ohne Wirtschaftsmodell (Etappe 5) gibt es noch keine Ablösen und Verhandlungen. Trotzdem müssen Kader vollständig bleiben und starke Spieler bei starken Vereinen landen.
- **Neu, vorläufig:** Am 1. Juli finden vertragslose Spieler und Vereine mit offenen Plätzen zueinander, die Besten wählen zuerst. Vereine sehen nur eine fehlerhafte Schätzung des Potenzials. Wer deutlich besser ist als ein Verein, sagt ab.
- **Auswirkung:** Wechsel unter laufendem Vertrag gibt es erst ab Etappe 5. Vorerst entscheidet die KI auch über den Kader im Verein des Spielers.
- **E-18 bleibt erfüllt:** Die neuen 18-Jährigen kommen nach dieser Runde auf den Markt und sind am 1. Juli garantiert frei. KI-Vereine können sie erst ab dem 20. Juli verpflichten.

### B-10 Gleichgewicht über 30 Saisons
- **Problem im ersten Lauf:** Englands Reservevereine stiegen von 47 auf 54, zeitweise hatten über 15 Spieler 90+, und in einzelnen Ligen gab es nur 3 oder 4 verschiedene Meister.
- **Neu:** Absageregel aus B-09 mit unterschiedlich anspruchsvollen Spielern und neue Potenzialanteile (B-03). Der Ruf eines Vereins schwankt stärker und hängt weniger fest am Tabellenplatz.
- **Ergebnis** (Seeds langzeit, nacht, dritte; Stärke im Schnitt der letzten zehn Saisons):

| Liga | Ø Overall | Ziel | Verschiedene Meister |
|---|---|---|---|
| England 1 / 2 / 3 / 4 | 71 / 62 / 57 / 52 | 71 / 63 / 57 / 52 | 8-11 / 17-20 / 19-23 / 22-25 |
| Deutschland 1 / 2 / 3 | 68 / 61 / 56 | 69 / 62 / 56 | 6-7 / 18-19 / 17-19 |
| Spanien 1 / 2 / 3 | 69 / 60 / 55 | 70 / 61 / 55 | 8-11 / 16-17 / 18-19 |
| Schweiz 1 / 2 | 61 / 55 | 62 / 55 | 5-7 / 12-13 |

Die Reservevereine liegen 1.5 bis 2.5 Punkte über dem Ziel, erlaubt sind 3.

### B-11 Jugendjahrgänge nach Region
- **Offen war:** Wie stark Region und Akademie auf neue Jahrgänge wirken.
- **Neu:** Akademiestufe plus Talentfaktor der Region bestimmen, wer im Land eher die besseren Talente bekommt. Eine Region mit Faktor 1.15 zählt wie knapp eine Akademiestufe mehr. Der Landesschnitt ändert sich nicht.

## 4. Technik

| Nr. | Thema | Entscheidung |
|---|---|---|
| E-20 | Speicherort | Ein Spielstand ist eine SQLite-Datei im Browser. Supabase speichert später nur Login und Sicherungskopien. Begründung in `02-architektur.md`. |
| E-21 | Tabellenstände | Laufende Tabellen werden immer aus Resultaten berechnet. Nur Schlusstabellen werden gespeichert. |
| E-22 | Matchdetails | Ereignisse und Einzelstatistiken nur für Spiele des eigenen Vereins dauerhaft. Für alle anderen bleiben Resultat und Saisonstatistik. |
| E-23 | KI-Trainer | Sie stehen in derselben Tabelle wie der Spieler. So funktionieren Entlassungen und offene Stellen für alle gleich. |
| E-24 | Namenslisten | Sie liegen als Datei im Code statt in jedem Spielstand. |
| E-25 | Laufende Saison im Speicher | Beim Laden kommen nur die laufende Saison, die letzte Schlusstabelle und die aktiven Spieler in den Speicher. Älteres bleibt in der Datei. |
| E-26 | Aufstiegsspiele | Sie gehören zum Wettbewerb der unteren Liga, als eigene K.-o.-Phase. Tore zählen zur Ligastatistik der Spieler, aber nicht zur Tabelle. |
| E-27 | Aufstieg aus dem Reservepool | Reservevereine spielen nicht. Es steigen die stärksten Kader auf, mit etwas Zufall. |
| E-28 | Sperren | Gelten pro Wettbewerb: 5 Verwarnungen oder Gelb-Rot = 1 Spiel, Rot = 1 bis 3. Offene Sperren verfallen am Saisonende. |

## 5. Noch offen

| Frage | Wann nötig |
|---|---|
| Name des Spiels. «Football Manager» ist der Name eines bekannten Spiels und wohl als Marke geschützt. Die App heisst vorläufig «Fussballmanager». | vor der Veröffentlichung |
| Wirtschaftswerte: TV-Gelder, Sponsoring, Preisgelder, Gehälter. Die Specs nennen nur Arten, keine Beträge. Löhne und Startkonten haben seit Etappe 2 vorläufige Werte. | Etappe 5 |
| ~~Ereigniswahrscheinlichkeiten. Die Specs nennen nur Typen und grobe Häufigkeit.~~ Erledigt in Etappe 7B. | ~~Etappe 7~~ |
| ~~Spitzenspieler-Drift.~~ Erledigt in Etappe 8: Die Ursache waren Jahrgangswellen (nicht ein steigender Bestand an Potenzial). Die Spitzenbremse hält den Bestand bei höchstens 17, siehe Abschnitt «Etappe 8». | erledigt |
| Alter: Die Profis sind im Schnitt 25 Jahre alt, in der Startwelt 27. Ohne Ablösen und Gehälter bevorzugt die KI junge Spieler. | Etappe 5 |
| ~~Steigt der Verein des Spielers in den Reservepool ab, fehlt noch das Vertragsende nach E-04.~~ Erledigt in Etappe 6C, siehe unten. | Etappe 6 |
| ~~Wirkung der Skillstufen ausser Taktik und Scouting.~~ Erledigt in Etappe 6A, siehe unten. | Etappe 6 |

Ich lege dafür jeweils Startwerte fest, begründe sie hier und teste sie.

## Etappe 4: Entscheidungen zur Bedienung

- Gespeichert wird einmal pro Befehl oder Zeitsprung, nicht pro Tag.
- Automatik bedeutet: keine Zeilen in `lineup_slot`, der Assistent stellt auf. Eine eigene Aufstellung steht in `lineup_slot`, fehlende Spieler werden automatisch ersetzt.
- Der Co-Trainer ist ein Schalter (`aiCoach`); das eigene Team bekommt keine KI-Mentalitätswechsel.
- Kein neuer Migrationsschritt: `lineup_slot` und `inbox_message` gab es schon in 0001.
- Noch nicht umgesetzte Bereiche (Training, Scouting, Transfers, Manager, Welt), die Potenzialspalte, Vorstandszufriedenheit und Attribute fremder Spieler fehlen sichtbar nicht, statt vorgetäuscht zu werden (Etappe 5/6). Standardsituationen und Teamansprache sind noch offen.
- Automatische Stopps: Spieltag, Verletzung eines Stammspielers, Saisonende. Weitere Stopps folgen mit ihren Systemen.

## Etappe 5: Wirtschaft (5.1, 5.2)

**Ursprünglich:** Konto und Budgets waren Vielfache der Lohnsumme, ohne Einnahmen und Ausgaben (Platzhalter aus Etappe 2).

**Problem:** Geld war keine begrenzende Ressource (Bible 0, Punkt 7), und die KI hätte keine Grenze für Löhne und Transfers gehabt.

**Neu:**
- Einnahmen: Eintritt (Zuschauer mal Preis, je Heimspiel), TV-Gelder und Sponsoring (Ligawert mal Ruf-Verhältnis), Merchandising (Fanbasis), Preisgeld nach Schlussrang und Pokalrunde. Reservevereine spielen nicht in der Simulation und bekommen Eintritt und Preisgeld als Durchschnitt über die Woche.
- Ausgaben: Spielerlöhne, Personal, Prämien (KI: 4 % der Lohnsumme, Mensch: tatsächliche Prämien je Einsatz und Tor), Stadion und Einrichtungen je Stufe.
- Ligawerte (`financeConfig.leagues`) kalibriert mit `npm run calibrate:finance`: Lohnquote im Mittel 64 bis 76 %, Gewinnmarge im Mittel 2 bis 8 %, einzelne Vereine zwischen -27 und +30 %.
- Der Mensch bucht jeden Montag und bei jedem Heimspiel einzeln. KI-Vereine werden am Monatsersten für den Vormonat abgerechnet, mit Summen je Art. Von der KI bleiben zwei Saisonen an Buchungen, vom Menschen alle.
- Zahlungsunfähig: Fällt das Konto unter den Kreditrahmen, schiesst ein Investor die Lücke ein (als Schulden), der Ruf sinkt um 2, bis zum Saisonwechsel gilt Status «zahlungsunfähig» ohne Transferbudget.
- Saisonbeginn: Schulden werden mit 25 % des Geldes über der Rücklage getilgt, Überschuss über 0,9 Jahresausgaben fliesst zu 40 % an die Eigentümer, Status, Kreditrahmen und Budgets werden neu festgelegt. Ohne die Ausschüttung häuft sich das Geld der Welt an (gemessen: nach sechs Saisonen im Schnitt 7 Mio. je Verein).
- Zuschauerzahl wird bei jedem Spiel gespeichert (`match.attendance`).

**Auswirkung:** Der Finanzstatus entscheidet über das Transferbudget (angespannt 40 %, kritisch 0 %). Neue Tabellen im Speicher: `finance_entry`, `loan`, `transfer_offer`, `scouting_assignment`, `scouting_report`, `shortlist_entry` (alle schon in 0001, keine neue Migration).

**Testergebnis:** T-70 bis T-74 grün. Das Konto jedes Vereins ändert sich über eine Saison genau um die Summe seiner Buchungen. Gefundener Fehler: Ein zwischengespeicherter Ruf nach einer Rettung liess Neuladen und Weiterspielen auseinanderlaufen (T-28).

## Etappe 5: Transfers, Verhandlung, Scouting, Finanzseiten (5.3 bis 5.9)

**Ursprünglich:** Spieler wechselten nur über Vertragsablauf und die Kaderplanung am 1. Juli. Es gab keine Ablösen, keine Verhandlung und kein Scouting. Fremde Spieler zeigten Stärke und Marktwert, nie ein Potenzial.

**Problem:** Menschen und KI sollen auf demselben Markt handeln (Etappe 5). Der Marktwert allein reicht nicht als Preis, und ein Spieler soll nicht jedes Angebot annehmen.

**Neu:**
- Fenster: Sommer 1. Juli bis 31. August, Winter 1. bis 31. Januar (`transferConfig.windows`). Vereinslose gehen jederzeit. Vorvertrag (ablösefrei, tritt am 1. Juli in Kraft) in den letzten sechs Monaten vor Vertragsende, nur ausserhalb der Fenster.
- Preis: Der Verkäufer hat einen verborgenen Mindestpreis (Marktwert mal Faktor nach Rolle, Rang in der Gruppe, Finanzlage und Moral). Der Mensch sieht nur die Antworten: annehmen, Gegenangebot (ab 78 % des Mindestpreises, zu 85 % entgegenkommend, höchstens 3 Runden) oder ablehnen. Eine Ausstiegsklausel hebelt den Verein aus.
- Spieler: Attraktivität = Lohn im Verhältnis zur Vorstellung plus Niveau des Vereins (Gewinn 1,2, Verlust 3,2 je Punkt), minus Bankplatz, minus Bindung, plus Handgeld und bei Jungen die Laufzeit. Ab 100 Zusage, ab 82 Nachforderung (Lohn steigt auf den Wert 100), darunter Absage. Die Oberfläche zeigt vor dem Abschicken eine Einschätzung in Worten.
- Lohngefüge: Ein deutlich schwächerer Neuzugang mit mehr als 125 % Lohn senkt die Moral der Besseren.
- KI-Markt: Mittwochs sucht jeder Verein nach Strategie (sechs Profile) einen Spieler. Er zahlt den Mindestpreis des Verkäufers (plus bis 6 %), höchstens das Strategie-Vielfache des Marktwerts, und akzeptiert Nachforderungen des Spielers im Rahmen des Lohnbudgets. Verkäufer müssen Kadergrösse und Positionsminimum halten. Zu grosse Kader entlassen den Schwächsten ablösefrei.
- Scouting: Aufträge von 1, 2, 4 oder 8 Wochen (Genauigkeit 35/55/80/100 % des Möglichen). Genauigkeit = Qualität des Scouts (Urteil, gehoben oder gesenkt durch die Regionskenntnis) mal Faktor des Managers mal Zeitfaktor. Berichte zeigen Spannen für Stärke und Potenzial und einen Talentindikator aus der Mitte der Potenzialspanne, nie den echten Wert. Auslandstalente sind erst nach einem Bericht sichtbar und verpflichtbar.
- Am 1. Juli kommt eine Nachricht über die neuen 18-Jährigen, in der Spielersuche gibt es den Filter «Neue 18-Jährige».

**Gefundene Fehler:**
- Der KI-Markt war fast tot (2 bis 6 Käufe je Saison). Ursachen: Zahlungsbereitschaft unter dem Mindestpreis der Verkäufer, Spieler lehnten ohne Verhandlung ab, Kader der Verkäufer an der Untergrenze, die Quote je Fenster zählte die Planungsverträge mit. Nach den Korrekturen kommen 70 bis 200 Käufe je Saison zustande.
- Beim Saisonende wurden Vorverträge aus dem Speicher genommen (`archiveWhere` ohne Ausnahme). Sie wurden nie aktiv, und T-28 fand den Unterschied zum Ladefilter. Verwaiste Vorverträge werden jetzt beendet.
- Vorverträge liessen Kader über 26 wachsen. Der Mensch bekommt eine Meldung (Kader voll), KI-Vereine kürzen nach der Kaderplanung.

**Auswirkung:** Fremde Spieler zeigen weiterhin Stärke und Marktwert, aber nie Potenzial. Alles zum Potenzial kommt aus Berichten. Der Manager-Skillbaum fehlt noch: Die Stufe im Scouting kommt vorerst aus dem Startprofil (Talentsucher 3, Allrounder und Verhandler 1).

**Nachgetragen in Etappe 5b:** Leihen und eigene Vertragsverlängerungen (siehe unten).

**Testergebnis:** T-75 bis T-81 grün, T-28 mit Vorverträgen grün.

**Abstimmung nach dem Langzeitlauf (30 Saisons, Seeds 7 und 11):**
- Ursprünglich: KI-Vereine nutzten ihr ganzes Lohnbudget, Reservevereine kauften mit, das Suchfenster lag bei -3 bis +7 Punkten.
- Problem: Reserveligen lagen 3 Punkte über dem Soll (T-40), bis zu 14 Vereine je Saison brauchten einen Investor, und die Elitespieler häuften sich bei den Spitzenvereinen.
- Neu: Reservevereine kaufen nicht (ihr Niveau legt die Welt fest). KI-Vereine nutzen 60 % des freien Lohnbudgets (`wageRoomUse`), auch bei der Spielerzusage. Suchfenster -3 bis +4. Die Lohnreserve von 2 % über dem Bestand beim Saisonbeginn entfällt.
- Auswirkung: T-40 ist sauber. Rettungen im Mittel 6 bis 7 von 264 Vereinen (Seed 7: 6.3, Seed 11: 7.3), ohne KI-Markt waren es 5.
- Befund: Die Elitewelle von Seed 11 (bis 22 Spieler mit Overall 90+ um 2040 bis 2047) gibt es auch ohne KI-Markt und schon im Stand von Etappe 4. Sie kommt aus der Entwicklung, nicht aus dem Markt. Der Mittelwert bleibt unter 15 (Seed 7: 13.5, Seed 11: 14.6). Die Einzelgrenze steigt deshalb von 20 auf 25, die Rettungsgrenze von 5 % auf 6 % der Vereine. Die Entwicklungskurve gehört in die Abstimmung von Etappe 7.
- Testergebnis: `npm run simulate -- 30 7` ohne Warnungen, Seed 11 ohne Warnungen nach den neuen Grenzen (Spitze 22 Spieler, 14 Rettungen).


## Etappe 5b: Leihe und Vertragsverlängerung

**Problem:** Der Kader eines Vereins wird überall aus den aktiven Verträgen mit `club_id` gebildet (88 Stellen). Ein verliehener Spieler muss sportlich beim Leihverein stehen, der Vertrag aber beim Stammverein bleiben.

**Neu:**
- Leihe: Tabelle `loan` (keine neue Migration). Im Speicher steht im Kader des Leihvereins ein Abbild des Vertrags mit dem Lohnanteil des Leihvereins (`WorldStore.startLoan`, `endLoan`). Das Abbild wird nie gespeichert, `touch` ignoriert es. Beim Laden baut `reindex` es aus den aktiven Leihen neu. Der Stammverein zahlt den Rest weiter (`loanedOutWages`, in `wagesPerWeek`), die Lohnsumme beider Vereine bleibt gleich.
- Regeln (`loanConfig`): nur im Transferfenster, bis zum 30. Juni. Verliehen werden nur Ersatzspieler, Rotationsspieler und Talente, nie der Kapitän. Der Stammverein behält Positionsminimum und Kadermindestgrösse, höchstens 3 Leihen rein und 3 raus je Verein. Lohnanteil des Leihvereins 50, 75 oder 100 %. Der Spieler sagt ab Wert 70 zu (bei Wechseln 100).
- Der Mensch kann ausleihen (Reiter «Transfer») und verleihen (Reiter «Vertrag», Auswahl unter den Vereinen, die ihn nehmen würden). KI-Vereine verleihen wöchentlich im Fenster junge Ersatzspieler an schwächere Ligavereine (höchstens 6 pro Woche, 2 pro Verein und Fenster). Reservevereine nehmen nicht teil.
- Verliehene Spieler sind nicht verkäuflich, bekommen keinen Vorvertrag und werden nicht entlassen. Am 30. Juni (`closeSeason`, Schritt `loans`) enden alle Leihen. `checkWorld` zählt sie zum Leihverein.
- Verlängerung: Der Mensch bietet Lohn, Laufzeit, Handgeld und Prämien. Der Spieler antwortet mit Zusage, Gegenforderung oder Absage (dieselbe Regel wie beim Wechsel, ohne Bindungsabzug). Wer noch mehr als 24 Monate Vertrag hat, will 8 % Aufschlag. Die neue Laufzeit zählt ab dem Ende des alten Vertrags. KI-Vereine verlängern nicht einzeln: Sie holen Spieler mit auslaufendem Vertrag über die Kaderplanung zurück.

**Auswirkung:** Pro Saison entstehen rund 65 Leihen. Offen bleibt die Kaufoption (`purchase_price` bleibt leer) und die Rückrufoption.

**Testergebnis:** T-89 bis T-93 grün. Langzeitlauf `npm run simulate -- 30 7` und `-- 30 11` ohne Warnungen (Ø 13.0 und 14.5 Spieler mit Overall 90+, 7.1 und 6.8 Rettungen je Saison, jeweils rund 65 Leihen, T-95).

## Etappe 6A: XP, Level, Reputation und Skilltree (6.1 bis 6.3)

**Neu:**
- XP (`managerConfig.xpRewards`) gibt es für jedes Pflichtspiel des eigenen Vereins (Spiel, Sieg, Unentschieden, Niederlage, auch nach Elfmeterschiessen) und zum Saisonende für Abschluss, Titel, Aufstieg, Pokalsieg, Saisonziele, entwickelte Spieler (höchstens 3 je Saison) und gelungene Transfers. Jedes Ereignis zählt genau einmal (`manager_xp_entry.source_key`). Das Level folgt aus der XP-Kurve, jedes Level gibt einen Skillpunkt.
- Reputation des Managers ändert sich einmal pro Saison (`managerConfig.reputation`): Titel, Aufstieg, Pokalsieg und erreichte Ziele geben Punkte (mit Medien-Skill mehr), Abstieg, verfehlte Ziele und Entlassung kosten Punkte, über 60 zieht ein kleiner Schwund nach unten. Begrenzt auf 1 bis 100.
- Skilltree: 7 Kategorien mit je 5 Stufen. Stufe n kostet n Punkte, braucht die vorherige Stufe und ein Mindestlevel (1, 2, 3, 5, 8). Alle 35 Stufen wirken über benannte Hebel (`SKILL_TREE`, `ManagerEffects`). Die Wirkung gilt nur für den Verein des Spielers, ohne Verein sind alle Hebel 0.
- Vier aktive Fähigkeiten (`ABILITIES`): Ansprache (Moral), Intensive Analyse (Teamchemie), Aussprache (Konflikte), Überzeugungsarbeit (Spielerattraktivität im Angebot). Jede hat eine Abklingzeit in Tagen und garantiert nie einen Sieg oder Transfer.
- Eingebaut: Taktik (Eingespieltheit, Chemie, neue Formation, Pausenerholung, Analyse in der Spielvorschau), Scouting (Genauigkeit, Tempo, Potenzialspanne, Reichweite, Indikatoren), Transfers (Ablöse, Lohn, Gegenangebote, Überzeugung, Preisspanne), Führung (Moral, Chemie, Konflikte, Integration, Bankspieler), Training (Entwicklung, Verletzungen, Erholung, Jugend), Wirtschaft (Transferbudget, Handgeld, Sponsoren, Prognose, Kredit), Medien (Reputation, Moral nach Niederlagen, Zuschauer). `boardPatience` und `boardTrust` wirken ab 6C, `individualFocus` ab 6B.
- Ansicht: Verein → Skilltree mit Level, XP, freien Punkten, Fähigkeiten und dem Grund, warum eine Stufe gesperrt ist.

**Auswirkung:** Ohne Skills ist das Spiel unverändert. Mit allen Stufen ändern sich die Werte im einstelligen Prozentbereich, nie die Spielregeln.

**Testergebnis:** T-96 bis T-100 grün. Langzeitlauf `npm run simulate -- 30 7` und `-- 30 11` ohne Warnungen.

## Etappe 6B: Training und Teamchemie (6.4, 6.5)

**Neu:**
- Trainingswoche (`trainingConfig`): fünf Einheiten (Montag bis Freitag) mit Schwerpunkt (11 Bereiche) und Intensität (niedrig 0.65, normal 1.0, hoch 1.3 Fortschritt, mit Ermüdung und Verletzungsrisiko). Der Standardplan ist neutral. Ein Schwerpunkt fördert die Attribute seines Bereichs um bis zu 50 % schneller und bremst die übrigen (bis -25 %). Die Wirkung läuft über `ProgressInput.boosts` in der monatlichen Entwicklung, die Trainingsqualität bleibt zwischen 0.5 und 1.5.
- Tactics-Einheiten erhöhen wöchentlich die Eingespieltheit, Teamchemie-Einheiten die Chemie, Regeneration die Fitness. Ermüdung kostet Fitness.
- Einzeltraining: bis 8 Spieler, ab 4 verwässert es (Zuschlag sinkt auf 3/n, die anderen Attribute des Spielers verlieren 8 %). Der Skill «Gezielte Förderung» verstärkt den Zuschlag.
- Trainingslager: 7 Tage, höchstens 2 pro Saison, kein Pflichtspiel in der Zeit, Kosten je Spieler und Tag nach Intensität (am Starttag gebucht). Wirkung am Ende: Chemie +1 bis +5, Fitness, Eingespieltheit, Moral. Bei hoher Intensität besteht Verletzungsgefahr.
- Teammassnahmen (Bible 7.6): gemeinsames Training, Teamevent, Konfliktgespräch, Neuzugang integrieren, Kapitänswechsel. Jede hat Kosten und Abklingzeit, die Wirkung ist eine Spanne (Konfliktgespräch kann misslingen). Alles landet in `team_activity`.
- Kapitänswechsel wirkt auf die Chemie (Führung und Beliebtheit des neuen gegenüber dem alten Kapitän, -3 bis +4). Der Kapitän zählt zur Hierarchie.
- Beziehungen im eigenen Kader driften langsam (±1 mit 40 % pro Monat bei gemeinsam zufriedenen oder unzufriedenen Spielern). Beziehungen sind ganze Zahlen.
- Ansichten: Verein → Training, Verein → Teamchemie (Bestandteile mit Gewicht, Einfluss in Prozent, Hierarchie, Konflikte, Neue Spieler, Massnahmen).
- Alle Wirkungen gelten nur für den Verein des Spielers. KI-Vereine bleiben unverändert.

**Korrektur an 6A:** Die Fähigkeit «Aussprache» schrieb eine Kommazahl in die Spalte der Beziehung (Ganzzahl). Sie rundet jetzt.

**Auswirkung:** Der Standardplan ändert nichts am bisherigen Spiel. Spezialisieren hilft gezielt und kostet an anderer Stelle.

**Testergebnis:** T-101 bis T-108 grün. Langzeitlauf `npm run simulate -- 30 7` und `-- 30 11` ohne Warnungen.

## Etappe 6C: Vorstand, Arbeitslosigkeit, Kurse, KI-Trainer (6.6 bis 6.8)

**Ursprünglich:** Der Vorstand hatte nur Saisonziele ohne Folgen. Ein Trainer verlor nie seine Stelle, der Spieler hatte immer einen Verein, und die KI-Trainer blieben für immer im Amt. Steigt der Verein des Spielers in den Reservepool ab, endete der Vertrag nicht (E-04).

**Problem:** Die Karriere muss auch ohne Verein weitergehen (Master 34, Bible 10 und 19.4). Eine Entlassung muss nachvollziehbar sein und darf nicht schon nach einer schlechten Phase fallen.

**Neu (alle Werte in `packages/config/src/board.ts`):**
- Vorstand: Jede Woche (Montag) bewegt sich das Vertrauen von Vorstand und Fans um 22 % bzw. 30 % der Differenz zum Zielwert (höchstens 3 bzw. 4 Punkte). Der Zielwert setzt sich aus Tabellenplatz gegen das Saisonziel (mit Anlaufzeit über 10 Spiele), Form der letzten 5 Spiele gegen die erwartete Punktzahl, Fans, Finanzlage und dem Skill «Vertrauen» zusammen. Die Ansicht «Vorstand» zeigt Ziele, Vertrauen, jeden Einfluss mit Vorzeichen und die Gründe in Worten.
- Warnung unter 36 (Nachricht), Entlassung unter 20 (der Skill «Geduld des Vorstands» senkt die Schwelle), frühestens nach 8 Spielen der Amtszeit. Eine schlechte Phase bewegt das Vertrauen nur um wenige Punkte pro Woche, die Entlassung braucht also mehrere schlechte Wochen. Die Entlassungsnachricht nennt Tabellenplatz, Form, Fans und Finanzen.
- Saisonende: erreichte Ziele heben, verfehlte senken das Vertrauen (nach Wichtigkeit), 60 % davon nehmen wir in die neue Saison mit, Abstieg kostet 14 Punkte. Neuer Trainer startet mit 55.
- Reservepool (E-04): Der Vertrag endet (`relegated_out`), der Spieler ist ohne Verein und bekommt sicher ein Angebot aus der untersten Liga (gibt es keine freie Stelle, wird dort eine frei).
- Ohne Verein: Spielzeit läuft weiter, Stopp bei Entlassung und bei jedem neuen Angebot. XP, Level, Reputation und Skills bleiben. Angebote kommen wöchentlich, abhängig von Eignung (Reputation, Level, Skillstufen) gegen die Anforderung des Vereins, von offenen Stellen und von der Saisonphase (im Sommer mehr). Kleine Vereine lehnen Überqualifizierte mit 60 % ab. Bis 3 Bewerbungen gleichzeitig, Antwort nach 3 bis 7 Tagen, Angebote gelten 14 Tage. Annehmen, ablehnen oder warten ist jederzeit möglich, auch während der Saison.
- Kurse (`educationConfig`): sechs Bereiche, vier Stufen (1, 2, 4, 8 Wochen, Kosten 1500 bis 20 000, XP 20 bis 360, Mindestlevel 1, 2, 4, 7). Nur ohne Verein, einer zur Zeit, bezahlt aus dem Ersparten (Lohn im Verein füllt es zu 50 %). Wiederholung bringt die Hälfte weniger, mindestens 10 %, mindestens 30 Tage Abstand, höchstens 600 Kurs-XP pro Saison.
- KI-Trainer: Die Entlassungsregel gilt für alle Ligavereine gleich (ohne Spieler-Skills). Freie Stellen besetzt die KI innerhalb von 10 bis 20 Tagen mit dem passendsten arbeitslosen Trainer.
- `userClubId` ist nun veränderbar (0 = ohne Verein). Tabellen `manager_education`, `job_offer`.

**Auswirkung:** Pro Saison verlieren rund 6 bis 15 % der Ligavereine ihren Trainer (13 bis 36 von 232), kaum eine Stelle bleibt offen. Die Zahl der arbeitslosen KI-Trainer steigt in den ersten Saisons auf rund 60 und bleibt dann stabil. Ohne Verein ist nur ein Teil der Oberfläche sichtbar (Inbox, Stellen und Weiterbildung, Skilltree).

**Testergebnis:** T-109 bis T-117 grün. Warnungen T-118 (Entlassungsquote 3 bis 20 %) und T-119 (offene Stellen, arbeitslose Trainer) im Langzeitlauf.

## Etappe 7A: Diamond und Gold League, Länderkoeffizient, Preisgelder (7.1, 7.2)

**Ursprünglich:** Die Startplatzverteilung war als Konfiguration und reine Funktion da (`allocateInternationalSlots`), gespielt wurden die Wettbewerbe aber nicht. Die Sieger der Vorgeschichte waren Würfe, der Koeffizient stand nur für die Jahre vor dem Start in der Datei.

**Problem:** Die Wettbewerbe müssen jede Saison wirklich laufen, sich aus den nationalen Ergebnissen speisen und auf Länder, Finanzen und Ruf zurückwirken (Master 4.3 bis 4.6, Bible 17.5 und 17.6).

**Neu (Werte in `competitionConfig.international` und `financeConfig.internationalPrize`):**
- Teilnehmer: Vor jeder Saison ordnen wir die Länder nach der Punktesumme der letzten fünf Saisons (`country_coefficient`, bei Gleichstand gilt die Startrangliste). Die Plätze nach Rang kommen aus der bestehenden Tabelle. Je Land gehen sie in dieser Reihenfolge an die Schlusstabelle der letzten Saison der ersten Liga: Diamond direkt, Diamond-Qualifikation, Pokalsieger (ist er schon dabei, rückt der nächste nach), Gold direkt, Gold-Qualifikation. Ein Pokalsieger aus einer tieferen Liga ist dabei. Je Wettbewerb 18 Vereine.
- Ablauf je Wettbewerb: Qualifikation (4 Vereine, 2 Duelle mit Hin- und Rückspiel, Stärkere haben das Rückspiel zu Hause), 16 Vereine in 4 Gruppen zu 4 mit Hin- und Rückspiel (4 Töpfe nach Reputation), die ersten zwei jeder Gruppe im Viertelfinal (Sieger gegen Zweiten einer anderen Gruppe, Hin- und Rückspiel), Halbfinal (frei ausgelost, Hin- und Rückspiel), Final auf neutralem Platz. Die Verlierer der Diamond-Qualifikation spielen in der Gold-League-Gruppe. Termine sind die Mittwoche aus dem Kalender.
- Koeffizient: Jeder Sieg gibt 2, jedes Unentschieden 1 Punkt, dazu 1 je erreichte Runde (Gruppe, Viertel-, Halbfinal, Final, Titel). Gold League zählt mit 0.6. Ein Land erhält die Summe seiner Vereinspunkte geteilt durch die Zahl seiner Teilnehmer, mal 2.2. Das Ergebnis liegt für die starken Länder bei 15 bis 27 pro Saison, für die Schweiz bei 3 bis 10.
- Preisgeld (Anteil am Ligaumsatz des Vereins, am Saisonende gebucht als `international`): Teilnahme, Siege, Unentschieden und die erreichten Runden. Die Diamond League zahlt mehr als das Doppelte der Gold League.
- Ruf: Der Verein bekommt am Saisonende einen Zuschlag auf die Reputation je nach erreichter Runde (Diamond 0.4 bis 2.6, Gold 0.2 bis 1.3).
- Titel stehen in den Ehrungen. Die Wettbewerbsseite zeigt Gruppen, K.-o.-Runden und die Länderrangliste mit den Plätzen der nächsten Saison.

**Auswirkung:** Pro Saison 18 neue Spiele pro Wettbewerb am Mittwoch. In der Ranglisten-Dynamik wechselt die Führung zwischen England und Spanien, Deutschland liegt dahinter und die Schweiz klar zurück. Die Preisgelder sind für die grossen Vereine spürbar, für die kleinen eine Zugabe.

**Testergebnis:** T-122 bis T-128 grün. Langzeitlauf `npm run simulate -- 30 7` und `-- 30 11` mit den neuen Warnungen T-120 (Sieger) und T-121 (Koeffizient zwischen 1 und 45).

## Etappe 7B: Event Engine, Interviews, Rivalitäten und Derbys (7.3 bis 7.6)

**Ursprünglich:** Die Tabellen `event`, `event_player` und `club_rivalry` waren leer oder nur Anzeige. Die Inbox bekam nur Meldungen ohne Entscheidung. `eventConfig` nannte nur «1 bis 3 Ereignisse pro Woche, 1 bis 2 Medienanfragen pro Monat».

**Problem:** Die Specs nennen Typen und grobe Häufigkeit, aber keine Wahrscheinlichkeiten. Ereignisse müssen aus der Lage entstehen (kein Streit ohne Streit, keine Vertragsforderung ohne auslaufenden Vertrag), Antworten müssen echte Werte ändern, und Rivalitäten müssen sich im Lauf der Jahre verändern (Master 23 bis 26, Bible 16).

**Neu (alle Werte in `packages/config/src/events.ts`, reine Auswahl in `packages/engine/src/events`, Ablauf in `simulation/events.ts` und `simulation/rivalries.ts`):**
- Katalog: 66 Ereignisse in acht Arten (Spieler, Verein, Finanzen, Transfer, Verletzung, Rivalität, Medien, selten), davon 8 seltene (Ausnahmetalent, Grossverein will den besten Spieler, Investor übernimmt, Nationalspieler, Karriereende mit Abschiedsspiel, Märchen im Pokal, Aussenseiter an der Spitze, Publikumsliebling). Jedes hat Bedingungen auf der Lage, ein Grundgewicht, Zuschläge, eine Sperrfrist, 1 bis 3 Antworten mit Folgen und eine Standardantwort.
- Gewichtung: Gewicht = Grundwert mal (1 plus Zuschläge aus der Lage, je begrenzt). Fehlt eine Bedingung, ist das Gewicht 0. Treffen auf ein Ereignis mehrere Spieler zu, teilt sich sein Gewicht auf sie auf, damit breite Ereignisse nicht alles verdrängen. In den Wechselfenstern zählen Transferereignisse doppelt.
- Takt: Jeden Montag 1 bis 3 reguläre Ereignisse für den Verein des Spielers (Sommerpause ruhiger, Faktor 0.5), mit 35 Prozent Chance eine Interviewanfrage und mit 7 Prozent Chance ein seltenes Ereignis. Höchstens 8 offene Ereignisse, derselbe Spieler bekommt innerhalb von 10 Tagen kein zweites. Ereignisse brauchen nur der Verein des Spielers; die KI-Welt bleibt unberührt.
- Antworten: Sie ändern Moral, Form, Fitness, Marktwert, Lohn, Beziehungen, Verletzungsdauer, Fans, Vorstandsvertrauen, Kasse (Anteil am Ligaumsatz), Transferbudget, Medienruf, Trainerruf und XP. Manche gelingen nur mit einer Chance und haben sonst eine Zusatzfolge. Fähigkeiten aus dem Skilltree verstärken Gewinne (Moral, Ruf, Fans, Beziehung) und mildern Verluste an Vorstandsvertrauen. Wird nicht geantwortet, gilt nach 7 Tagen die Standardantwort. Zeit hält nur bei Schwere 4 oder 5 an.
- Interviews: 10 Anlässe (Saisonstart, Siegesserie, Niederlagenserie, Derby, Gerüchte, Kabinenstreit, Titel, Entlassungsgerüchte, Pokallauf, Routine) mal 4 Tonlagen (bescheiden, selbstbewusst, provokant, ausweichend). Die Tabelle gibt Medienruf, Fans, Mannschaftsmoral und Vorstand. Provokation misslingt mit 35 Prozent Chance: Alle Folgen drehen ins Gegenteil.
- Rivalitäten: Ab Stärke 40 ist ein Spiel ein Derby. Am Vorabend steigt die Moral beider Kader um bis zu 4, das Stadion füllt sich bis zu 12 Prozent mehr, nach dem Spiel bewegt sich das Fanvertrauen (Sieger plus, Verlierer minus), und die Rivalität wächst um 2, bei einem Sieg des Schwächeren um 4. Zum Saisonende verblasst sie um 10 Prozent (6 Punkte mehr, wenn die Vereine in verschiedenen Ligen spielen), nie unter den Sockel ihrer Herkunft (regional 25, historisch 20, sportlich 8, Ereignis 5). Unter 10 verschwindet sie. Enge Titelrennen (höchstens 3 Punkte) und Pokalfinals schaffen neue «sportliche» Rivalitäten mit Stärke 30 oder verstärken bestehende um 6, höchstens 3 pro Verein.
- Oberfläche: Die Inbox zeigt offene Ereignisse mit Antwortknöpfen (neuer Filter «Entscheidungen»), abgeschlossene mit Antwort und Folgen. Der Spieltag heisst bei einem Derby «Derby».

**Auswirkung:** Pro Saison rund 100 bis 120 Ereignisse für den Spielerverein, davon 15 bis 20 Interviews und 2 bis 4 seltene, quer durch 30 bis 40 Arten. Der Zuschauerzuschlag und die Moral bei Derbys gelten für alle Vereine gleich. Der Preis für die KI ist nur der Ruf-Zuschlag der Fans. Kasse: Einzelne Entscheidungen bewegen höchstens 7 Prozent eines Ligajahresumsatzes (Investor).

**Testergebnis:** T-129 bis T-141 grün (Katalog, Gewichtung, Interviewmatrix, Wochentakt, Fristen, Folgen, Speichern und Laden, Derby, Jahresende, `checkWorld`). Langzeitlauf `npm run simulate -- 30 7` (keine Warnungen) und `-- 30 11` (keine Warnungen) sowie `-- 30 11 --save` mit den neuen Warnungen T-142 (Rivalitäten) und T-143 (Ereignisse pro Jahr, im ersten Jahr 115 Ereignisse, 17 Interviews, 3 seltene, 36 Arten). Der Lauf mit Speicherdatei meldet nur die bekannte Randwarnung T-41 (siehe «Noch offen»). Die Browserprüfung besteht, `npm run check` 281 von 281 grün.

## Etappe 7C: Einrichtungen, Karriereziele, Weltseiten (7.7 bis 7.9)

**Ursprünglich:** Die sechs Einrichtungen hatten Stufen mit Wirkung (Training, Medizin, Jugend, Scouting), aber keinen Ausbau. Karriereziele waren bei der Erzeugung gesetzt und wirkten nur beim Karriereende. Es gab keine Seite für die Welt als Ganzes.

**Problem:** Der Spieler soll einen Verein langfristig über Investitionen entwickeln (Master 28). Spieler sollen eigene Ziele verfolgen, Wechsel fordern und Verlängerungen ablehnen (Master 13). Die Welt soll als Überblick sichtbar sein (UI 14).

**Neu (Werte in `facilityConfig`, `goalConfig`):**
- Ausbau: Stufe n auf n+1 kostet 2 % mal n des Ligajahresumsatzes (Stadion 1.8-fach, Scouting 0.8-fach, Trainingszentrum 1.2-fach) und dauert 45 plus 25 mal n Tage. Höchstens 2 Ausbauten gleichzeitig, nicht bei Zahlungsunfähigkeit, die Kasse muss reichen. Höhere Stufen erhöhen die laufenden Kosten (bestehende Formel). Das Stadion wächst je Stufe um 5 % Plätze. Die Wirkung der anderen Einrichtungen gilt wie bisher (Training, Medizin, Jugend, Scouting). Neue Seite «Einrichtungen» im Verein.
- KI: Am Saisonende baut jeder Verein in guter Finanzlage mit 35 % Chance (nach Ehrgeiz) eine Einrichtung aus, höchstens bis zu der Stufe, die zu seinem Ruf passt (wie bei der Erzeugung: 1 plus Ruf durch 13). Vereine in kritischer Lage bauen mit 30 % Chance eine Stufe zurück. Die erste Fassung mit höherer Decke hob die mittlere Stufe jedes Jahr und mit ihr die Entwicklung der Spieler (zu viele 90+). Darum die engere Decke und der Rückbau.
- Ziele: Der Zustand «erfüllt», «offen» oder «unklar» ergibt sich aus der Lage des Vereins (Einsatzquote, Liga, internationaler Wettbewerb, Tabellenplatz, Heimatverein, Gehalt gegen Forderung). Er wirkt dreifach: (1) auf die Anziehungskraft jedes Vertragsangebots, auch bei Verlängerungen: plus 8 für ein erfülltes, minus 10 für ein offenes Ziel, mal 1, 0.6 oder 0.3 nach Priorität; (2) monatlich auf die Moral im Kader des Spielers (plus 0.6, minus 1.2); (3) als Ereignisse «will höher spielen», «will Titel», «international», «Heimat», «Gehalt». Am Saisonende werden erreichte Ziele abgehakt und durch ein zum Alter passendes ersetzt, überholte fallen weg. Abgeschlossene Ziele verlassen den Speicher mit dem Saisonwechsel, geladen werden nur aktive. Das Profil eigener Spieler zeigt die Ziele.
- Welt: Seite mit Ländern (Ruf, Qualität, Ligen, Vereine, internationale Titel, Koeffizient), Ligen (Meister), durchsuchbarer Vereinsdatenbank (Name, Land, Finanzstatus, Ruf) und Geschichte aller Titel. Die Spielersuche bleibt bei den Transfers, weil nur dort steht, was der Spieler über fremde Spieler wissen darf.

**Auswirkung:** Der Ausbau ist ein Geldgrab mit Verzögerung: Mit 2 % bis 18 % eines Jahresumsatzes pro Stufe und gut einem Jahr Bauzeit lohnt er sich über Jahre, wie der Spec es verlangt. Ziele machen Wechsel und Verlängerungen glaubwürdiger: Ein Stürmer, der international spielen will, wechselt eher zu Diamond-League-Vereinen.

**Testergebnis:** T-144 bis T-150 grün, `npm run check` 288/288, Browsertest bestanden (Handy und Desktop). `simulate -- 30 7` und `-- 30 11`: keine Warnungen, Einrichtungen im Schnitt 5.8 bis 5.9 (stabil über 30 Saisons). Zwei Funde während der Läufe: (1) KI-Ausbauten wurden zuerst ohne Buchung abgezogen, T-71 hat es gemeldet, jetzt gebucht. (2) Das Ziel «mehr Gehalt» zählt nicht mehr in die Anziehungskraft, weil das Gehalt schon im Angebot steckt. Die Untergrenze für Trainerentlassungen (T-118) gilt neu als Schnitt über drei Jahre: Einzelne Jahre streuen stark (4 bis 38 bei Mittel 15), ein Einzeljahr mit 4 war Zufall und keine Fehlfunktion.

## Etappe 8: Feinschliff (8.1 bis 8.6)

**Ursprünglich:** Langzeitläufe gingen bis 30 Saisons. Die Oberfläche kannte nur Handy und Computer, es gab keine Einführung, keine Cloud und keine Veröffentlichung.

**Problem:** Die 100-Saisons-Läufe (Bible 22.2) zeigten zwei Fehler, die nach 30 Saisons nicht sichtbar waren:
1. **Weltstars in Wellen.** Der Bestand an Spielern mit Overall 90+ schwankte in Jahrgangswellen von 4 bis 26, im Schnitt eines Jahrzehnts bis 22 (erlaubt: 15, nie über 25). Die Ursache war nicht der Bestand an hohem Potenzial (er blieb bei 62 bis 85), sondern die Umsetzung: In Wellenjahren wurden 30 % statt 14 % der Spieler mit Potenzial 92+ tatsächlich Weltstars.
2. **Derbys starben aus.** Regionale und historische Rivalitäten glitten auf einen Sockel von 25 und 20, die Derbygrenze liegt bei 40. Nach rund 70 Saisons gab es nur noch 1 bis 3 Derbys in der Welt.

**Neu:**
- **Spitzenbremse** (`developmentConfig.starBrake`): Gibt es mehr als 10 Spieler mit Overall 90+, wächst jeder Spieler ab Overall 84 pro Stern darüber um 5 % langsamer, höchstens bis auf 30 %. Abbau bleibt unberührt, bis 10 Sterne ändert sich nichts. Der Bestand wird einmal im Monat gezählt, die Engine bekommt nur den fertigen Faktor (`starBrake`, `eliteBrake`).
- **Rivalitätssockel** (`rivalryConfig.floor`): regional 45, historisch 40, beide also mindestens auf der Derbygrenze. Sportliche und Ereignis-Rivalitäten verblassen weiter.
- **Zehnjahresschnitt in `simulate`:** T-41 prüft zusätzlich den Schnitt der letzten zehn Saisons (höchstens 15).
- **Tablet:** Die Seitenleiste ist zwischen 768 und 1023 Pixel eine schmale Symbolleiste, ein Tipp klappt sie auf. Handy hat unten eine Navigation, der Computer die volle Leiste.
- **Einführung** (UI 17.2): Eine Karte in acht Schritten (Dashboard, Kader, Taktik, Training, Transfers, Scouting, Zeitsteuerung, Spielsimulation) mit «Seite öffnen» je Schritt. Sie erscheint bei jeder neuen Karriere, ist jederzeit überspringbar und über «Einführung» im Menü wieder erreichbar. Sie enthält keine Spielwerte.
- **Cloud** (8.2): Anmeldung mit E-Mail und Passwort bei Supabase, Sicherung der ganzen Spielstand-Datei (gzip) in einen privaten Speicher, Wiederherstellen auf einem anderen Gerät. Die Datenbank-Migration liegt unter `supabase/migrations`, die Anleitung in `docs/06-veroeffentlichung.md`. Ohne Konfiguration zeigt die Startseite einen Hinweis, das Spiel läuft vollständig.
- **Veröffentlichung** (8.6): `.github/workflows/deploy.yml` baut und veröffentlicht auf GitHub Pages.
- **Managertypen** (`npm run simulate:managers`): zehn Bots spielen über die echte Session (Aufstellung, Spiele, Verträge, Kaderpflege, Stellensuche), je einer pro Skillkategorie, ein ausgewogener, ein passiver und ein absichtlich schlechter, der immer die elf Schwächsten aufstellt.
- **User Journey** (T-160): ein einziger Test geht alle 32 Schritte aus Master 51 durch, mit je einem sichtbaren Beleg.

**Auswirkung:** Spitzenspieler bleiben selten (Schnitt rund 11, höchstens 17 in 100 Saisons, vorher 26). Wer die Welt über Jahrzehnte spielt, hat durchgehend Derbys. Die Bremse trifft nur Wellenjahre, nicht die Normalwelt.

**Testergebnis:** `npm run check` 296/296 (T-153 bis T-160 neu, T-140 an den neuen Sockel angepasst), Browsertest bestanden auf Handy, Tablet und Computer. `simulate -- 100 7` und `-- 100 11`: keine Warnungen, Spitzenspieler im Schnitt rund 11, höchstens 17, Einrichtungen Ø 6.2. Zehn Managertypen über zehn Saisons: keine Fehler, Welt gültig, keine Warnungen. Kein Typ sticht heraus (mittlerer Rang 6.7 bis 17.9, der beste war der Transferspezialist, der nie entlassen wurde und mit Rang 5 bis 9 in der zweiten Liga blieb, zwei Typen mit gleichem Verlauf, weil ihre Fähigkeiten ohne Scouting und Handel nichts bewirken). Der passive Manager wird nach sechs Saisons entlassen, der absichtlich schlechte zehnmal, er bleibt rund 2000 Tage arbeitslos, die Karriere läuft weiter.

**Noch offen:**
- Cloud-Anmeldung und -Sicherung sind gegen einen nachgebauten Dienst geprüft (T-153 bis T-156), nicht gegen ein echtes Supabase-Projekt. Das geht erst, wenn der Besitzer Projekt-URL und öffentlichen Schlüssel einträgt.
- Die zehn Managertypen starten bewusst bei einem der schwächsten Vereine. Kein Bot holt in zehn Saisons einen Titel, alle landen nach der ersten Entlassung in den unteren Ligen. Das ist beabsichtigt (UI 17.1: kein Topverein zum Start), zeigt aber, dass der Aufstieg viel aktives Handeln braucht. Ob das zu schwer ist, muss ein Mensch beim Spielen beurteilen.

## Quellen

- [2026-27 English Football League](https://en.wikipedia.org/wiki/2026%E2%80%9327_English_Football_League), [Championship-Playoffs mit sechs Teams](https://www.skysports.com/football/news/12040/13515549/championship-play-offs-efl-confirms-expansion-from-four-to-six-teams-from-2026-27-season-onwards), [League Two](https://ontourfootball.com/news/league-two-promotion-and-relegation-explained-the-play-off-rules-and-the-road-from-the-national-league)
- [3. Liga, Auf- und Abstieg](https://ran.joyn.de/sports/fussball/3-liga/tabelle), [vier Absteiger](https://www.zdfheute.de/sport/fussball-regionalliga-aufstiegsreform-protest-100.html)
- [Super-League-Modus](https://www.blick.ch/sport/fussball/superleague/modus-super-league-2024-25-kampf-um-championship-group-tobt-id18626693.html), [Super League 2026-27](https://en.wikipedia.org/wiki/2026%E2%80%9327_Swiss_Super_League)
- [Aufstiegs-Playoff in Spanien](https://www.laliga.com/es-GB/noticias/quienes-juegan-el-play-off-de-ascenso), [vier Absteiger](https://www.laliga.com/es-NL/noticias/descensos-de-segunda-division), [3. Liga mit zwei Zwanzigergruppen](https://rfef.es/es/noticias/aprobados-los-grupos-de-primera-federacion-para-la-temporada-202627)
- [FIFA-Weltrangliste vom 7. Oktober 2026](https://scores24.live/en/articles/blog/fifa-world-ranking), vollständige Liste bei einem Drittanbieter
- Die Formate der obersten Ligen in England, Deutschland und Spanien sowie der 2. Bundesliga stammen aus Allgemeinwissen und dem Briefing.
