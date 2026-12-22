# Testplan

## 1. Wann läuft was

| Stufe | Inhalt | Wann | Dauer |
|---|---|---|---|
| Schnell | Formeln, Regeln, Schema, Typen | jeder Push | Sekunden |
| Saison | Eine Saison, alle Ligen, 3 Seeds | jeder Push ab Etappe 3 | höchstens 3 Minuten |
| Langzeit | 30 Saisons, 3 Seeds (`npm run simulate`) | jeden Montag auf GitHub, sobald Etappe 3 auf `main` ist, und vor jedem Etappenende | 5 bis 10 Minuten je Seed |
| Release | 50 Saisons, 10 Managertypen, Klicktest im Browser | vor jeder Veröffentlichung | im Hintergrund |

Eine Etappe ist erst fertig, wenn alle Stufen bis dahin grün sind. Jeder gefundene Fehler bekommt zuerst einen Test.

## 2. Bereits automatisiert

| Nr. | Prüfung |
|---|---|
| T-01 | Overall-Gewichte ergeben für alle 14 Positionen 100 % |
| T-02 | Anzahl Ligen und Ligagrössen entsprechen den Entscheidungen |
| T-03 | Auf- und Absteiger zwischen zwei Ligen gehen immer auf |
| T-04 | Landespokal: alle Vereine genau einmal im Topf, Freilose nur in Runde 1, genau ein Sieger |
| T-05 | Datenbank lehnt einen zweiten Pokal im selben Land ab |
| T-06 | Internationale Plätze gehen für alle 24 Länderranglisten auf |
| T-07 | 50 Saisons Kalender ohne Terminkollision |
| T-08 | Gutes Training bremst den Abbau älterer Spieler |
| T-09 | Skillpunkte: eine Kategorie nach rund zehn Saisons, nie alle |
| T-10 | Gleicher Seed ergibt dieselbe Zufallsfolge und dieselbe Auslosung |
| T-11 | Migration bricht bei Fehlern sauber ab, neuere Spielstände werden abgelehnt |
| T-12 | Datenbank verhindert Doppelverträge, Doppelspiele, doppelte XP und geänderte Resultate |
| T-13 | Stärkere Fussballnationen haben höhere Anteile an Toptalenten, der Weltschnitt bleibt exakt gleich |
| T-14 | 100 Saisons lang mindestens 20 neue 18-Jährige, auch wenn Kandidaten fehlen |
| T-15 | Fünf Welten erfüllen alle Weltregeln, gleicher Seed ergibt exakt dieselbe Welt |
| T-16 | Ligastärke je Land trifft den Zielwert auf einen Punkt, Alter und Talente liegen im Rahmen |
| T-17 | Schlusstabellen 2025/26 gehen auf und passen zu den heutigen Ligen |
| T-18 | Spielstand übersteht Schliessen und Öffnen ohne Unterschied, ein Abbruch hinterlässt keinen halben Stand |
| T-19 | Klicktest im Browser (`npm run test:browser`), Handy- und Desktopgrösse |
| T-50 | Spielpläne aller Ligen: jeder gegen jeden, Heimrecht ausgeglichen, höchstens drei Heim- oder Auswärtsspiele in Folge |
| T-51 | Aufstiegsspiele und Relegation für alle Formate |
| T-52 | Match Engine: Tore, Wechsel, Platzverweise, Verlängerung und Elfmeterschiessen sind in sich stimmig |
| T-53 | Entwicklung überschreitet nie das Potenzial, Moral läuft nie davon |
| T-54 | KI-Kaderplanung: 22 bis 26 Spieler, niemand unterschreibt zweimal |
| T-55 | Spielstände aus Etappe 2 lassen sich öffnen und weiterspielen |
| T-56 | Scheitert eine Speicherung, bleibt der letzte Tag ganz und nichts geht verloren |

Schon aktiv aus Abschnitt 3: T-20, T-21, T-22, T-23, T-26, T-27, T-29 und seit Etappe 3 T-24 und T-28. T-25 braucht Buchungen (Etappe 5).

## 3. Weltprüfungen (ab Etappe 2, im Testlauf am Monatsanfang, im Langzeitlauf an jedem Saisonende)

| Nr. | Regel |
|---|---|
| T-20 | Jede Liga hat die richtige Anzahl Vereine, jedes Land 8 Reservevereine |
| T-21 | Jeder Kader hat 22 bis 26 Spieler, mindestens 2 Torhüter, alle Positionsgruppen besetzt |
| T-22 | Kein Spieler ist doppelt, aktive Spieler haben genau einen Vertrag |
| T-23 | Künftige Spieler sind vor ihrem Datum nirgends sichtbar |
| T-24 | Tore der Spieler, Matchresultate und Tabellen stimmen überein |
| T-25 | Summe aller Buchungen entspricht der Änderung des Kontostands |
| T-26 | Keine Ansicht enthält das echte Potenzial |
| T-27 | Kein Name einer Liga, eines Pokals, eines Vereins oder eines bekannten Spielers entspricht einem realen |
| T-28 | Speichern, schliessen, laden und weiterspielen ergibt dieselbe Welt wie ohne Unterbruch |
| T-29 | Am 1. Juli jeder Saison stehen mindestens 20 Spieler in `market_youth`, alle 18 Jahre alt und ohne Verein |

## 4. Spielgefühl in Zahlen (ab Etappe 3)

Die Zielwerte sind Startwerte. Änderungen werden in `01-entscheidungen.md` begründet.

| Nr. | Messung | Ziel |
|---|---|---|
| T-30 | Tore pro Spiel, 1000 Spiele gleich starker Teams | 2.4 bis 3.0 |
| T-31 | Heimsiege / Unentschieden / Auswärtssiege bei gleicher Stärke | etwa 42 / 27 / 31 %, je ±4 |
| T-32 | Sieg des Teams mit 10 Overall mehr | 60 bis 75 % |
| T-33 | Sieg des klaren Aussenseiters (−10) | 8 bis 18 % |
| T-34 | Gleiches Team mit Chemie 90 statt 30 | mindestens 6 Punkte mehr pro Saison |
| T-35 | Verletzte pro Kader im Schnitt | 1 bis 3 |
| T-36 | Pokalsieger aus einer unteren Liga | kommt vor, unter 15 % (gemessen 2 bis 5 von 120) |
| T-37 | Gute Taktik mit schwachem Kader gegen schlechte Taktik mit gutem Kader | beide Reihenfolgen möglich |

## 5. Langzeitwerte (30 Saisons)

| Nr. | Messung | Ziel |
|---|---|---|
| T-40 | Ø Overall je Ligastufe | höchstens 3 Punkte Abweichung vom Ziel |
| T-41 | Spieler mit Overall 90+ gleichzeitig | im Schnitt von zehn Saisons 1 bis 15, nie über 25 |
| T-49 | Toptalente je Land in 30 Saisons folgen der Erwartung aus B-06, Rangfolge der ersten fünf Länder ±2 Plätze |
| T-42 | Aktive Profis | ±5 % der Startwelt |
| T-43 | Zahlungsunfähige Vereine pro Saison | unter 2 % |
| T-44 | Löhne im Verhältnis zu Einnahmen | stabil, unter 75 % |
| T-45 | Verschiedene Meister pro Liga in 30 Saisons | mindestens 5 |
| T-46 | Längste Arbeitslosigkeit ohne Jobangebot | unter einer Saison |
| T-47 | Grösse des Spielstands | unter 120 MB |
| T-48 | Dauer einer Saison | unter 60 s |

### Spielbare Version (Etappe 4)

| Nr. | Test | Erwartung |
|---|---|---|
| T-60 | Zeit läuft nur bis vor das eigene Spiel | Stopp `match`, Spiel noch offen |
| T-61 | Verletzung eines Stammspielers hält an | Stopp `injury`, Nachricht in der Inbox |
| T-62 | Ganze Saison über `advance` und Schnellspiel | `checkWorld`/`checkSeason` leer, Neuladen gleich |
| T-63 | Aufstellung prüfen, Automatik, Ersatz, Formationswechsel | Fehler bei ungültiger Aufstellung |
| T-64 | Ticker mit Eingriffen | ohne Eingriff gleich wie Schnellspiel |
| T-65 | Neu laden mitten in der Saison | gleicher Verlauf |
| T-66 | Kein Potenzial in Ansichten | Ansichten unabhängig vom verdeckten Potenzial |
| T-70 | Wirtschaftsformeln (Auslastung, Preisgeld, Unterhalt, Status, Budgets) | monoton und begrenzt |
| T-71 | Konto gleich Anfangsstand plus Summe der Buchungen, alle Vereine | exakt |
| T-72 | Kein Konto unter dem Kreditrahmen, `checkWorld` leer | ja |
| T-73 | Eintritt nur bei Heimspielen ohne neutralen Platz | ja |
| T-74 | Preisgeld: Meister mehr als Letzter in jeder Liga | ja |
| T-75 | Verhandlung: Mindestpreis, Antworten des Vereins und des Spielers, Grenzen der Bedingungen, Vertragsende | wie beschrieben |
| T-76 | Transferfenster: Sommer und Winter offen, sonst zu | ja |
| T-77 | Ausserhalb des Fensters keine Ablöse möglich | Fehlermeldung |
| T-78 | Angebot bis Wechsel: Verein stimmt zu, Spieler sagt zu, Vertrag, Transferzeile, Konto gleich Summe der Buchungen | exakt |
| T-79 | Zu tiefes Angebot wird abgelehnt, zurückgezogene Angebote sind beendet | ja |
| T-80 | Vorvertrag gilt erst ab Saisonbeginn | ja |
| T-81 | KI-Vereine handeln, Kader bleiben zwischen 20 und 26, `checkWorld` leer | ja |
| T-82 | Scouting-Genauigkeit steigt mit Dauer und Qualität, Bereich enthält den wahren Wert meistens | ja |
| T-83 | Auftrag läuft Woche für Woche, Bericht erscheint, Kosten werden gebucht | ja |
| T-84 | Auslandsspieler erst nach Bericht sichtbar und verpflichtbar | ja |
| T-85 | Beobachtungsliste und Filter | ja |
| T-86 | Simulation: ab Saison 2 mindestens 20 Käufe je Saison | ja |
| T-87 | Simulation: höchstens 6 % der Vereine brauchen einen Investor je Saison | ja |
| T-88 | Simulation: ab Saison 6 mindestens 10 % der Vereine sehr stabil | ja |
| T-89 | Leihe: Spieler spielt beim Leihverein, Stammvertrag bleibt, Lohnsumme beider Vereine unverändert, `checkWorld` leer | ja |
| T-90 | Leihregeln: nur im Fenster, nur Ersatz und Talente, erlaubte Lohnanteile | ja |
| T-91 | Leihe endet am 30. Juni, Spieler zurück beim Stammverein | ja |
| T-92 | Speichern und Laden mit laufender Leihe ergibt dieselbe Welt | ja |
| T-93 | Verlängerung: Zusage, Gegenforderung bei zu tiefem Lohn, neue Laufzeit ab dem alten Ende | ja |
| T-95 | Simulation: ab Saison 2 mindestens 10 Leihen je Saison | ja |
| T-96 | XP: jedes Ereignis einmal, Level wächst mit XP, Skillpunkte folgen dem Level | ja |
| T-97 | Skill freischalten: Reihenfolge, Mindestlevel, Punkte, nicht doppelt | Fehlermeldung mit Grund |
| T-98 | Alle 35 Stufen haben eine Wirkung, ohne Stufen keine, Transfer-Hebel wirken auf Verhandlung | ja |
| T-99 | Aktive Fähigkeiten: nur mit Stufe, Abklingzeit, Wirkung auf Moral | ja |
| T-100 | Saison: XP und Reputation (1 bis 100), Speichern und Laden ergibt dieselbe Welt, `checkWorld` leer | ja |
| T-101 | Trainingsplan: Standard neutral, Schwerpunkt fördert und bremst, Intensität wirkt auf Qualität und Risiko | ja |
| T-102 | Plan und Einzeltraining: Eingaben geprüft, Verwässerung ab 4, höchstens 8 | ja |
| T-103 | Plan mit Schwerpunkt Abschluss steigert den Abschluss des Kaders stärker als der Standardplan | ja |
| T-104 | Trainingslager: Regeln, Kosten, Wirkung, keine Kollision mit Pflichtspielen | ja |
| T-105 | Teammassnahmen: Kosten, Abklingzeit, Wirkung als Spanne, Konfliktgespräch | ja |
| T-106 | Kapitänswechsel wirkt auf Chemie und wird festgehalten | ja |
| T-107 | Chemie-Ansicht: Bestandteile, Gewichte 100 %, Einfluss -5 bis +4 % | ja |
| T-108 | Speichern und Laden mit Plan, Einzeltraining und Lager ergibt dieselbe Welt, `checkWorld` leer | ja |
| T-109 | Vorstandsansicht: Ziele, Vertrauen, Gründe, kein Potenzial | ja |
| T-110 | Entlassung nur nach Schutzzeit und unter der Schwelle, mit Gründen, XP und Skills bleiben | ja |
| T-111 | Abstieg in den Reservepool beendet den Vertrag, Angebot aus der untersten Liga (E-04) | ja |
| T-112 | Bewerbungen und Angebote: Grenzen, überqualifiziert, zu hoch gegriffen, Annahme behält XP | ja |
| T-113 | Garantiertes Angebot nach dem Abstieg, Annahme einmalig | ja |
| T-114 | Kurse: nur ohne Verein, Kosten, Mindestlevel, einer zur Zeit, XP am Ende, Wiederholungssperre | ja |
| T-115 | Kurse: abnehmende Erträge, Saisonobergrenze | ja |
| T-116 | Eine Saison ohne Spieler: Trainerwechsel, Stellen besetzt, nie zwei Amtszeiten | ja |
| T-117 | Speichern und Laden ohne Verein mit Angeboten und Kurs ergibt dieselbe Welt | ja |
| T-122 | Länderrangliste nach Punkten, Gleichstand nach Startrangliste | ja |
| T-123 | Startplätze eines Landes: Pokalsieger rückt nach, 18 Diamond- und 16 Gold-Direktplätze ohne Doppelte, alle Ranglisten | ja |
| T-124 | Auslosung: Töpfe, Qualifikationspaare, Viertelfinal ohne Gruppenduell, Preisgeld Diamond über Gold | ja |
| T-125 | Teilnehmer der ersten Saison aus der Vorgeschichte, Plätze nach Koeffizientenrang | ja |
| T-126 | Eine ganze Saison: alle Runden, Sieger, Titel, Koeffizient, Preisgeld, `checkWorld` leer | ja |
| T-127 | Wettbewerbsansicht: Gruppen, K.-o., Länderrangliste | ja |
| T-128 | Speichern und Laden in der Gruppenphase ergibt dieselbe Welt | ja |
| T-129 | Katalog: mindestens 60 Ereignisse, genau 8 seltene, eindeutige Schlüssel, alle Arten | ja |
| T-130 | Jede Standardantwort ist eine Antwort, Antwortschlüssel eindeutig, Schweregrad 1 bis 5 | ja |
| T-131 | Gewicht 0 ohne Voraussetzung, steigt mit der Lage, Derbys nur mit Derby in Sicht | ja |
| T-132 | Zug nach Gewicht deterministisch, nie Gewicht 0, 1 bis 3 Ereignisse pro Woche | ja |
| T-133 | Interviewmatrix: alle Anlässe und Tonlagen, jeder Anlass hat ein Ereignis | ja |
| T-134 | Eine Saison: 1 bis 3 Ereignisse pro Woche, Interviews, viele Arten, nichts widerspricht dem Zustand | ja |
| T-135 | Unbeantwortete Ereignisse verfallen mit der Standardantwort, Doppelantwort wird abgelehnt | ja |
| T-136 | Antworten wirken auf Moral, Fans, Vorstand, Kasse und Medienruf, Grenzen halten | ja |
| T-137 | `player_potential` erscheint in keiner Ereignisansicht oder Nachricht | ja |
| T-138 | Speichern und Laden mit offenen Ereignissen ergibt dieselbe Welt | ja |
| T-139 | Derby: mehr Zuschauer, Fans nach Sieg und Niederlage, Moral am Vorabend, Rivalität wächst | ja |
| T-140 | Jahresende: Rivalitäten verblassen bis zum Sockel, Titelrennen schaffen neue, höchstens 3 | ja |
| T-141 | `checkWorld` bleibt nach Ereignissen und Rivalitäten leer | ja |
| T-144 | Ausbau: Kosten gebucht, Bauzeit, Stufe steigt, Stadion wächst, Regeln (doppelt, parallel, Kasse) | ja |
| T-145 | KI baut aus, nie über die Decke des Rufs, `checkWorld` leer | ja |
| T-146 | Ziele werden aus der Lage bewertet, wirken auf die Anziehungskraft, Profil zeigt eigene Ziele, fremde nicht | ja |
| T-147 | Erreichte Ziele abgehakt und ersetzt, nie zwei gleiche aktive Ziele | ja |
| T-148 | Ziel-Ereignisse und Ziel-Status bleiben gültig über eine Saison | ja |
| T-149 | Weltseiten: Länder, 12 Ligen, Vereinsdatenbank mit Filtern, Geschichte, ohne Potenzial | ja |
| T-150 | Speichern und Laden mit laufendem Ausbau ergibt dieselbe Welt | ja |
| T-153 | Cloud: Komprimierung verlustfrei, Dateinamen sauber und zurücklesbar | ja |
| T-154 | Cloud: Konto anlegen, abmelden, anmelden, falsche Eingaben verständlich erklärt | ja |
| T-155 | Cloud: Sichern und Wiederherstellen ergibt dieselben Bytes, neue Sicherung ersetzt die alte | ja |
| T-156 | Cloud: fremde Dateien unerreichbar, Fehler des Dienstes übersetzt | ja |
| T-157 | Spitzenbremse: bis zum Zielbestand keine Bremse, darüber stetig bis zur Untergrenze | ja |
| T-158 | Spitzenbremse bremst nur Wachstum, nie Abbau | ja |
| T-159 | Rivalitäten: Sockel regional und historisch liegt bei oder über der Derbygrenze | ja |
| T-160 | Die 32 Schritte der User Journey (Master 51) von der Karrieregründung bis in die dritte Saison | ja |
| B-10 | Browser: alle Bereiche, Profil, Taktik, Spieltag mit Wechsel, Bericht, Neustart, Export, Import, zweiter Tab (Handy, Tablet und Computer), Einführung durchklicken und überspringen, Hinweis zur Cloud | besteht |

## 6. Managertypen für den Release-Test

Zehn automatische Manager spielen je zehn Saisons: je einer pro Skillkategorie, ein ausgewogener, ein passiver und ein absichtlich schlechter. Erwartung: Jede Spezialisierung kann erfolgreich sein, keine gewinnt deutlich häufiger, der schlechte Manager wird entlassen.

Werkzeug: `npm run simulate:managers -- 10 manager`. Ergebnis Etappe 8: siehe `01-entscheidungen.md`, Abschnitt Etappe 8.
