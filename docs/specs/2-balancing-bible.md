GAME MECHANICS & BALANCING BIBLE

Version 1.0 – Technical Game Design Specification

⸻

0. GRUNDREGELN UND BALANCING-PHILOSOPHIE

0.1 Zweck dieses Dokuments

Dieses Dokument definiert die mathematischen und logischen Grundlagen der Football-Manager-Simulation.

Es ergänzt das Master Game Design Document und ist für Claude die verbindliche Referenz bei der Implementierung.

Es definiert:

* Attribute und Spielerbewertungen.
* Spielerpotenzial und Talentgenerierung.
* Spielerentwicklung und Alterung.
* Teamchemie und Beziehungen.
* Manager-XP und Skilltree.
* Training und Fitness.
* Scouting und Talentidentifikation.
* Transfers und Marktwerte.
* Match Engine.
* Finanzen.
* Wettbewerbe.
* Zufallsereignisse.
* KI-Verhalten.
* Langzeitbalancing.

0.2 Zentrale Balancing-Grundsätze

Das Spiel soll realistisch, aber nicht vollständig realitätsgetreu sein.

Folgende Prinzipien gelten:

1. Gute Entscheidungen erhöhen die Erfolgschancen, garantieren aber keinen Erfolg.
2. Zufall beeinflusst Ergebnisse, darf aber strategische Qualität nicht entwerten.
3. Spielerqualität ist wichtig, aber nicht allein entscheidend.
4. Teamchemie muss einen messbaren sportlichen Einfluss haben.
5. Spielerentwicklung muss langfristig und altersabhängig funktionieren.
6. Talente müssen selten und wertvoll sein.
7. Geld muss eine begrenzende Ressource darstellen.
8. Die KI muss wirtschaftlich und sportlich nachvollziehbar handeln.
9. Kein einzelner Manager-Skill darf das Spiel dominieren.
10. Jede Spielmechanik muss auch nach zehn oder mehr Saisons funktionieren.

0.3 Technische Grundregeln

Alle wichtigen Balancing-Werte müssen zentral konfigurierbar sein.

Beispielsweise:

* Overall-Gewichtungen.
* Entwicklungsgeschwindigkeit.
* Verletzungswahrscheinlichkeiten.
* Teamchemie-Effekte.
* Marktwertmultiplikatoren.
* Event-Wahrscheinlichkeiten.
* XP-Belohnungen.
* Skilltree-Kosten.
* Match-Engine-Gewichtungen.

Diese Werte dürfen nicht mehrfach als feste Zahlen in verschiedenen Programmdateien hinterlegt werden.

Empfohlene zentrale Konfiguration:

gameBalanceConfig

Die Spielmechaniken sollen ausschliesslich auf diese Konfiguration zugreifen.

⸻

1. ZAHLENSYSTEM UND SPIELERBEWERTUNG

1.1 Attributskala

Alle Spielerattribute werden auf einer Skala von 1 bis 100 dargestellt.

Wert	Bedeutung
1–20	Sehr schwach
21–35	Schwach
36–45	Unterdurchschnittlich
46–55	Durchschnittlich
56–65	Solide
66–75	Gut
76–85	Sehr gut
86–90	Hervorragend
91–95	Weltklasse
96–100	Aussergewöhnlich

Die Skala soll in den unteren Ligen eine breite Differenzierung ermöglichen.

Ein Spieler mit Overall 45 soll nicht unbrauchbar sein. Ein Spieler mit Overall 80 soll für einen kleinen Verein bereits eine aussergewöhnliche Verpflichtung darstellen.

1.2 Positionen

Folgende Positionen werden im MVP verwendet:

Kürzel	Position
TW	Torwart
IV	Innenverteidiger
LV	Linker Verteidiger
RV	Rechter Verteidiger
LAV	Linker Aussenverteidiger
RAV	Rechter Aussenverteidiger
ZDM	Defensives Mittelfeld
ZM	Zentrales Mittelfeld
ZOM	Offensives Mittelfeld
LM	Linkes Mittelfeld
RM	Rechtes Mittelfeld
LF	Linker Flügel
RF	Rechter Flügel
ST	Stürmer

Jeder Spieler besitzt eine Hauptposition und optional bis zu drei Nebenpositionen.

1.3 Attributgruppen

Technische Attribute

* Passing
* Shooting
* BallControl
* Dribbling
* Crossing
* Heading
* Tackling
* DefensiveAwareness

Mentale Attribute

* Vision
* Decisions
* Positioning
* Concentration
* Aggression
* Leadership
* Teamwork
* WorkRate

Physische Attribute

* Pace
* Acceleration
* Stamina
* Strength
* Jumping
* Agility

Torhüterattribute

* Reflexes
* Positioning
* Handling
* OneOnOne
* Distribution
* AerialAbility

Jedes Attribut ist eine eigenständige Eigenschaft.

Attribute dürfen nicht automatisch synchron steigen. Ein schneller Spieler wird beispielsweise nicht automatisch technisch besser.

⸻

2. OVERALL-BERECHNUNG

2.1 Grundprinzip

Der Overall-Wert wird positionsabhängig berechnet.

Es gibt keinen universellen Overall-Durchschnitt aller Attribute.

Ein Innenverteidiger und ein Stürmer mit denselben Gesamtwerten können unterschiedliche Overalls besitzen.

2.2 Positionsgewichtungen

Die folgenden Gewichtungen sind Startwerte.

Torwart

Attribut	Gewicht
Reflexes	25 %
Positioning	20 %
Handling	20 %
OneOnOne	15 %
AerialAbility	10 %
Distribution	10 %

Innenverteidiger

Attribut	Gewicht
Tackling	20 %
DefensiveAwareness	20 %
Heading	15 %
Strength	15 %
Positioning	15 %
Pace	10 %
Passing	5 %

Aussenverteidiger

Attribut	Gewicht
Pace	15 %
Stamina	15 %
Tackling	15 %
Crossing	15 %
DefensiveAwareness	10 %
Passing	10 %
Acceleration	10 %
Dribbling	10 %

Defensives Mittelfeld

Attribut	Gewicht
Passing	15 %
Tackling	20 %
Positioning	15 %
Vision	10 %
Decisions	10 %
Stamina	10 %
DefensiveAwareness	10 %
BallControl	10 %

Zentrales Mittelfeld

Attribut	Gewicht
Passing	20 %
Vision	15 %
Decisions	15 %
BallControl	15 %
Stamina	10 %
WorkRate	10 %
Positioning	5 %
Tackling	5 %
Dribbling	5 %

Offensives Mittelfeld

Attribut	Gewicht
Vision	20 %
Passing	15 %
BallControl	15 %
Dribbling	15 %
Decisions	10 %
Shooting	10 %
Agility	5 %
Positioning	5 %
Acceleration	5 %

Flügelspieler

Attribut	Gewicht
Pace	15 %
Acceleration	15 %
Dribbling	20 %
Crossing	10 %
Shooting	10 %
BallControl	10 %
Agility	10 %
Decisions	5 %
Stamina	5 %

Stürmer

Attribut	Gewicht
Shooting	25 %
Positioning	15 %
Pace	15 %
Acceleration	10 %
BallControl	10 %
Heading	10 %
Strength	5 %
Decisions	5 %
Agility	5 %

2.3 Berechnung

Der Overall ist der gewichtete Durchschnitt der positionsrelevanten Attribute.

Formel:

Overall = SUM(Attribute × Gewicht)

Der Wert wird auf eine ganze Zahl gerundet.

2.4 Nebenpositionen

Spieler können auf Nebenpositionen eingesetzt werden.

Ein Positionsfremd-Einsatz erhält einen Malus:

Positionskompatibilität	Overall-Malus
Hauptposition	0
Sehr ähnliche Position	-2
Benachbarte Position	-5
Teilweise geeignet	-10
Ungeeignet	-18

Die genaue Zuordnung muss über eine konfigurierbare Positionskompatibilitätsmatrix erfolgen.

2.5 Hidden Match Rating

Der angezeigte Overall darf nicht direkt als Match-Leistungswert verwendet werden.

Die Match Engine berechnet für jeden Spieler einen situativen Leistungswert.

Dieser berücksichtigt:

* Relevante Attribute.
* Positionskompatibilität.
* Fitness.
* Moral.
* Form.
* Taktische Eignung.
* Teamchemie.
* Matchzufall.

Dadurch können Spieler mit gleichem Overall unterschiedliche Leistungen zeigen.

⸻

3. SPIELERGENERIERUNG UND SPIELERPOPULATION

3.1 Grundverteilung

Die Spielerqualität muss sich an der jeweiligen Ligastufe orientieren.

Für den Start werden folgende durchschnittliche Overall-Bereiche verwendet:

Ligastufe	Durchschnittlicher Overall
1. Liga	68
2. Liga	62
3. Liga	56
4. Liga	51
5. Liga	46

Diese Werte sind Ausgangspunkte und werden durch die Vereinsstärke modifiziert.

3.2 Kaderstruktur

Jeder Verein besitzt im MVP grundsätzlich 22–26 Spieler.

Empfohlene Verteilung:

* 2 Torhüter.
* 3–4 Innenverteidiger.
* 4 Aussenverteidiger.
* 5–7 zentrale Mittelfeldspieler.
* 4–5 Flügelspieler.
* 2–3 Stürmer.

Die tatsächliche Verteilung darf variieren.

Die KI soll versuchen, Kaderlücken zu vermeiden.

3.3 Spieleralter

Spieler werden mit unterschiedlichen Altersverteilungen generiert.

Alter	Anteil
16–19	12 %
20–23	20 %
24–27	30 %
28–31	23 %
32–35	12 %
36+	3 %

Diese Verteilung gilt als Ausgangspunkt für eine durchschnittliche Liga und darf nach Ligastärke und Vereinsphilosophie variieren.

3.4 Zusätzlicher Spielerpool

Zusätzlich zu den regulären Vereinskadern müssen mindestens 150 Spieler ausserhalb der aktiven Kader generiert werden.

Verteilung:

* 100 vereinslose Spieler ab Saisonstart 2026/27.
* 50 zusätzliche Spieler, die frühestens ab Saison 2028/29 erscheinen.

Die 150 Spieler müssen bereits bei der Weltgenerierung als Datensätze angelegt werden, damit ihre Identität und ihr verborgenes Potenzial feststehen.

Die 50 später erscheinenden Spieler erhalten zunächst den Status future_player.

Sie dürfen erst ab dem definierten Erscheinungsdatum für Scouting und Transfers sichtbar werden.

Diese 150 Spieler sind ein zusätzlicher Mindestbestand und ersetzen keine regulären Kader.

3.5 Spieler ohne Verein

Vereinslose Spieler können:

* Angebote erhalten.
* Gehaltsforderungen stellen.
* Auf Angebote warten.
* Sich individuell fit halten.
* Ihre Karriere beenden.

Ein Spieler ohne Verein ist nicht automatisch kostenlos.

Er verlangt ein angemessenes Gehalt und gegebenenfalls einen Unterschriftsbonus.

⸻

4. VERBORGENES POTENZIAL UND TALENTSYSTEM

4.1 Hidden Potential

Jeder Spieler erhält bei der Generierung ein festgelegtes maximales Entwicklungspotenzial.

Wertebereich: 40–100.

Dieser Wert ist für den Manager nicht direkt einsehbar.

Das Potenzial bleibt über die Karriere grundsätzlich fest.

Veränderungen durch besondere Ereignisse sind nur in Ausnahmefällen erlaubt und müssen nachvollziehbar sein.

4.2 Potenzialklassen

Potenzial	Interne Klasse
40–60	Durchschnitt
61–70	Solide
71–80	Überdurchschnittlich
81–89	Sehr talentiert
90–94	Aussergewöhnlich
95–100	Generationstalent

4.3 Häufigkeitsverteilung

Weltweit generierte Spieler erhalten ungefähr folgende Potenzialverteilung:

Potenzialklasse	Anteil
Durchschnitt	40 %
Solide	28 %
Überdurchschnittlich	18 %
Sehr talentiert	9 %
Aussergewöhnlich	4 %
Generationstalent	1 %

Diese Verteilung bezieht sich auf den generierten Spielerpool und wird für die Weltbevölkerung angepasst.

Die höchste Klasse muss sehr selten bleiben.

4.4 Sichtbare Talentindikatoren

Der Manager sieht keine Potenzialzahl.

Stattdessen erhält er Tags:

Tag	Mögliche interne Einschätzung
Talent	Solide Entwicklung möglich
Interessantes Talent	Überdurchschnittliche Entwicklung
Grosses Talent	Sehr gute Entwicklungschance
Supertalent	Aussergewöhnliche Entwicklung möglich
Ausnahmetalent	Potenzial für Weltklasse
Generationstalent	Potenzial für eine historische Karriere

Die Tags sind probabilistisch.

Ein Supertalent kann sich als Enttäuschung entwickeln.

Ein Spieler ohne Tag kann später ein Weltstar werden.

4.5 Scouting-Ungenauigkeit

Die Schätzung wird mit einem Fehlerbereich berechnet.

Beispiel:

Ein Spieler mit tatsächlichem Potenzial 92 könnte vom Scout als 82–96 eingeschätzt werden.

Je besser der Scout und je länger das Scouting, desto kleiner wird der Fehlerbereich.

Der Manager erhält nur die verbale Einschätzung und nicht den exakten internen Wert.

4.6 Weltstar-Wahrscheinlichkeit

Ein Spieler wird nicht automatisch ein Weltstar, nur weil er ein hohes Potenzial besitzt.

Entscheidend sind:

* Potenzial.
* Entwicklungsgeschwindigkeit.
* Trainingsqualität.
* Spielpraxis.
* Moral.
* Fitness.
* Persönlichkeit.
* Verletzungen.
* Karriereentscheidungen.

Das System muss sicherstellen, dass ein Weltstar eine seltene Entwicklung bleibt.

⸻

5. SPIELERENTWICKLUNG UND ALTERUNG

5.1 Grundprinzip

Spieler entwickeln sich kontinuierlich über die Saison.

Die Entwicklung erfolgt auf Ebene einzelner Attribute und nicht ausschliesslich über den Overall.

Ein Spieler kann beispielsweise seine Schnelligkeit verbessern, während seine Ausdauer gleich bleibt.

5.2 Altersabhängige Entwicklung

Alter	Entwicklungsfaktor
16–18	1.35
19–21	1.25
22–24	1.10
25–27	0.85
28–30	0.55
31–33	0.25
34–36	-0.30
37+	-0.65

Diese Faktoren sind Multiplikatoren der jeweiligen Entwicklungsberechnung und keine direkten Attributänderungen.

5.3 Entwicklungsformel

Jedes Attribut erhält einen eigenen Entwicklungswert.

Grundformel:

Development = AgeFactor × PotentialFactor × TrainingFactor × PlayingTimeFactor × MoraleFactor × ProfessionalismFactor

Die Berechnung erfolgt über einen saisonalen Entwicklungswert.

Die tatsächliche Attributänderung wird durch die Differenz zwischen aktuellem Attribut und verborgenem Entwicklungslimit beeinflusst.

Ein Spieler mit Overall 50 und Potenzial 90 hat grundsätzlich mehr Entwicklungsspielraum als ein Spieler mit Overall 80 und Potenzial 82.

5.4 Entwicklungslimit

Das verborgene Potenzial darf nicht als einfacher Overall-Cap verwendet werden.

Stattdessen besitzt jeder Spieler eine interne Attribut-Entwicklungsgrenze, die aus seinem Potenzial und seinem individuellen Spielerprofil abgeleitet wird.

So kann ein Spieler mit hohem Potenzial beispielsweise technisch hervorragend, aber körperlich nur durchschnittlich werden.

5.5 Spielpraxis

Spielpraxis beeinflusst die Entwicklung.

Saisonspielzeit	Entwicklungsfaktor
0–5 %	0.50
6–20 %	0.75
21–40 %	0.90
41–65 %	1.00
66–85 %	1.08
86–100 %	1.10

Sehr hohe Spielzeit bringt nur einen begrenzten zusätzlichen Entwicklungsvorteil.

Überbelastung kann gleichzeitig Fitness und Verletzungsrisiko negativ beeinflussen.

5.6 Leistungsentwicklung

Spieler können sich auch negativ entwickeln.

Mögliche Gründe:

* Fehlende Spielpraxis.
* Schlechte Trainingsqualität.
* Niedrige Moral.
* Wiederholte Verletzungen.
* Schlechte Fitness.
* Unprofessionelles Verhalten.
* Altersbedingter Abbau.

5.7 Spielerkarriere

Spieler erhalten individuelle Karriereziele.

Diese werden durch Ereignisse und persönliche Entwicklungen beeinflusst.

Mögliche Ziele:

* Stammspieler werden.
* Höhere Liga erreichen.
* International spielen.
* Mehr Gehalt verdienen.
* Einen Titel gewinnen.
* Beim Heimatverein bleiben.
* Karriere beenden.

Die Ziele müssen bei Spielerentscheidungen berücksichtigt werden.

⸻

6. FITNESS, MORAL UND FORM

6.1 Fitness

Fitness wird auf einer Skala von 0–100 dargestellt.

Fitness	Status
90–100	Vollständig fit
80–89	Gut
70–79	Leicht erschöpft
60–69	Erschöpft
40–59	Stark erschöpft
0–39	Nicht spielfähig

Fitness beeinflusst die Matchleistung.

Ab einem Wert von 80 gibt es nur geringe Leistungseinbussen.

Unter 70 werden Leistung und Verletzungsrisiko zunehmend negativ beeinflusst.

6.2 Fitnessregeneration

Fitness regeneriert abhängig von:

* Trainingsintensität.
* Regeneration.
* Spielbelastung.
* Medizinischer Betreuung.
* Spielerattributen.
* Alter.

6.3 Moral

Moral wird auf einer Skala von 0–100 dargestellt.

Wert	Bedeutung
0–20	Sehr unzufrieden
21–40	Unzufrieden
41–55	Neutral
56–70	Zufrieden
71–85	Sehr zufrieden
86–100	Hervorragende Moral

Moral wird beeinflusst durch:

* Spielzeit.
* Ergebnisse.
* Vertragsstatus.
* Gehalt.
* Teamrolle.
* Managerkommunikation.
* Spielerbeziehungen.
* Persönliche Ziele.

6.4 Form

Die Form wird aus den letzten fünf Pflichtspielen abgeleitet.

Jeder Spieler erhält einen Formwert von 0–100.

Die Form beeinflusst die aktuelle Matchleistung, aber nicht direkt das langfristige Potenzial.

Ein Spieler kann einen niedrigen Overall besitzen und aufgrund guter Form trotzdem sehr gut spielen.

⸻

7. TEAMCHEMIE UND SPIELERBEZIEHUNGEN

7.1 Grundprinzip

Teamchemie ist ein eigenständiger Wert zwischen 0 und 100.

Sie muss unabhängig von der individuellen Spielerqualität berechnet werden.

7.2 Teamchemie-Faktoren

Faktor	Gewicht
Individuelle Spielerbeziehungen	25 %
Gemeinsame Spielpraxis	20 %
Mannschaftshierarchie	15 %
Moral und Zufriedenheit	15 %
Taktische Eingespieltheit	15 %
Integration und Kommunikation	10 %

Gesamt: 100 %.

7.3 Spielerbeziehungen

Jede Spielerbeziehung erhält einen Wert von -100 bis +100.

Wert	Beziehung
-100 bis -60	Starke Antipathie
-59 bis -25	Konflikt
-24 bis +24	Neutral
+25 bis +59	Gute Beziehung
+60 bis +100	Freundschaft

Nicht jeder Spieler muss mit jedem anderen Spieler eine Beziehung besitzen.

Die Anzahl relevanter Beziehungen soll aus Performancegründen begrenzt werden.

Besonders wichtig sind:

* Spieler derselben Positionsgruppe.
* Häufig gemeinsam eingesetzte Spieler.
* Führungsspieler.
* Kapitän.
* Neue Spieler.
* Spieler mit bestehenden Konflikten.

7.4 Beziehungsgenerierung

Bei der Spielweltgenerierung werden erste Beziehungen zufällig erzeugt.

Wahrscheinlichkeit:

* 15 % positive Beziehung.
* 70 % neutrale Beziehung.
* 15 % negative Beziehung.

Die Persönlichkeit modifiziert diese Wahrscheinlichkeiten.

7.5 Beziehungsentwicklung

Beziehungen verändern sich durch:

* Gemeinsame Einsätze.
* Gemeinsame Erfolge.
* Gemeinsame Trainings.
* Konflikte.
* Interviews.
* Vertragsentscheidungen.
* Positionskonkurrenz.

Beziehungsänderungen sollen langsam erfolgen.

Ein einzelnes Spiel darf normalerweise keine langjährige Freundschaft zerstören.

7.6 Teamchemie-Massnahmen

Massnahme	Möglicher Effekt
Trainingslager	+1 bis +5 Chemie
Gemeinsames Training	+1 bis +3
Teamevent	+1 bis +4
Konfliktgespräch	-3 bis +5
Kapitänswechsel	-3 bis +4
Neuzugang integrieren	-2 bis +3

Alle Werte sind mögliche Effekte, keine Garantien.

Massnahmen haben Zeit- oder Geldkosten.

7.7 Einfluss auf die Match Engine

Teamchemie beeinflusst die Mannschaftsleistung.

Teamchemie	Leistungsmodifikator
0–20	-5 %
21–40	-3 %
41–55	-1 %
56–70	0 %
71–85	+2 %
86–100	+4 %

Diese Modifikatoren beziehen sich auf den Teamleistungswert, nicht auf die Overall-Werte einzelner Spieler.

7.8 Taktische Eingespieltheit

Die taktische Eingespieltheit ist ein separater Wert von 0–100.

Sie steigt durch:

* Training.
* Wiederholte Formation.
* Gemeinsame Spielpraxis.
* Taktische Stabilität.

Neue Spieler und Formationswechsel können sie reduzieren.

⸻

8. TRAINING UND ENTWICKLUNG

8.1 Trainingsbereiche

Jede Trainingseinheit besitzt einen Schwerpunkt.

* Ausdauer.
* Kraft.
* Geschwindigkeit.
* Technik.
* Passspiel.
* Abschluss.
* Defensive.
* Taktik.
* Standards.
* Teamchemie.
* Regeneration.

8.2 Trainingsintensität

Intensität	Trainingsfortschritt	Ermüdung	Verletzungsrisiko
Niedrig	0.65	Gering	Gering
Normal	1.00	Normal	Normal
Hoch	1.30	Hoch	Erhöht

8.3 Trainingsqualität

Trainingsqualität hängt ab von:

* Trainerqualität.
* Trainingszentrum.
* Manager-Skills.
* Trainingsplan.
* Spielermentalität.

Die Trainingsqualität wird zwischen 0.5 und 1.5 normalisiert.

8.4 Trainingslager

Trainingslager kosten Geld und Zeit.

Mögliche Effekte:

* Fitnessaufbau.
* Teamchemie.
* Taktische Eingespieltheit.
* Moral.
* Verletzungsrisiko bei hoher Intensität.

Der Manager muss ein Trainingslager nicht zwingend durchführen.

8.5 Individuelles Training

Jeder Spieler kann einen individuellen Trainingsfokus erhalten.

Der Fokus erhöht den Entwicklungsanteil der relevanten Attribute.

Beispiel:
Ein Stürmer trainiert Abschluss.

Das Trainingssystem muss berücksichtigen, dass zu viele individuelle Schwerpunkte die Gesamtentwicklung verwässern können.

⸻

9. MANAGER-XP UND SKILLTREE

9.1 XP-System

Der Manager sammelt Erfahrungspunkte.

XP werden für relevante Aktivitäten vergeben.

Aktivität	XP
Pflichtspiel absolviert	5
Sieg	10
Unentschieden	5
Niederlage	2
Saisonabschluss	25
Saisonziele erreicht	30–100
Spieler erfolgreich entwickelt	10–30
Erfolgreicher Transfer	5–20
Aufstieg	100
Pokalsieg	75
Meisterschaft	150
Internationaler Titel	200

XP-Belohnungen dürfen nicht mehrfach für dasselbe Ereignis vergeben werden.

9.2 Skillpunkte

Skillpunkte werden durch Manager-Level freigeschaltet.

Vorschlag:

* Level 1: Startmanager.
* Level 2: 1 Skillpunkt.
* Level 3: 1 Skillpunkt.
* Level 4: 1 Skillpunkt.
* Danach alle zwei Level: 1 zusätzlicher Skillpunkt.

Skillpunkte bleiben dauerhaft erhalten.

9.3 Levelsystem

Der XP-Bedarf steigt mit dem Level.

Grundformel:

XP_NextLevel = 100 × Level^1.35

Die Levelberechnung muss langfristig funktionieren.

Es soll keine harte Obergrenze geben.

9.4 Skilltree-Kategorien

Sieben Kategorien:

1. Taktik.
2. Scouting.
3. Transfers.
4. Führung.
5. Training.
6. Wirtschaft.
7. Medien.

9.5 Skillkosten

Stufe	Skillpunkte
Stufe 1	1
Stufe 2	2
Stufe 3	3
Stufe 4	4
Stufe 5	5

Höhere Stufen benötigen die vorherige Stufe.

Einige Skills benötigen zusätzlich bestimmte Manager-Level.

9.6 Skilltree-Balancing

Die Skill-Effekte sollen moderat bleiben.

Beispiele:

Scouting:

* Stufe 1: +3 % Genauigkeit.
* Stufe 2: +5 % Scoutinggeschwindigkeit.
* Stufe 3: +5 % Potenzialerkennung.
* Stufe 4: +10 % internationale Reichweite.
* Stufe 5: Zusätzliche Talentindikatoren.

Taktik:

* Stufe 1: +2 % taktische Eingespieltheit.
* Stufe 2: +3 % Gegneranalyse.
* Stufe 3: +3 % taktische Anpassung.
* Stufe 4: Bessere In-Game-Entscheidungen.
* Stufe 5: Erweiterte taktische Analyse.

Die Gesamtwirkung einer Kategorie soll stark, aber nicht spielentscheidend sein.

9.7 Aktive Fähigkeiten

Aktive Fähigkeiten können einmal pro Spiel, Woche oder Saison verwendet werden.

Beispiele:

* Motivationsrede.
* Intensive Gegneranalyse.
* Konfliktgespräch.
* Transferüberzeugung.

Aktive Fähigkeiten dürfen keine garantierten Siege oder Transfers erzeugen.

⸻

10. ARBEITSLOSIGKEIT UND WEITERBILDUNG

10.1 Arbeitslosigkeit

Ein entlassener Manager behält sämtliche Erfahrung und Skills.

Er verliert nur seine aktuelle Vereinsposition.

10.2 Weiterbildungsbereiche

* Taktik.
* Scouting.
* Führung.
* Training.
* Wirtschaft.
* Medien.

10.3 Weiterbildungskosten

Jede Weiterbildung benötigt Zeit und kann Geld kosten.

Weiterbildung	Dauer	Effekt
Grundlagenkurs	1 Woche	Kleine XP-Menge
Fachseminar	2 Wochen	Mittlere XP-Menge
Intensivkurs	4 Wochen	Hohe XP-Menge
Expertenlehrgang	8 Wochen	Sehr hohe XP-Menge

Die Weiterbildung darf nicht unbegrenzt wiederholt werden, um innerhalb weniger Monate sämtliche Skills freizuschalten.

Es gelten:

* Zeitliche Begrenzung.
* Kursvoraussetzungen.
* Wiederholungsbeschränkungen.
* Abnehmende Erträge bei identischen Kursen.

10.4 Jobangebote

Die Chance auf ein Jobangebot hängt ab von:

* Reputation.
* Erfahrung.
* Skilltree.
* Vereinsgrösse.
* Ligastärke.
* Aktuellen offenen Stellen.
* Saisonphase.

Ein Verein prüft den Manager anhand seiner eigenen Anforderungen.

Ein kleiner Verein kann einen erfahrenen Manager ablehnen, wenn dessen Gehaltsforderungen oder Ambitionen nicht passen.

10.5 Bewerbungen

Der Manager kann:

* Auf offene Stellen warten.
* Sich aktiv bewerben.
* Verhandlungen führen.
* Angebote ablehnen.

Ein Manager kann auch während einer laufenden Saison übernommen werden.

⸻

11. SCOUTING

11.1 Scout-Attribute

Jeder Scout besitzt:

* Overall.
* Talentbewertung.
* Attributbewertung.
* Regionalkenntnisse.
* Erfahrung.
* Gehaltsforderung.

11.2 Scoutingdauer

Dauer	Informationsqualität
1 Woche	Erste Einschätzung
2 Wochen	Grundlegende Bewertung
4 Wochen	Gute Bewertung
8 Wochen	Sehr genaue Bewertung

11.3 Scoutinggenauigkeit

Die Qualität hängt von Scout und Manager ab.

Grundformel:

ScoutingAccuracy = ScoutQuality × ManagerSkill × TimeFactor

Die Genauigkeit wird auf 0–100 begrenzt.

11.4 Scoutingfehler

Selbst ein hervorragender Scout darf sich irren.

Es soll immer eine gewisse Unsicherheit bestehen.

Das verborgene Potenzial darf niemals direkt angezeigt werden.

11.5 Regionale Unterschiede

Jede Region besitzt:

* Unterschiedliche Spielerprofile.
* Unterschiedliche Gehaltsniveaus.
* Unterschiedliche Marktwerte.
* Unterschiedliche Scoutingkosten.

Diese Unterschiede sollen den Transfermarkt abwechslungsreich gestalten, aber keine Region grundsätzlich überlegen machen.

⸻

12. TRANSFERS UND MARKTWERT

12.1 Marktwertberechnung

Der Marktwert eines Spielers hängt von folgenden Faktoren ab:

* Overall.
* Alter.
* Potenzial.
* Vertragslaufzeit.
* Liga.
* Reputation.
* Form.
* Nachfrage.
* Nationalität.
* Verletzungshistorie.

12.2 Grundwert

Ein Basiswert wird aus dem Overall berechnet.

Beispielhafte Ausgangswerte:

Overall	Basis-Marktwert
40	25’000
45	50’000
50	100’000
55	200’000
60	400’000
65	750’000
70	1’500’000
75	3’000’000
80	7’000’000
85	15’000’000
90	30’000’000
95	60’000’000
100	100’000’000

Werte sind in der konfigurierten Spielwährung angegeben.

12.3 Altersmultiplikator

Alter	Multiplikator
16–18	1.30
19–21	1.40
22–24	1.30
25–27	1.10
28–30	0.90
31–33	0.65
34+	0.40

12.4 Potenzialmultiplikator

Der Manager kennt das Potenzial nicht.

Der Transfermarkt kann jedoch indirekt auf Talente aufmerksam werden.

Die interne Marktwertberechnung darf daher einen begrenzten Potenzialfaktor berücksichtigen.

Ein Spieler mit hohem Potenzial kann teurer werden, wenn seine Leistungen und seine Reputation steigen.

12.5 Vertragslaufzeit

Kurze Restlaufzeiten reduzieren den Marktwert.

Beispielsweise:

* Mehr als 3 Jahre: voller Marktwert.
* 2 Jahre: 90 %.
* 1 Jahr: 70 %.
* 6 Monate: 45 %.
* Vertragsende: ablösefrei.

Diese Werte sind Richtwerte und werden durch Verhandlungen und Nachfrage modifiziert.

12.6 Transferverhandlungen

Der Verkäufer besitzt einen Mindestpreis.

Der Käufer besitzt ein maximales Budget.

Beide Parteien können verhandeln.

Der Abschluss hängt ab von:

* Marktwert.
* Finanzsituation.
* Spielerwunsch.
* Vereinsreputation.
* Manager-Skills.
* Vertragsdauer.
* Nachfrage.

12.7 Spielergehalt

Das Gehalt wird anhand von Overall, Liga, Alter und Reputation berechnet.

Jeder Spieler besitzt eine individuelle Gehaltsvorstellung.

Die KI darf nicht beliebig hohe Gehälter zahlen.

12.8 Gehaltsgefüge

Spieler vergleichen ihre Gehälter mit vergleichbaren Teamkollegen.

Ein Spieler mit Overall 75 kann unzufrieden werden, wenn ein Neuzugang mit Overall 70 deutlich mehr verdient.

Das beeinflusst Moral und Teamchemie.

⸻

13. FINANZSYSTEM

13.1 Einnahmen

Jeder Verein besitzt Einnahmequellen:

* Ticketverkäufe.
* Sponsoring.
* TV-Gelder.
* Transfers.
* Preisgelder.
* Merchandising.
* Internationale Wettbewerbe.

13.2 Ausgaben

* Spielergehälter.
* Trainergehälter.
* Transferkosten.
* Prämien.
* Scouting.
* Training.
* Trainingslager.
* Stadionkosten.
* Einrichtungen.

13.3 Transferbudget

Das Transferbudget ist nicht identisch mit dem Kontostand.

Der Vorstand legt fest, wie viel Geld für Transfers zur Verfügung steht.

Das Budget hängt ab von:

* Finanzlage.
* Vereinszielen.
* Saisonergebnissen.
* Reputation.
* Verschuldung.

13.4 Finanzielle Stabilität

Jeder Verein erhält einen Finanzstatus:

* Sehr stabil.
* Stabil.
* Angespannt.
* Kritisch.
* Zahlungsunfähig.

Finanzielle Probleme können Konsequenzen haben:

* Transferbeschränkungen.
* Gehaltskürzungen.
* Spielerverkäufe.
* Investoren.
* Punktabzüge als konfigurierbares Ereignis.

13.5 Finanzbalancing

Die Einnahmen müssen sich nach Liga und Vereinsgrösse unterscheiden.

Ein Aufsteiger darf nicht automatisch über dasselbe Budget wie ein etablierter Erstligist verfügen.

Internationale Preisgelder sollen attraktiv sein, aber keine sofortige finanzielle Überlegenheit garantieren.

⸻

14. MATCH ENGINE

14.1 Grundprinzip

Die Match Engine simuliert jedes Spiel.

Sie berücksichtigt:

* Teamstärke.
* Spielerattribute.
* Formation.
* Taktik.
* Teamchemie.
* Fitness.
* Moral.
* Form.
* Heimvorteil.
* Gegner.
* Zufall.

Die Berechnung soll ereignisbasiert erfolgen.

14.2 Teamstärke

Die Teamstärke wird aus der Startelf berechnet.

Grundgewichtung:

Bereich	Gewicht
Startelf	80 %
Ersatzbank	10 %
Teamchemie	4 %
Taktische Eingespieltheit	3 %
Moral	3 %

Die Startelf wird positionsabhängig gewichtet.

Torwart, Abwehr, Mittelfeld und Angriff erhalten eigene Teilwerte.

14.3 Situativer Spielerwert

Der Matchwert jedes Spielers wird berechnet aus:

MatchRating = Overall × FitnessFactor × MoraleFactor × FormFactor × TacticalFactor × PositionFactor

Die Faktoren werden begrenzt, damit keine extreme Über- oder Unterbewertung entsteht.

Empfohlene Grenzen:

* FitnessFactor: 0.75–1.05.
* MoraleFactor: 0.95–1.05.
* FormFactor: 0.95–1.05.
* TacticalFactor: 0.90–1.10.
* PositionFactor: 0.75–1.00.

Teamchemie wird separat auf Mannschaftsebene angewendet.

14.4 Heimvorteil

Die Heimmannschaft erhält einen moderaten Vorteil.

Startwert:

HomeAdvantage = +3 % Teamleistung

Der Effekt kann abhängig von Stadion, Fanbasis und Wettbewerbsart variieren.

14.5 Taktische Wechselwirkungen

Taktiken dürfen nicht einfach als feste Leistungsboni funktionieren.

Sie sollen gegeneinander wirken.

Beispiele:

* Hohes Pressing kann gegen langsamen Spielaufbau effektiv sein.
* Konter können gegen hoch stehende Abwehrreihen gefährlich sein.
* Ballbesitz kann gegen tief stehende Mannschaften Vorteile haben.
* Lange Bälle können gegen hohes Pressing hilfreich sein.

Die Effektivität muss anhand der tatsächlichen Spielerattribute berechnet werden.

14.6 Torwahrscheinlichkeit

Die Match Engine erzeugt Chancen und berechnet deren Qualität.

Eine Chance besitzt einen xG-Wert zwischen 0 und 1.

Der xG-Wert hängt ab von:

* Position.
* Schusswinkel.
* Abschlussfähigkeit.
* Gegnerdruck.
* Torwartqualität.
* Art der Chance.

Die Torwahrscheinlichkeit wird aus xG und einer begrenzten situativen Modifikation berechnet.

14.7 Spielereignisse

Die Engine simuliert:

* Torchancen.
* Tore.
* Karten.
* Verletzungen.
* Auswechslungen.
* Standards.
* Taktische Änderungen.

Ereignisse werden zeitlich sortiert und als Matchbericht dargestellt.

14.8 Matchzufall

Zufall soll vorhanden sein, aber kontrolliert.

Ein Aussenseiter soll eine realistische Chance auf einen Sieg besitzen.

Ein deutlich stärkeres Team darf trotzdem häufiger gewinnen.

Die Engine muss langfristig statistisch überprüfbar sein.

14.9 Matchbewertungen

Jeder Spieler erhält eine Bewertung zwischen 1 und 10.

Ausgangswert: 6.0.

Einflussfaktoren:

* Tore.
* Vorlagen.
* Torchancen.
* Defensivaktionen.
* Fehler.
* Spielzeit.
* Positionsleistung.
* Teamresultat.

⸻

15. VERLETZUNGEN

15.1 Verletzungswahrscheinlichkeit

Verletzungen entstehen durch:

* Matchbelastung.
* Trainingsintensität.
* Ermüdung.
* Alter.
* Verletzungshistorie.
* Physische Attribute.

15.2 Verletzungstypen

Verletzung	Typische Ausfallzeit
Leichte Muskelverletzung	3–7 Tage
Zerrung	1–3 Wochen
Bänderverletzung	3–8 Wochen
Knochenverletzung	4–12 Wochen
Schwere Langzeitverletzung	3–9 Monate

15.3 Verletzungsmanagement

Die medizinische Abteilung beeinflusst:

* Diagnosequalität.
* Regeneration.
* Rückfallrisiko.
* Rehabilitationsdauer.

Verletzungen sollen unangenehm, aber nicht übermässig häufig auftreten.

⸻

16. EVENT ENGINE

16.1 Ereignistypen

Die Event Engine verwaltet:

* Spielerereignisse.
* Medienereignisse.
* Vereinsereignisse.
* Transferereignisse.
* Finanzereignisse.
* Verletzungen.
* Rivalitäten.
* Seltene Überraschungen.

16.2 Event-Wahrscheinlichkeiten

Events werden nicht vollständig zufällig ausgewählt.

Sie müssen anhand der aktuellen Spielsituation gewichtet werden.

Beispiel:

Ein Spieler, der unzufrieden mit seiner Spielzeit ist, hat eine höhere Wahrscheinlichkeit, eine Beschwerde auszulösen.

Ein Verein mit finanziellen Problemen hat eine höhere Wahrscheinlichkeit für finanzielle Krisenereignisse.

16.3 Event-Struktur

Jedes Event benötigt:

* Eindeutige ID.
* Ereignistyp.
* Titel.
* Beschreibung.
* Beteiligte Spieler oder Vereine.
* Auslöser.
* Wahrscheinlichkeit.
* Antwortmöglichkeiten.
* Konsequenzen.
* Zeitstempel.
* Bearbeitungsstatus.

16.4 Konsequenzen

Entscheidungen verändern die tatsächlichen Spielwerte.

Beispielsweise:

* Moral.
* Teamchemie.
* Finanzen.
* Reputation.
* Spielerbeziehungen.
* Vereinsvertrauen.

Ein Event darf nicht nur einen Nachrichtentext erzeugen.

16.5 Ereignisfrequenz

Als Ausgangspunkt:

* 1–3 relevante Events pro Woche.
* 1–2 Medienanfragen pro Monat.
* Seltene grössere Krisen.
* Situationsabhängige Events bei Transfers und Verletzungen.

Die Frequenz muss durch die Saisonphase modifiziert werden.

Während der Transferperiode treten mehr Transferereignisse auf.

⸻

17. WETTBEWERBE UND LIGASYSTEM

17.1 Nationale Ligen

Jede Liga erhält:

* Eigenen Spielplan.
* Tabelle.
* Punktewertung.
* Auf- und Abstiegsregeln.
* Saisonabschluss.

Die Anzahl der Vereine wird aus der jeweiligen Liga-Konfiguration geladen.

17.2 Nationale Pokale

Jede Liga besitzt einen eigenen Pokalwettbewerb.

Grundprinzip:

* K.-o.-System.
* Zufällige Auslosung.
* Verlängerung.
* Elfmeterschiessen.
* Pokalsieger.
* Preisgeld.

Der Wettbewerb wird parallel zur Meisterschaft ausgespielt.

17.3 Diamond League

Die Diamond League ist der internationale Top-Wettbewerb.

Teilnahme abhängig von:

* Ligaposition.
* Länderkoeffizient.
* Qualifikation.
* Vorjahresergebnissen.

17.4 Gold League

Die Gold League ist der zweite internationale Wettbewerb.

Sie nimmt Vereine auf, die sich nicht für die Diamond League qualifiziert haben.

17.5 Länderkoeffizient

Jedes Land erhält einen Koeffizienten.

Dieser verändert sich durch internationale Leistungen.

Der Koeffizient bestimmt die zukünftige Anzahl der Startplätze.

17.6 Preisgeld

Diamond League:

* Hohe Teilnahmeprämien.
* Zusätzliche Prämien für Siege.
* Höhere Prämien für spätere Runden.
* Besonders hohes Preisgeld für den Titel.

Gold League:

* Niedrigere Teilnahmeprämien.
* Moderate Siegprämien.
* Preisgeld für Finalisten und Sieger.

Die finanziellen Unterschiede sollen spürbar sein.

⸻

18. KI-TRANSFER- UND VEREINSLOGIK

18.1 KI-Vereinstypen

Jeder Verein erhält eine strategische Ausrichtung:

* Ausbildungsverein.
* Sparverein.
* Ambitionierter Aufsteiger.
* Traditionsverein.
* Wohlhabender Spitzenverein.
* Internationaler Spitzenverein.

18.2 KI-Transferstrategie

Die KI berücksichtigt:

* Kaderlücken.
* Finanzen.
* Spielerqualität.
* Alter.
* Potenzial.
* Gehalt.
* Saisonziele.

18.3 KI-Verkaufsentscheidungen

Die KI verkauft Spieler abhängig von:

* Vertragslaufzeit.
* Angebotshöhe.
* Finanzieller Situation.
* Spielerzufriedenheit.
* Kaderbreite.
* Ersatzmöglichkeiten.

18.4 KI-Aufstellung

Die KI wählt eine Mannschaft anhand von:

* Overall.
* Fitness.
* Form.
* Moral.
* Position.
* Taktik.
* Verletzungen.
* Sperren.

Die KI darf nicht immer automatisch die elf Spieler mit dem höchsten Overall einsetzen.

18.5 KI-Wirtschaft

Jeder Verein muss innerhalb seiner finanziellen Möglichkeiten handeln.

Die KI darf keine unbegrenzten Budgets besitzen.

Sie muss langfristige Verpflichtungen berücksichtigen.

⸻

19. MANAGERKARRIERE UND VEREINSWECHSEL

19.1 Manager-Reputation

Reputation wird von 0–100 dargestellt.

Sie steigt durch:

* Titel.
* Aufstiege.
* Erreichen von Zielen.
* Spielerentwicklung.
* Vereinsentwicklung.
* Internationale Erfolge.

Sie sinkt durch:

* Entlassungen.
* Verfehlte Saisonziele.
* Finanzielle Fehlentscheidungen.
* Wiederholte sportliche Misserfolge.

19.2 Vereinsangebote

Vereine bewerten Manager anhand ihrer Anforderungen.

Ein kleiner Verein benötigt möglicherweise einen erfahrenen Aufstiegstrainer.

Ein Spitzenverein verlangt eine hohe Reputation und nachweisbare Titel.

19.3 Loyalität

Der Manager kann bei seinem Verein bleiben.

Langjährige Loyalität kann positive Effekte auf:

* Fanvertrauen.
* Vereinsreputation.
* Managerreputation.
* Vereinsführung.

haben.

19.4 Entlassung

Die Entlassung hängt von mehreren Faktoren ab:

* Saisonziele.
* Tabellenplatz.
* Letzte Ergebnisse.
* Fanvertrauen.
* Vereinsführung.
* Finanzielle Situation.

Eine schlechte Phase darf nicht automatisch zur Entlassung führen.

Die Entscheidung muss nachvollziehbar sein.

⸻

20. ZEITSYSTEM UND SAISONABLAUF

20.1 Zeitsteuerung

Die Spielzeit wird tageweise simuliert.

Der Spieler kann:

* Einen Tag vorspulen.
* Bis zum nächsten Event vorspulen.
* Bis zum nächsten Spiel vorspulen.
* Eine Woche vorspulen.

20.2 Unterbrechungen

Vor wichtigen Ereignissen stoppt die Simulation.

Beispielsweise:

* Transferangebot.
* Vertragsforderung.
* Verletzung.
* Spieltag.
* Managerangebot.
* Medienanfrage.

20.3 Saisonwechsel

Bei einem Saisonwechsel:

* Spieler altern.
* Attribute werden aktualisiert.
* Verträge laufen aus.
* Neue Jugendspieler entstehen.
* KI-Transfers werden durchgeführt.
* Wettbewerbe werden neu ausgelost.
* Ligen werden neu strukturiert.
* Auf- und Abstiege werden angewendet.
* Manager-XP werden vergeben.

Der Spielstand darf nicht zurückgesetzt werden.

⸻

21. BALANCING ÜBER MEHRERE SAISONS

21.1 Langzeitsimulation

Das Spiel muss über mindestens zehn Saisons getestet werden.

Dabei sind folgende Punkte zu prüfen:

* Spielerpopulation.
* Anzahl der Weltstars.
* Durchschnittliche Spielerqualität.
* Marktwertentwicklung.
* Gehaltsentwicklung.
* Finanzielle Stabilität.
* Transferaktivität.
* Ligabalance.
* Internationale Wettbewerbe.
* Managerkarrieren.

21.2 Inflation

Die Wirtschaft darf nicht unkontrolliert wachsen.

Marktwerte, Gehälter und Preisgelder müssen sich in einem kontrollierten Verhältnis entwickeln.

Eine moderate wirtschaftliche Inflation kann berücksichtigt werden.

21.3 Spielerpopulation

Neue Talente entstehen regelmässig.

Gleichzeitig beenden ältere Spieler ihre Karriere.

Die Gesamtpopulation muss stabil bleiben.

21.4 Weltstar-Balance

Weltstars müssen selten bleiben.

Nicht jede Saison darf eine grosse Anzahl an Spielern mit Overall 90+ hervorbringen.

21.5 Transfermarkt-Balance

Der Markt muss genügend Spieler anbieten.

Es darf aber nicht so viele hochwertige Spieler geben, dass kleine Vereine problemlos Weltklassespieler verpflichten können.

⸻

22. TESTSTRATEGIE UND ABNAHMEKRITERIEN

22.1 Unit Tests

Jede zentrale Berechnung benötigt eigene Tests.

Beispiele:

* Overall-Berechnung.
* Marktwertberechnung.
* Skilltree-Kosten.
* Spielerentwicklung.
* Fitnessregeneration.
* Teamchemie.
* Matchwahrscheinlichkeit.
* Transferverhandlungen.

22.2 Simulationstests

Es müssen automatisierte Langzeitsimulationen durchgeführt werden.

Beispiele:

* 100 vollständige Saisons mit unterschiedlichen Seeds.
* 10 Managerkarrieren mit unterschiedlichen Skilltree-Schwerpunkten.
* 50 simulierte Transferperioden.
* 1000 simulierte Spiele zur Prüfung der Ergebnisverteilung.

22.3 Plausibilitätsprüfungen

Beispiele:

* Ein Verein mit höherem Overall gewinnt langfristig häufiger als ein schwächerer Verein.
* Teamchemie beeinflusst die Leistung messbar.
* Spieler entwickeln sich nicht unbegrenzt.
* Weltstars bleiben selten.
* Die KI geht nicht regelmässig bankrott.
* Die Gehälter steigen nicht unkontrolliert.
* Der Manager kann arbeitslos bleiben, ohne dass seine Karriere endet.
* Pokalwettbewerbe werden korrekt abgeschlossen.
* Internationale Startplätze werden korrekt vergeben.

22.4 Performance

Die gesamte Fussballwelt muss effizient simuliert werden.

Die KI muss nicht jede Entscheidung mit derselben Komplexität wie der menschliche Manager berechnen.

Die Ergebnisse müssen aber konsistent sein.

⸻

23. ZENTRALE BALANCING-KONFIGURATION

Claude muss eine zentrale Konfigurationsdatei erstellen.

Diese enthält mindestens:

PlayerConfig

* Attributskala.
* Overall-Gewichtungen.
* Altersverteilung.
* Potenzialverteilung.
* Spielerpopulation.

DevelopmentConfig

* Altersfaktoren.
* Trainingsfaktoren.
* Spielzeitfaktoren.
* Entwicklungslimits.
* Alterungsraten.

ChemistryConfig

* Teamchemie-Gewichtungen.
* Beziehungseffekte.
* Integrationsfaktoren.
* Matchleistungsmodifikatoren.

ManagerConfig

* XP-Belohnungen.
* Levelkurve.
* Skillpunkte.
* Skilltree-Kosten.
* Weiterbildungskosten.

TransferConfig

* Marktwertkurve.
* Altersmultiplikatoren.
* Vertragsmultiplikatoren.
* Gehaltsberechnung.
* Verhandlungswahrscheinlichkeiten.

MatchConfig

* Teamstärke.
* Heimvorteil.
* Taktikmodifikatoren.
* Chancenberechnung.
* Torwahrscheinlichkeiten.
* Zufallsfaktoren.

InjuryConfig

* Verletzungswahrscheinlichkeiten.
* Verletzungstypen.
* Ausfallzeiten.
* Regeneration.

EventConfig

* Eventfrequenz.
* Eventwahrscheinlichkeiten.
* Konsequenzen.
* Seltenheitsstufen.

CompetitionConfig

* Ligagrössen.
* Punktewertung.
* Pokalregeln.
* Internationale Wettbewerbe.
* Auf- und Abstiegsregeln.
* Länderkoeffizienten.

EconomyConfig

* Einnahmen.
* Ausgaben.
* Gehaltsbudgets.
* Transferbudgets.
* Preisgelder.
* Wirtschaftsinflation.

⸻

24. ABSCHLIESSENDE ANWEISUNGEN AN CLAUDE

Diese Game Mechanics & Balancing Bible ist die verbindliche Grundlage für die Implementierung der Spielsimulation.

Folgende Regeln sind zwingend:

1. Implementiere die Formeln nicht direkt im Frontend.
2. Trenne sämtliche Simulation Engines voneinander.
3. Verwende zentrale Konfigurationswerte.
4. Dokumentiere jede Berechnung.
5. Erstelle Tests für alle wichtigen Formeln.
6. Verwende reproduzierbare Zufallszahlen für Simulationstests.
7. Vermeide willkürliche Sonderregeln.
8. Achte auf langfristiges Balancing.
9. Berücksichtige sämtliche Abhängigkeiten zwischen den Systemen.
10. Ändere die definierten Werte nicht ohne nachvollziehbare Begründung.

Wenn eine Formel technisch oder spielerisch verbessert werden muss, dokumentiere:

* Ursprüngliche Formel.
* Problem.
* Neue Formel.
* Auswirkungen auf andere Systeme.
* Testergebnisse.

Die Balance darf iterativ verbessert werden.

Die Spielmechaniken müssen dabei aber konsistent bleiben.

Das Ziel ist eine glaubwürdige, dynamische Fussballwelt, in der sportliche Qualität, strategische Entscheidungen, Spielerpersönlichkeiten, Teamchemie und Zufall gemeinsam über Erfolg und Misserfolg entscheiden.