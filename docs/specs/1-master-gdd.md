FOOTBALL MANAGER SIMULATION

MASTER GAME DESIGN & DEVELOPMENT BRIEFING

Version 2.0 – Claude Coding Handover
Projektstart: Saison 2026/2027
Genre: Football Management Simulation / Career RPG / Economic Simulation
Plattform: Browsergame / Web-App
Entwicklungsansatz: Modular Vibe Coding

⸻

TEIL A – GAME VISION

1. Die Spielidee

Entwickle ein tiefgehendes, langfristig spielbares Fussball-Manager-Game, in dem der Spieler die Rolle eines professionellen Fussballmanagers übernimmt.

Der Spieler beginnt seine Karriere im Sommer 2026 bei einem zufällig zugewiesenen, schwachen Verein einer selbst gewählten unteren Liga.

Seine Aufgabe ist es, den Verein sportlich, wirtschaftlich und strukturell weiterzuentwickeln.

Das Spiel soll eine Mischung aus folgenden Genres sein:

* Football Manager: Kaderplanung, Transfers, Taktik und Spielsimulation.
* Wirtschaftssimulation: Vereinsfinanzen, Budgets, Investitionen und wirtschaftliche Entscheidungen.
* Karriere-RPG: Manager-XP, Skilltree, Reputation, Jobangebote und Karriereentwicklung.
* Story-Simulation: Spielerpersönlichkeiten, Beziehungen, Medien, Konflikte und zufällige Ereignisse.

Das Spiel soll über viele Saisons funktionieren und eine eigene, dynamische Fussballwelt erzeugen.

Es gibt kein festes Spielende.

2. Die wichtigsten Spielprinzipien

2.1 Entscheidungen haben Konsequenzen

Jede relevante Managerentscheidung soll Auswirkungen auf andere Spielsysteme haben.

Beispiele:

* Ein teurer Transfer beeinflusst das Finanzbudget, die Gehaltsstruktur und die Teamchemie.
* Ein junger Spieler erhält Spielzeit, entwickelt sich aber möglicherweise langsamer, wenn er unter zu grossem Druck steht.
* Ein öffentliches Interview kann die Fans begeistern, aber gleichzeitig einen Spieler verärgern.
* Ein Trainingslager kann die Eingespieltheit erhöhen, aber auch Ermüdung und Konflikte verursachen.
* Ein erfolgreicher Manager kann bessere Jobangebote erhalten und gleichzeitig seinen bisherigen Verein verlieren.

2.2 Keine zwei Karrieren sollen gleich verlaufen

Die Spielwelt muss dynamisch sein.

Zufällige Ereignisse, Spielerentwicklungen, Transfers, Trainerwechsel, Rivalitäten, Verletzungen und unerwartete sportliche Erfolge sollen jede Karriere einzigartig machen.

2.3 Der Manager ist die zentrale Spielfigur

Der Spieler übernimmt keine direkte Kontrolle über die Fussballer auf dem Platz.

Er entscheidet über:

* Kader.
* Transfers.
* Training.
* Taktik.
* Aufstellungen.
* Teamdynamik.
* Vereinsentwicklung.
* Finanzen.
* Medienarbeit.
* Karriereentscheidungen.

Die Umsetzung erfolgt durch die simulierten Spieler, Trainerstäbe und Vereine.

2.4 Langfristige Motivation

Der Spieler soll immer ein nächstes Ziel haben:

* Den Klassenerhalt schaffen.
* Aufsteigen.
* Den Pokal gewinnen.
* International spielen.
* Ein Talent entdecken und entwickeln.
* Einen Verein wirtschaftlich stabilisieren.
* Einen Traditionsverein zurück an die Spitze führen.
* Eine Managerlegende werden.

⸻

TEIL B – FUSSBALLWELT

3. Länder und Ligensystem

Die Spielwelt basiert auf real existierenden Fussballmärkten, verwendet aber ausschliesslich fiktive Namen.

Es dürfen keine echten Vereinsnamen, Spielernamen, Wettbewerbsnamen oder Logos verwendet werden.

Die Spielwelt soll sich strukturell und sportlich möglichst realistisch an ihren Vorbildern orientieren.

3.1 Länder für den Spielstart

Folgende vier Länder sind Pflichtbestandteil:

Spielland	Reales Vorbild	Liga-Struktur
Albion	England	Premier League und untere englische Ligen
Germania	Deutschland	Bundesliga und untere deutsche Ligen
Helvetia	Schweiz	Super League und untere Schweizer Ligen
Iberia	Spanien	La Liga und untere spanische Ligen

Die Namen sind Platzhalter für die Spielwelt und können bei der Umsetzung kreativ weiterentwickelt werden.

3.2 Ligagrössen

WICHTIG: Die Anzahl Vereine pro Liga muss sich an der jeweiligen realen Vorbildliga orientieren.

Keine künstliche Vereinheitlichung auf beispielsweise zehn Vereine pro Liga.

Beispiele für die Orientierung:

Land	Liga	Anzahl Vereine
Germania	1. Liga	18
Germania	2. Liga	18
Germania	3. Liga	20
Albion	1. Liga	20
Albion	2. Liga	24
Albion	3. Liga	24
Albion	4. Liga	24
Iberia	1. Liga	20
Iberia	2. Liga	22
Helvetia	1. Liga	12
Helvetia	2. Liga	10
Helvetia	3. Liga	18

Dies sind Orientierungswerte. Die tatsächliche Ligagrösse soll für die Saison 2026/27 anhand der entsprechenden Vorbildstruktur konfiguriert werden.

Weitere Ligen können später ergänzt werden.

3.3 Ligastruktur und Auf-/Abstieg

Jede Liga benötigt:

* Eigenen Spielplan.
* Eigene Tabelle.
* Eigene Regeln.
* Eigene Aufstiegsplätze.
* Eigene Abstiegsplätze.
* Eigene Wettbewerbsregeln.
* Eigene Vereinsziele.
* Eigene wirtschaftliche Rahmenbedingungen.

Die Regeln sollen konfigurierbar sein und nicht fest in der Match Engine hinterlegt werden.

3.4 Fiktive Vereine

Jeder Verein bekommt:

* Individuellen Namen.
* Vereinslogo.
* Vereinsfarben.
* Stadion.
* Stadionkapazität.
* Gründungsjahr.
* Reputation.
* Fanbasis.
* Finanzielle Situation.
* Vereinsphilosophie.
* Saisonziele.
* Kader.
* Historie.

Die Vereine sollen sich klar voneinander unterscheiden.

Beispielhafte Vereinspersönlichkeiten:

* Kleiner Ausbildungsverein.
* Traditionsverein mit grosser Fanbasis.
* Finanzschwacher Verein.
* Ambitionierter Aufsteiger.
* Wohlhabender Grossverein.
* Verein mit starkem Nachwuchs.
* Verein mit internationaler Ausrichtung.

⸻

4. Wettbewerbe

Das Spiel benötigt nationale und internationale Wettbewerbe.

4.1 Nationale Ligameisterschaften

Jede Liga besitzt eine reguläre Meisterschaft.

Die Spielmodi orientieren sich an den jeweiligen Vorbildern:

* Hin- und Rückrunde.
* Punktewertung.
* Torverhältnis.
* Tabellenplatzierung.
* Auf- und Abstieg.
* Saisonabschluss.

Die Spielplanerstellung muss die tatsächliche Anzahl der Vereine berücksichtigen.

4.2 Nationale Pokalwettbewerbe

Jede einzelne Liga erhält einen eigenen Pokalwettbewerb.

Beispiele:

* Albion Premier Cup.
* Germania Bundesliga Cup.
* Germania 2. Liga Cup.
* Helvetia Super Cup.
* Iberia Premier Cup.

Jeder Pokalwettbewerb ist zunächst auf die Vereine der entsprechenden Liga beschränkt.

Spielmodus:

* K.-o.-System.
* Zufällige Auslosung.
* Einzelspiele.
* Optional später Hin- und Rückspiele.
* Verlängerung und Elfmeterschiessen.
* Pokalsieger erhält Reputation, Preisgeld und einen Titel.

Der Pokal muss parallel zur Liga stattfinden.

4.3 Diamond League – Internationaler Top-Wettbewerb

Die Diamond League ist der prestigeträchtigste internationale Clubwettbewerb und orientiert sich an der Champions League.

Teilnahme:

* Qualifikation über die nationale Liga.
* Anzahl Startplätze abhängig von der Länder- und Liga-Reputation.
* Qualifikationsrunden für kleinere Ligen.
* Direkte Teilnahme für stärkere Ligen.

Wettbewerbsstruktur:

* Qualifikation.
* Liga- bzw. Gruppenphase.
* Tabelle.
* K.-o.-Phase.
* Halbfinale.
* Finale.

Der genaue Modus soll konfigurierbar sein.

4.4 Gold League – Internationaler zweiter Wettbewerb

Die Gold League orientiert sich an der Europa League.

Sie bietet internationalen Wettbewerb für Vereine, die sich nicht für die Diamond League qualifiziert haben.

Wettbewerbsstruktur:

* Qualifikation.
* Liga- bzw. Gruppenphase.
* Tabelle.
* K.-o.-Phase.
* Halbfinale.
* Finale.

4.5 Internationale Qualifikation

Die Qualifikation für Diamond und Gold League muss dynamisch erfolgen.

Berücksichtige:

* Nationale Ligaposition.
* Länderkoeffizient.
* Vorjahresergebnisse.
* Pokalsieger, sofern die Wettbewerbsregeln dies vorsehen.
* Qualifikationsrunden.

Jedes Land erhält einen eigenen Koeffizienten, der sich über mehrere Saisons verändern kann.

Erfolgreiche internationale Vereine steigern langfristig die Reputation ihres Landes.

4.6 Wettbewerbsbelohnungen

Jeder Wettbewerb bietet:

* Preisgeld.
* Reputation.
* Faninteresse.
* Medienaufmerksamkeit.
* Spielerreputation.
* Potenziell steigende Marktwerte.

Die Diamond League soll deutlich prestigeträchtiger und finanziell attraktiver sein als die Gold League.

⸻

TEIL C – MANAGER UND KARRIERE

5. Manager erstellen und Karrierebeginn

Der Spieler erstellt seinen eigenen Manager.

Stammdaten:

* Vorname.
* Nachname.
* Alter.
* Nationalität.
* Managerprofil.
* Ausgangserfahrung.

5.1 Managerprofile

Mögliche Startprofile:

Profil	Vorteil
Taktiker	Verbesserte taktische Analyse
Talentsucher	Verbesserte Scouting-Qualität
Motivator	Verbesserte Moral und Teamchemie
Verhandler	Bessere Transfer- und Vertragsverhandlungen
Allrounder	Ausgeglichene Startfähigkeiten

Diese Profile beeinflussen den Einstieg, ersetzen aber nicht den späteren Skilltree.

5.2 Startbedingungen

* Startjahr: 2026.
* Startliga wird vom Spieler ausgewählt.
* Startverein wird zufällig zugewiesen.
* Der Verein befindet sich im unteren Bereich der gewählten Liga.
* Schwacher bis durchschnittlicher Kader.
* Begrenzte finanzielle Möglichkeiten.
* Realistische Saisonziele.

Der Startverein soll eine interessante Herausforderung darstellen.

⸻

6. Manager-XP und Reputation

Diese Werte müssen getrennt behandelt werden.

Manager-XP

XP repräsentieren die gesammelte Erfahrung.

XP erhält der Manager beispielsweise durch:

* Absolvierte Spiele.
* Erreichte Saisonziele.
* Erfolgreiche Transfers.
* Spielerentwicklung.
* Aufstiege.
* Pokalsiege.
* Titel.
* Erfolgreiche Krisenbewältigung.

Manager-Reputation

Reputation beschreibt den Ruf des Managers in der Fussballwelt.

Einflussfaktoren:

* Sportliche Erfolge.
* Vereinsentwicklung.
* Medienpräsenz.
* Internationale Erfolge.
* Spielerförderung.
* Finanzielle Kompetenz.
* Langfristige Vereinsführung.

Reputation beeinflusst:

* Jobangebote.
* Vereinsinteresse.
* Spielerinteresse.
* Verhandlungsposition.
* Vertrauen der Vereinsführung.

⸻

7. Manager-Skilltree – Pflichtsystem

Der Manager-Skilltree ist ein zentrales und dauerhaftes Karriereelement.

Dieses System muss bereits im MVP vorhanden sein.

Der Skilltree ermöglicht eine individuelle Spezialisierung des Managers.

7.1 Grundprinzip

Der Manager erhält durch Erfahrung Skillpunkte.

Diese können im Skilltree eingesetzt werden.

Der Manager soll sich über viele Saisons weiterentwickeln können.

Es darf nicht möglich sein, bereits zu Beginn alle Fähigkeiten zu maximieren.

Der Skilltree soll verschiedene Entwicklungsrichtungen bieten.

7.2 Skilltree-Kategorien

A. Taktik

Mögliche Fähigkeiten:

* Bessere taktische Analyse.
* Schnellere taktische Eingespieltheit.
* Verbesserte Formationsanpassung.
* Bessere Gegneranalyse.
* Verbesserte Matchvorbereitung.
* Bessere In-Game-Entscheidungen.

B. Scouting

Mögliche Fähigkeiten:

* Höhere Scouting-Genauigkeit.
* Schnellere Talentsuche.
* Bessere Potenzialeinschätzung.
* Günstigere Scouting-Aufträge.
* Bessere Entdeckung unbekannter Talente.
* Verbesserte internationale Scouting-Reichweite.

C. Transfers und Verhandlungen

Mögliche Fähigkeiten:

* Bessere Ablöseverhandlungen.
* Bessere Gehaltsverhandlungen.
* Höhere Erfolgswahrscheinlichkeit bei Transfers.
* Bessere Spielerüberzeugung.
* Verbesserte Vertragsverhandlungen.
* Bessere Einschätzung von Marktwerten.

D. Führung und Teamchemie

Mögliche Fähigkeiten:

* Bessere Motivation.
* Schnellere Teamchemieentwicklung.
* Konfliktmanagement.
* Verbesserte Integration neuer Spieler.
* Bessere Kapitänsauswahl.
* Höhere Akzeptanz von schwierigen Entscheidungen.

E. Training und Entwicklung

Mögliche Fähigkeiten:

* Effizientere Trainingseinheiten.
* Schnellere Spielerentwicklung.
* Bessere individuelle Trainingsplanung.
* Geringeres Verletzungsrisiko.
* Bessere Regeneration.
* Verbesserte Talentförderung.

F. Wirtschaft und Vereinsführung

Mögliche Fähigkeiten:

* Bessere Budgetplanung.
* Günstigere Vertragsabschlüsse.
* Bessere Sponsorenverhandlungen.
* Verbesserte Finanzanalyse.
* Effizientere Investitionen.
* Bessere Krisenbewältigung.

G. Medien und Reputation

Mögliche Fähigkeiten:

* Bessere Medienkommunikation.
* Besserer Umgang mit Druck.
* Höhere Reputation durch Medienarbeit.
* Bessere Fanbeziehungen.
* Konfliktvermeidung.
* Höhere Akzeptanz bei der Vereinsführung.

7.3 Skilltree-Struktur

Jede Kategorie besitzt mehrere Skillstufen.

Beispiel:

Scouting:

* Stufe 1: Grundlegende Talentsuche.
* Stufe 2: Genauere Spielerbewertungen.
* Stufe 3: Bessere Potenzialerkennung.
* Stufe 4: Internationale Talentsuche.
* Stufe 5: Elite-Scouting.

Höhere Stufen setzen niedrigere Stufen und genügend Skillpunkte voraus.

Einige Fähigkeiten können zusätzliche Voraussetzungen besitzen.

7.4 Spezialisierung

Der Manager soll nicht alles gleichzeitig maximieren können.

Dadurch entstehen unterschiedliche Managerpersönlichkeiten.

Beispiel:
Ein Manager spezialisiert sich auf Taktik und Training und ist deshalb ein hervorragender Entwickler von Mannschaften.

Ein anderer Manager ist ein Spezialist für Scouting und Transfers.

Beide können erfolgreich sein, aber auf unterschiedlichen Wegen.

7.5 Passive und aktive Fähigkeiten

Der Skilltree soll zwei Arten von Fähigkeiten enthalten:

Passive Fähigkeiten:
Wirken dauerhaft, beispielsweise bessere Scouting-Genauigkeit.

Aktive Fähigkeiten:
Können gezielt eingesetzt werden, beispielsweise eine spezielle Motivationsansprache vor einem wichtigen Spiel.

Aktive Fähigkeiten können begrenzte Einsatzmöglichkeiten oder Abklingzeiten besitzen.

7.6 Skilltree-Reset

Optional kann später eine kostenpflichtige Umspezialisierung integriert werden.

Für den MVP genügt ein dauerhaftes Entwicklungssystem ohne Reset.

⸻

8. Arbeitslosigkeit und Weiterbildung

Ein entlassener Manager ist nicht aus dem Spiel.

Arbeitslosigkeit ist ein vollwertiger Teil der Karriere.

8.1 Arbeitsloser Manager

Nach einer Entlassung:

* Der Manager behält seine XP.
* Der Manager behält seine Reputation.
* Bereits freigeschaltete Skills bleiben erhalten.
* Der Manager kann sich auf neue Stellen bewerben.
* Vereine können von sich aus Interesse zeigen.
* Der Manager kann aktiv auf Angebote warten.

8.2 Weiterbildung

Während der Arbeitslosigkeit kann der Manager Weiterbildungen absolvieren.

Mögliche Weiterbildungen:

Weiterbildung	Effekt
Taktikseminar	Taktik-XP
Scouting-Lehrgang	Scouting-XP
Führungsausbildung	Führungs-XP
Trainingskurs	Trainings-XP
Finanzmanagement	Wirtschafts-XP
Medienkurs	Medien-XP

Weiterbildungen können:

* Zeit kosten.
* Skillpunkte oder XP erzeugen.
* Geld kosten.
* Die Reputation leicht verbessern.
* Voraussetzung für höhere Skillstufen sein.

Die Weiterbildungen dürfen nicht unbegrenzt und sofort verfügbar sein. Es soll ein sinnvolles Zeit- und Fortschrittssystem geben.

8.3 Neue Jobangebote

Während der Arbeitslosigkeit können Angebote entstehen.

Die Wahrscheinlichkeit hängt ab von:

* Reputation.
* Erfahrung.
* Managerfähigkeiten.
* Offenen Trainerstellen.
* Vereinszielen.
* Aktueller Saisonphase.

Ein Manager mit hoher Reputation kann Angebote von stärkeren Vereinen erhalten.

Ein Manager mit geringer Reputation muss gegebenenfalls wieder in einer unteren Liga beginnen.

⸻

TEIL D – SPIELER UND MANNSCHAFT

9. Spieler als individuelle Charaktere

Jeder Spieler ist ein eigenständiger Charakter.

Spieler haben nicht nur sportliche Attribute, sondern auch:

* Persönlichkeit.
* Karriereziele.
* Beziehungen.
* Moral.
* Teamrolle.
* Vertrag.
* Entwicklungspotenzial.
* Verletzungshistorie.

10. Spielerattribute

Alle Fähigkeiten werden auf einer Skala von 1–100 dargestellt.

Technisch

* Passspiel.
* Schusstechnik.
* Ballkontrolle.
* Dribbling.
* Flanken.
* Kopfball.
* Zweikampf.
* Defensivverhalten.

Mental

* Übersicht.
* Entscheidungen.
* Stellungsspiel.
* Konzentration.
* Aggressivität.
* Führungsqualität.
* Teamfähigkeit.
* Einsatzbereitschaft.

Physisch

* Geschwindigkeit.
* Beschleunigung.
* Ausdauer.
* Kraft.
* Sprungkraft.
* Beweglichkeit.

Torhüter

* Reflexe.
* Stellungsspiel.
* Fangsicherheit.
* Eins-gegen-eins.
* Abschläge.
* Strafraumbeherrschung.

10.1 Overall

Jeder Spieler erhält einen Overall-Wert zwischen 1 und 100.

Der Overall wird positionsabhängig aus den relevanten Fähigkeiten berechnet.

Beispielsweise zählen für einen Stürmer Abschluss, Positionierung und Geschwindigkeit stärker als defensive Attribute.

Der Overall darf nicht sämtliche Fähigkeiten ersetzen.

Zwei Spieler mit identischem Overall können unterschiedliche Stärken und Schwächen haben.

⸻

11. Verborgenes Potenzial und Weltstar-System

Eine der wichtigsten Spielmechaniken: Das tatsächliche Karrierepotenzial eines Spielers ist von Beginn an festgelegt, aber für den Manager nicht direkt einsehbar.

Jeder Spieler erhält bei der Generierung ein verborgenes Potenzial.

Beispiel:

Ein 17-jähriger Spieler besitzt:

* Aktuellen Overall: 52.
* Verborgenes maximales Potenzial: 96.

Ein anderer 17-jähriger Spieler besitzt:

* Aktuellen Overall: 52.
* Verborgenes maximales Potenzial: 69.

Beide erscheinen zunächst gleich stark.

Ihre langfristige Entwicklung kann jedoch völlig unterschiedlich verlaufen.

11.1 Potenzialklassen

Intern werden Spieler in Potenzialklassen eingeteilt:

Interne Klasse	Potenzial
Durchschnitt	40–60
Solide	61–70
Überdurchschnittlich	71–80
Sehr talentiert	81–89
Aussergewöhnlich	90–94
Generationstalent	95–100

Diese exakten Werte dürfen dem Manager nicht angezeigt werden.

11.2 Sichtbare Talentindikatoren

Der Manager kann anhand verschiedener Hinweise eine Einschätzung erhalten.

Mögliche Tags:

* Talent.
* Interessantes Talent.
* Grosses Talent.
* Supertalent.
* Ausnahmetalent.
* Generationstalent.

Weitere mögliche Hinweise:

* Überdurchschnittliche Entwicklung.
* Herausragende technische Fähigkeiten.
* Ungewöhnliche Spielintelligenz.
* Herausragende Trainingsleistungen.
* Besonders hohe Entwicklungsfähigkeit.

11.3 Unsicherheit

Die Talentindikatoren sind nicht vollständig zuverlässig.

Ein Spieler mit dem Tag “Supertalent” muss nicht zwingend ein Weltstar werden.

Ein Spieler ohne besonderen Tag kann sich unerwartet entwickeln.

Die Einschätzung hängt ab von:

* Scoutqualität.
* Scoutingdauer.
* Manager-Skills.
* Alter.
* Bisheriger Entwicklung.
* Trainingsleistungen.

11.4 Verborgene Entwicklung

Das Potenzial ist kein garantiert erreichbarer Overall.

Die tatsächliche Entwicklung hängt zusätzlich ab von:

* Trainingsqualität.
* Spielpraxis.
* Fitness.
* Moral.
* Trainerqualität.
* Verletzungen.
* Persönlichkeit.
* Entwicklungskurve.

Das Potenzial ist die Obergrenze, nicht das Entwicklungsversprechen.

Ein Weltstar kann somit bereits in der Spielwelt existieren, ohne dass der Manager es weiss.

⸻

12. Spielerpersönlichkeiten

Jeder Spieler besitzt mehrere Persönlichkeitseigenschaften.

Mögliche Eigenschaften:

* Ehrgeizig.
* Loyal.
* Teamplayer.
* Egoistisch.
* Professionell.
* Sensibel.
* Führungsstark.
* Geldorientiert.
* Diszipliniert.
* Unberechenbar.
* Ehrgeizig.
* Bodenständig.

Diese Eigenschaften beeinflussen:

* Moral.
* Trainingsverhalten.
* Teamchemie.
* Vertragsforderungen.
* Reaktion auf Kritik.
* Spielzeitwünsche.
* Karriereziele.
* Konfliktverhalten.

Persönlichkeiten sollen sich teilweise im Spielverlauf verändern können.

⸻

13. Dynamische Spielerkarrieren

Jeder Spieler erhält eigene Karriereziele.

Beispiele:

* Ein 18-Jähriger möchte Stammspieler werden.
* Ein 25-Jähriger möchte in einer höheren Liga spielen.
* Ein 30-Jähriger möchte einen Titel gewinnen.
* Ein 32-Jähriger möchte seine Karriere beim Heimatverein beenden.
* Ein talentierter Spieler möchte international spielen.

Diese Ziele beeinflussen Transferentscheidungen und Spielerzufriedenheit.

Spieler können:

* Wechsel fordern.
* Vertragsverlängerungen ablehnen.
* Auf mehr Spielzeit bestehen.
* Ihre Ziele ändern.
* Ihre Karriere beenden.

13.1 Alterung und Karriereende

Spieler entwickeln sich nicht unbegrenzt nach oben.

Es muss ein altersabhängiges Entwicklungssystem geben.

Jüngere Spieler können sich schneller entwickeln, ältere Spieler erreichen irgendwann ihren Leistungszenit und bauen später ab.

Das Karriereende hängt unter anderem von Alter, Leistung und persönlichen Faktoren ab.

⸻

14. Spielerbeziehungen und Teamchemie

Teamchemie ist ein zentrales System.

Ein Team mit durchschnittlichen Spielern und guter Chemie soll gegen individuell stärkere Teams gewinnen können.

14.1 Beziehungen

Jeder Spieler kann Beziehungen zu anderen Spielern besitzen.

Mögliche Kategorien:

* Sehr gute Freundschaft.
* Freundschaft.
* Gute Beziehung.
* Neutral.
* Konkurrenz.
* Konflikt.
* Antipathie.

14.2 Beziehungen entstehen durch

* Gemeinsame Vergangenheit.
* Nationalität.
* Gemeinsame Sprache.
* Gemeinsame Spielpraxis.
* Gemeinsame Erfolge.
* Konkurrenz um Positionen.
* Gehaltsunterschiede.
* Persönlichkeitskonflikte.
* Ereignisse.

14.3 Teamchemie

Gesamtwert: 0–100.

Einflussfaktoren:

* Spielerbeziehungen.
* Taktische Eingespieltheit.
* Gemeinsame Spielpraxis.
* Mannschaftshierarchie.
* Moral.
* Zufriedenheit.
* Integration neuer Spieler.

14.4 Chemie verbessern

Der Manager kann:

* Trainingslager organisieren.
* Teambuilding durchführen.
* Spieler gemeinsam trainieren.
* Kapitän bestimmen.
* Konflikte moderieren.
* Spieler gezielt ansprechen.
* Rollen und Erwartungen definieren.

Jede Massnahme hat Kosten und nicht garantierte Effekte.

⸻

15. Mannschaftshierarchie

Jeder Spieler erhält eine Rolle:

* Teamleader.
* Führungsspieler.
* Stammspieler.
* Rotationsspieler.
* Ergänzungsspieler.
* Talent.

Die Rolle beeinflusst:

* Moral.
* Akzeptanz der Spielzeit.
* Teamchemie.
* Kabinenstimmung.
* Reaktionen auf Transfers.

Ein Führungsspieler kann negativ reagieren, wenn ein Neuzugang plötzlich ein deutlich höheres Gehalt erhält.

⸻

16. Kaderplanung und Positionssystem

Der Manager ist verantwortlich für einen ausgewogenen Kader.

Berücksichtigt werden:

* Startelf.
* Ersatzbank.
* Positionsabdeckung.
* Kaderbreite.
* Alter.
* Entwicklungspotenzial.
* Gehaltsstruktur.
* Teamchemie.
* Verletzungsanfälligkeit.

Vor jedem Spiel muss eine Aufstellung möglich sein.

Eine automatische Aufstellung ist als Option verfügbar, kann aber jederzeit manuell angepasst werden.

⸻

TEIL E – TRANSFERS, SCOUTING UND TRAINING

17. Transfermarkt

Der Transfermarkt muss vollständig simuliert werden.

Ablauf:

1. Spieler entdecken.
2. Spieler scouten.
3. Interesse anmelden.
4. Ablöse verhandeln.
5. Vertrag verhandeln.
6. Transfer abschliessen.

Mögliche Vertragsbestandteile:

* Grundgehalt.
* Laufzeit.
* Unterschriftsbonus.
* Einsatzprämien.
* Torprämien.
* Aufstiegsprämien.
* Ausstiegsklauseln.

Spieler entscheiden eigenständig, ob sie wechseln möchten.

Einflussfaktoren:

* Gehalt.
* Spielzeit.
* Liga.
* Vereinsreputation.
* Managerreputation.
* Karriereziele.
* Persönliche Präferenzen.
* Teamchemie.

18. Scouting

Der Manager kann Scouts einstellen und in verschiedene Regionen schicken.

Regionen:

* Westeuropa.
* Osteuropa.
* Skandinavien.
* Südamerika.
* Afrika.
* Asien.

Scouting-Aufträge:

* Position.
* Alter.
* Mindest-Overall.
* Talentindikator.
* Budget.
* Maximales Gehalt.
* Vertragsstatus.

Scouting-Ergebnisse werden schrittweise genauer.

Ein Scout mit hoher Qualität und ein Manager mit entsprechendem Skilltree können Potenziale besser einschätzen.

19. Jugendakademie

Jeder Verein besitzt eine Jugendakademie.

Die Qualität hängt ab von:

* Akademiestufe.
* Jugendtrainern.
* Vereinsreputation.
* Investitionen.
* Region.

Jedes Jahr werden neue Talente generiert.

Die Jugendakademie soll langfristig eine wichtige Quelle für eigene Spieler sein.

20. Training

Trainingsbereiche:

* Ausdauer.
* Kraft.
* Geschwindigkeit.
* Technik.
* Passspiel.
* Abschluss.
* Defensive.
* Standards.
* Taktik.
* Teamchemie.
* Regeneration.

Intensität:

* Niedrig.
* Normal.
* Hoch.

Hohe Intensität erhöht die Entwicklungsrate, aber auch Ermüdung und Verletzungsrisiko.

Individuelles Training muss möglich sein.

Spieler entwickeln sich aufgrund ihrer Fähigkeiten, ihres verborgenen Potenzials und ihrer Trainingsbedingungen.

⸻

TEIL F – TAKTIK UND MATCH ENGINE

21. Taktik

Grundformationen:

* 4-4-2.
* 4-3-3.
* 4-2-3-1.
* 3-5-2.
* 3-4-3.
* 5-3-2.

Spielstile:

* Ballbesitz.
* Konter.
* Pressing.
* Direktes Spiel.
* Ausgeglichen.

Mentalität:

* Sehr defensiv.
* Defensiv.
* Ausgeglichen.
* Offensiv.
* Sehr offensiv.

Weitere Einstellungen:

* Spieltempo.
* Pressinghöhe.
* Abwehrlinie.
* Passspiel.
* Zweikampfintensität.
* Flügelspiel.
* Konterverhalten.
* Standardsituationen.

Die taktische Eingespieltheit muss sich über die Saison verbessern.

22. Match Engine

Die Spiele werden vollständig simuliert.

Einflussfaktoren:

* Individuelle Spielerqualität.
* Positionskompatibilität.
* Formation.
* Taktik.
* Teamchemie.
* Fitness.
* Moral.
* Form.
* Heimvorteil.
* Gegnerstärke.
* Wetter und Platzverhältnisse.
* Zufall.

Die Simulation muss nachvollziehbar und ausgeglichen sein.

22.1 Spielverlauf

Das Match Center zeigt Ereignisse:

* Torchancen.
* Tore.
* Karten.
* Verletzungen.
* Auswechslungen.
* Taktische Veränderungen.
* Halbzeit.
* Spielende.

Beispiel:

12. Minute – Erste gute Chance für den FC Northbridge.
13. Minute – TOR! 0:1 nach einem schnellen Konter.
14. Minute – Gelbe Karte.
15. Minute – Verletzung des Innenverteidigers.
16. Minute – Taktische Umstellung auf 4-3-3.
17. Minute – Ausgleich!
18. Minute – Abpfiff.

22.2 Match-Statistiken

* Ergebnis.
* Ballbesitz.
* Torschüsse.
* Schüsse aufs Tor.
* Ecken.
* Fouls.
* Karten.
* xG.
* Spielerbewertungen.

Der Manager soll optional während des Spiels taktische Änderungen vornehmen können.

⸻

TEIL G – EREIGNISSE, MEDIEN UND RIVALITÄTEN

23. Dynamisches Event-System

Events sollen aus zwei Quellen entstehen:

1. Zufällige Ereignisse.
2. Situationsabhängige Ereignisse.

Beispiele:

* Verletzungen.
* Spielerbeschwerden.
* Vertragsforderungen.
* Kabinenkonflikte.
* Transferangebote.
* Sponsorenangebote.
* Finanzielle Probleme.
* Neue Investoren.
* Fanproteste.
* Spieler werden Eltern.
* Talente erhalten Auszeichnungen.

Jedes Event kann mehrere Antwortmöglichkeiten enthalten.

Die Antworten beeinflussen:

* Moral.
* Teamchemie.
* Reputation.
* Finanzen.
* Medien.
* Vereinsführung.
* Spielerbeziehungen.

Events müssen mit dem Spielzustand verknüpft sein.

Beispielsweise soll ein Spieler, der gerade eine Vertragsverlängerung abgelehnt hat, nicht am gleichen Tag durch ein Event als glücklich mit seinem Vertrag dargestellt werden.

24. Medienarbeit

Der Manager wird regelmässig interviewt.

Mögliche Situationen:

* Saisonstart.
* Nach Siegen.
* Nach Niederlagen.
* Vor Derbys.
* Bei Transfergerüchten.
* Bei Konflikten.
* Nach Titelgewinnen.
* Bei Entlassungsgerüchten.

Antworten beeinflussen:

* Medienreputation.
* Fanvertrauen.
* Spielermoral.
* Vertrauen der Vereinsführung.

25. Rivalitäten und Derbys

Vereine besitzen historische oder regionale Rivalitäten.

Rivalitäten können:

* Regional entstehen.
* Historisch vorgegeben sein.
* Durch sportliche Konkurrenz entstehen.
* Durch besondere Ereignisse ausgelöst werden.

Ein Derby soll eine besondere Bedeutung besitzen.

Mögliche Effekte:

* Höhere Fanerwartungen.
* Höheres Medieninteresse.
* Erhöhte Motivation.
* Zusätzlicher Druck.
* Besondere Matchatmosphäre.

Die Rivalitäten sollen über mehrere Saisons bestehen bleiben und sich verändern können.

26. Seltene Überraschungsereignisse

Es soll besonders seltene Events geben, die langfristig in Erinnerung bleiben.

Beispiele:

* Ein unbekannter 17-Jähriger entwickelt sich zum Ausnahmetalent.
* Ein Grossverein möchte den besten Spieler verpflichten.
* Ein Investor übernimmt den Verein.
* Ein Spieler wird Nationalspieler.
* Ein langjähriger Spieler beendet seine Karriere.
* Ein unerwarteter Pokallauf.
* Ein Aussenseiter gewinnt die Meisterschaft.
* Ein Spieler wird zum absoluten Publikumsliebling.

Diese Ereignisse dürfen selten, aber nicht unmöglich sein.

⸻

TEIL H – FINANZEN UND VEREINSENTWICKLUNG

27. Vereinsfinanzen

Jeder Verein besitzt ein eigenes Finanzsystem.

Wichtige Werte:

* Kontostand.
* Transferbudget.
* Gehaltsbudget.
* Monatliche Gehaltskosten.
* Einnahmen.
* Ausgaben.
* Schulden.
* Sponsoringeinnahmen.

Einnahmen:

* Ticketverkäufe.
* Sponsoring.
* TV-Gelder.
* Transfererlöse.
* Preisgelder.
* Merchandising.
* Internationale Wettbewerbe.

Ausgaben:

* Spielergehälter.
* Trainergehälter.
* Transfers.
* Prämien.
* Scouting.
* Training.
* Trainingslager.
* Stadionkosten.
* Jugendakademie.

Finanzielle Entscheidungen müssen langfristige Konsequenzen haben.

28. Langfristige Vereinsentwicklung

Der Manager soll seinen Verein nicht nur über Transfers verbessern können.

Investitionsmöglichkeiten:

Bereich	Möglicher Effekt
Jugendakademie	Bessere Nachwuchstalente
Scoutingnetzwerk	Bessere Talentsuche
Trainingszentrum	Höhere Trainingsqualität
Medizinische Abteilung	Bessere Regeneration und Verletzungsprävention
Trainerstab	Bessere Entwicklung und Taktik
Stadion	Mehr Zuschauer und Einnahmen

Investitionen kosten Geld und Zeit.

Die Verbesserungen sollen schrittweise erfolgen.

Der Spieler soll einen kleinen Verein langfristig zu einem professionell geführten Spitzenverein entwickeln können.

⸻

TEIL I – SPIELSTART UND SPIELERPOOL

29. Spielerpopulation

Die Spielwelt muss ausreichend Spieler enthalten, damit der Transfermarkt dynamisch funktioniert.

Jeder Verein erhält einen vollständigen Kader entsprechend der Liga und Vereinsstärke.

Zusätzlich müssen mindestens 150 weitere Spieler ausserhalb der regulären Vereinsmannschaften generiert werden.

29.1 Zusätzliche 150 Spieler

Diese Spieler werden auf zwei Arten in die Spielwelt eingebracht:

Gruppe A – Vereinslose Spieler

Spieler ohne aktuellen Verein, die bereits ab Spielstart verfügbar sind.

Sie können beispielsweise sein:

* Erfahrene Spieler.
* Junge Talente.
* Spieler mit auslaufenden Verträgen.
* Spieler ohne ausreichende Qualität für ihren bisherigen Verein.
* Spieler, die einen neuen Karriereweg suchen.

Gruppe B – Zukünftige Spieler

Spieler, die erst ab Jahr 3 in der Spielwelt erscheinen.

Diese Spieler sollen dynamisch generiert werden und können:

* Junge Talente sein.
* Internationale Nachwuchsspieler sein.
* Neu entdeckte Spieler sein.
* Später dem Transfermarkt hinzugefügt werden.

29.2 Verteilung

Die 150 Spieler sollen über:

* Alter.
* Position.
* Nationalität.
* Overall.
* Potenzial.
* Persönlichkeit.
* Gehaltsvorstellungen.

unterschiedlich verteilt werden.

Die Spieler dürfen nicht alle besonders stark oder besonders talentiert sein.

Es muss eine realistische Verteilung geben.

29.3 Generierungslogik

Jeder Spieler erhält eine eindeutige ID.

Spieler dürfen nicht doppelt existieren.

Neu generierte Spieler müssen:

* Einen Namen erhalten.
* Attribute besitzen.
* Eine Position besitzen.
* Ein verborgenes Potenzial erhalten.
* Eine Persönlichkeit besitzen.
* Einen Karriereverlauf erhalten.

Die Generation muss über mehrere Saisons funktionieren.

29.4 Spielerpool als strategisches Element

Der freie Spielermarkt soll für kleine Vereine besonders wichtig sein.

Ein kleiner Verein kann dadurch:

* Günstige Spieler verpflichten.
* Vertragslose Talente entdecken.
* Erfahrene Spieler als Führungsspieler holen.
* Spieler mit Entwicklungspotenzial finden.

⸻

TEIL J – SAISONABLAUF UND ZEITSYSTEM

30. Saisonstruktur

Start: Sommer 2026.

Eine Saison besteht aus:

1. Saisonvorbereitung.
2. Transferphase.
3. Trainingslager.
4. Testspiele.
5. Saisonbeginn.
6. Hinrunde.
7. Wintertransferphase.
8. Rückrunde.
9. Saisonfinale.
10. Saisonabschluss.

31. Zeitsteuerung

Der Spieler kontrolliert den Zeitfortschritt.

Mögliche Aktionen:

* Einen Tag simulieren.
* Bis zum nächsten Event simulieren.
* Bis zum nächsten Spiel simulieren.
* Eine Woche simulieren.
* Bis zum nächsten Spieltag simulieren.

Vor wichtigen Ereignissen muss die Simulation stoppen.

Beispiele:

* Transferangebot.
* Verletzung.
* Spielerbeschwerde.
* Vertragsentscheidung.
* Medienanfrage.
* Spieltag.

32. Saisonvorbereitung

Der Manager muss:

* Kader analysieren.
* Schwachstellen identifizieren.
* Spieler verkaufen.
* Spieler scouten.
* Transfers tätigen.
* Verträge verlängern.
* Training planen.
* Taktik festlegen.
* Trainingslager organisieren.
* Testspiele absolvieren.

33. Saisonabschluss

Am Ende der Saison:

* Tabellen abschliessen.
* Pokalwettbewerbe abschliessen.
* Internationale Wettbewerbe abschliessen.
* Auf- und Absteiger bestimmen.
* Saisonziele bewerten.
* Spielerstatistiken auswerten.
* Spieler entwickeln.
* Marktwerte aktualisieren.
* Verträge auslaufen lassen.
* Neue Jugendspieler generieren.
* Manager-XP vergeben.
* Skilltree-Fortschritt ermöglichen.
* Jobangebote generieren.

Danach beginnt die neue Saison.

⸻

TEIL K – KI UND LEBENDIGE FUSSBALLWELT

34. KI-Vereine

Alle nicht vom Spieler kontrollierten Vereine werden von einer KI gesteuert.

Die KI muss:

* Transfers tätigen.
* Verträge verlängern.
* Spieler aufstellen.
* Taktiken wählen.
* Spieler entwickeln.
* Auf Verletzungen reagieren.
* Saisonziele verfolgen.
* Trainer entlassen und einstellen.
* Finanzen verwalten.
* Auf- und Abstiege berücksichtigen.

Die KI soll unterschiedliche Vereinsstrategien besitzen.

Ein kleiner Ausbildungsverein handelt anders als ein internationaler Spitzenverein.

35. KI-Spieler

Auch Spieler sollen eigenständig handeln.

Sie können:

* Vertragsverlängerungen ablehnen.
* Wechselwünsche äussern.
* Karriereziele verfolgen.
* Auf Spielzeit reagieren.
* Konflikte auslösen.
* Ihre Karriere beenden.

36. Dynamische Fussballwelt

Die gesamte Fussballwelt muss über mehrere Saisons fortbestehen.

Dazu gehören:

* Vereinswechsel.
* Trainerwechsel.
* Spielerentwicklung.
* Spieleralterung.
* Neue Talente.
* Vereinsfinanzen.
* Ligakoeffizienten.
* Internationale Qualifikationen.
* Rivalitäten.
* Titelhistorie.

Die Welt darf nicht jedes Jahr zurückgesetzt werden.

⸻

TEIL L – USER INTERFACE UND DESIGN

37. Designrichtung

Das Interface soll sich wie ein professionelles Fussball-Management-Dashboard anfühlen.

Designprinzipien:

* Modern.
* Datenorientiert.
* Professionell.
* Dunkles Dashboard.
* Klare Typografie.
* Dezente Vereinsfarben.
* Übersichtliche Tabellen.
* Sinnvolle Diagramme.
* Wenig unnötige Animationen.

Die Bedienung muss auch bei vielen Informationen übersichtlich bleiben.

38. Hauptnavigation

Pflichtbereiche:

1. Dashboard.
2. Kader.
3. Taktik.
4. Training.
5. Transfers.
6. Scouting.
7. Finanzen.
8. Liga.
9. Pokal.
10. Diamond League.
11. Gold League.
12. Kalender.
13. Medien.
14. Karriere.
15. Skilltree.
16. Vereinsentwicklung.

39. Dashboard

Das Dashboard zeigt:

* Aktueller Verein.
* Liga.
* Tabellenposition.
* Kontostand.
* Transferbudget.
* Gehaltsbudget.
* Teamchemie.
* Mannschaftsmoral.
* Aktuelle Form.
* Nächstes Spiel.
* Letztes Ergebnis.
* Verletzte Spieler.
* Offene Events.
* Saisonziele.
* Aktuelle Nachrichten.

40. Spielerprofil

Jeder Spieler besitzt eine eigene Profilseite mit:

* Stammdaten.
* Attributen.
* Overall.
* Talentindikatoren.
* Marktwert.
* Vertrag.
* Entwicklungskurve.
* Statistiken.
* Moral.
* Fitness.
* Persönlichkeit.
* Beziehungen.
* Mannschaftshierarchie.
* Verletzungshistorie.
* Karriereverlauf.

Das tatsächliche Potenzial darf niemals direkt im Interface angezeigt werden.

41. Managerprofil

Das Managerprofil zeigt:

* Managername.
* Alter.
* Nationalität.
* XP.
* Reputation.
* Aktueller Verein.
* Karrierehistorie.
* Titel.
* Aufstiege.
* Entlassungen.
* Skilltree.
* Weiterbildungen.
* Aktuelle Jobangebote.

42. Skilltree-Interface

Der Skilltree soll visuell als verzweigtes System dargestellt werden.

Jede Kategorie besitzt:

* Eigenes Icon.
* Skillstufen.
* Beschreibung.
* Voraussetzungen.
* Kosten in Skillpunkten.
* Freigeschaltete Effekte.

Gesperrte Skills sind sichtbar, aber ihre Voraussetzungen werden erklärt.

⸻

TEIL M – TECHNISCHE ANFORDERUNGEN

43. Technologiestack

Empfohlener Stack:

Bereich	Technologie
Frontend	React
Sprache	TypeScript
Styling	Tailwind CSS
UI-Komponenten	Moderne React-Komponenten
Datenbank MVP	SQLite
Datenzugriff	Saubere Repository-/Service-Schicht
Spiellogik	Separate TypeScript Simulation Engine
Visualisierung	Charts und Tabellen
Persistenz	Lokale Datenbank
Entwicklung	Claude Code

Falls eine andere technische Lösung sinnvoller ist, soll Claude diese vor der Umsetzung begründen.

44. Architektur

Die Anwendung muss modular aufgebaut sein.

Folgende Engines sollen getrennt entwickelt werden:

1. Match Engine.
2. Player Development Engine.
3. Chemistry Engine.
4. Transfer Engine.
5. Scouting Engine.
6. Financial Engine.
7. Event Engine.
8. AI Manager Engine.
9. Competition Engine.
10. Season Engine.
11. Career Engine.
12. Skilltree Engine.
13. World Generation Engine.

Die Berechnungen müssen unabhängig vom Interface funktionieren.

Das Frontend zeigt die Ergebnisse der Simulation an, ist aber nicht selbst für die Spielregeln verantwortlich.

45. Datenmodell

Zentrale Datenobjekte:

* Manager.
* ManagerSkill.
* ManagerEducation.
* Club.
* Player.
* PlayerAttribute.
* PlayerPersonality.
* PlayerRelationship.
* PlayerCareerGoal.
* PlayerContract.
* PlayerInjury.
* League.
* Country.
* Competition.
* CompetitionSeason.
* Match.
* MatchEvent.
* Transfer.
* Scout.
* ScoutingAssignment.
* Event.
* Season.
* ClubFinance.
* ClubFacility.
* Rivalry.
* Standings.
* YouthGeneration.

Jedes Objekt benötigt eine eindeutige ID und klare Beziehungen zu anderen Objekten.

46. Simulationssicherheit

Wichtige technische Anforderungen:

* Zufallsgenerator mit Seed.
* Reproduzierbare Simulationen für Tests.
* Keine doppelten Spieler.
* Keine doppelten Spieltage.
* Keine ungültigen Transfers.
* Keine negativen Budgets ohne entsprechende Finanzierungslogik.
* Keine widersprüchlichen Spielerzustände.
* Keine mehrfach verarbeiteten Events.
* Korrekte Auf- und Abstiegsberechnung.
* Korrekte Wettbewerbsqualifikation.

47. Speichern und Laden

Der Spielstand muss dauerhaft gespeichert werden.

Der Manager muss jederzeit:

* Speichern.
* Laden.
* Karriere fortsetzen.

Wichtige Spielentscheidungen und Ereignisse müssen dauerhaft gespeichert werden.

Es muss ein Versionssystem für Spielstände geben, damit spätere Updates die bestehenden Karrieren nicht beschädigen.

⸻

TEIL N – MVP UND ENTWICKLUNGSSTRATEGIE

48. Definition des MVP

Der MVP muss bereits eine vollständige Saison spielbar machen.

Wichtig: Der MVP darf nicht auf eine reine UI-Demo reduziert werden.

Die Kernmechaniken müssen tatsächlich funktionieren.

Pflichtumfang MVP

Spielwelt

* Vier Länder.
* Mehrere Ligen pro Land.
* Realistische Ligagrössen.
* Fiktive Vereine.
* Fiktive Spieler.
* 150 zusätzliche vereinslose bzw. später erscheinende Spieler.

Wettbewerbe

* Nationale Meisterschaften.
* Eigener Pokal pro Liga.
* Diamond League.
* Gold League.
* Auf- und Abstieg.
* Internationale Qualifikation.

Manager

* Manager erstellen.
* Startliga auswählen.
* Zufälliger Verein.
* Manager-XP.
* Reputation.
* Vollständiger Skilltree.
* Entlassung.
* Vereinswechsel.
* Jobangebote.
* Weiterbildung während Arbeitslosigkeit.

Spieler

* Attribute.
* Overall.
* Verborgenes Potenzial.
* Talentindikatoren.
* Persönlichkeit.
* Karriereziele.
* Entwicklung.
* Alterung.
* Beziehungen.

Teammanagement

* Kader.
* Teamchemie.
* Moral.
* Hierarchie.
* Training.
* Taktik.
* Aufstellung.

Transfers

* Kaufen.
* Verkaufen.
* Verträge.
* Gehälter.
* Scouting.
* Vertragslose Spieler.

Spiele

* Match Engine.
* Spielereignisse.
* Resultate.
* Tabellen.
* Statistiken.
* Spielerbewertungen.

Dynamische Welt

* KI-Transfers.
* KI-Aufstellungen.
* Verletzungen.
* Events.
* Medienarbeit.
* Rivalitäten.
* Spielerkarrieren.

Vereinsführung

* Finanzen.
* Saisonziele.
* Investitionen.
* Jugendakademie.
* Trainingszentrum.

Karriere

* Saisonabschluss.
* Neue Saison.
* Jobangebote.
* Managerentwicklung.
* Langfristige Karrierehistorie.

⸻

TEIL O – KONKRETE ENTWICKLUNGSROADMAP

49. Entwicklungsphasen

Claude soll das Projekt schrittweise umsetzen.

Phase 1 – Technisches Fundament

* Projekt aufsetzen.
* Architektur definieren.
* Datenmodelle entwickeln.
* Datenbank einrichten.
* Spielstandsystem implementieren.
* World Generation Engine erstellen.
* Länder und Ligen generieren.
* Vereine und Spieler generieren.
* Manager erstellen.

Abnahmekriterium: Eine neue Karriere kann gestartet und gespeichert werden. Die gesamte Spielwelt wird korrekt generiert.

Phase 2 – Spieler und Kader

* Attribute.
* Overall.
* Verborgenes Potenzial.
* Talentindikatoren.
* Persönlichkeit.
* Beziehungen.
* Teamrollen.
* Spielerprofile.
* Kaderverwaltung.

Abnahmekriterium: Der Manager kann seinen Kader vollständig analysieren und verwalten.

Phase 3 – Manager und Skilltree

* XP-System.
* Reputation.
* Skilltree.
* Skillpunkte.
* Passive Fähigkeiten.
* Aktive Fähigkeiten.
* Weiterbildung.
* Arbeitslosigkeit.
* Jobangebote.

Abnahmekriterium: Die Managerkarriere kann unabhängig vom aktuellen Verein weiterentwickelt werden.

Phase 4 – Transfers und Scouting

* Transfermarkt.
* Vertragsverhandlungen.
* Spielerangebote.
* Verkauf.
* Vertragslose Spieler.
* Scouting.
* Scoutingberichte.
* Marktwerte.
* KI-Transfers.

Abnahmekriterium: Ein vollständiger Transfermarkt mit menschlichen und KI-gesteuerten Vereinen funktioniert.

Phase 5 – Teammanagement

* Teamchemie.
* Trainingssystem.
* Fitness.
* Moral.
* Hierarchie.
* Taktik.
* Aufstellung.
* Trainingslager.

Abnahmekriterium: Managerentscheidungen wirken sich nachweisbar auf die Mannschaft aus.

Phase 6 – Match Engine

* Spielplan.
* Matchsimulation.
* Matchereignisse.
* Statistiken.
* Spielerbewertungen.
* Tabellen.
* KI-Aufstellungen.

Abnahmekriterium: Eine vollständige Liga kann simuliert und ausgewertet werden.

Phase 7 – Wettbewerbe

* Nationale Pokale.
* Diamond League.
* Gold League.
* Qualifikationen.
* K.-o.-System.
* Internationale Tabellen.
* Preisgelder.

Abnahmekriterium: Sämtliche Wettbewerbe können über eine vollständige Saison gespielt werden.

Phase 8 – Events und Medien

* Verletzungen.
* Spielerereignisse.
* Medieninterviews.
* Konflikte.
* Vereinsereignisse.
* Rivalitäten.
* Überraschungsereignisse.

Abnahmekriterium: Das Spiel erzeugt nachvollziehbare und abwechslungsreiche Ereignisse.

Phase 9 – Wirtschaft und Vereinsentwicklung

* Finanzsystem.
* Einnahmen.
* Ausgaben.
* Budget.
* Sponsoring.
* Einrichtungen.
* Jugendakademie.
* Investitionen.

Abnahmekriterium: Der Verein kann über mehrere Saisons wirtschaftlich und strukturell entwickelt werden.

Phase 10 – Langzeitkarriere und Balancing

* Saisonwechsel.
* Spieleralterung.
* Neue Talente.
* Vertragsabläufe.
* Auf- und Abstiege.
* Trainerwechsel.
* Managerwechsel.
* Langzeittests.
* Performanceoptimierung.
* Balancing.

Abnahmekriterium: Eine Karriere kann mindestens zehn Saisons stabil und nachvollziehbar simuliert werden.

⸻

TEIL P – QUALITÄT UND SPIELBALANCE

50. Nicht verhandelbare Designregeln

1. Teamchemie muss einen spürbaren Einfluss auf die Spielleistung haben.
2. Ein schwächeres Team muss stärkere Teams gelegentlich schlagen können.
3. Zufall darf Spiele beeinflussen, aber nicht dominieren.
4. Spielerpotenzial bleibt für den Manager verborgen.
5. Talentindikatoren sind Hinweise, keine Garantien.
6. Spieler müssen sich realistisch entwickeln und altern.
7. Junge Spieler dürfen nicht automatisch zu Weltstars werden.
8. Verletzungen dürfen nicht zu häufig auftreten.
9. Transfers müssen finanziell nachvollziehbar sein.
10. KI-Vereine müssen wirtschaftlich sinnvoll handeln.
11. Der Manager-Skilltree muss langfristig relevant bleiben.
12. Arbeitslosigkeit darf keine Sackgasse sein.
13. Alle Wettbewerbe müssen konsistent funktionieren.
14. Spielerpersönlichkeiten müssen tatsächliche Auswirkungen haben.
15. Die Welt muss über viele Saisons dynamisch bleiben.
16. Keine Entscheidung soll nur kosmetische Auswirkungen haben.
17. Ein guter Manager muss auch mit einem schwachen Kader erfolgreich sein können.
18. Ein schlechter Manager muss trotz gutem Kader scheitern können.

⸻

TEIL Q – ABSCHLIESSENDE DEFINITION OF DONE

51. Die vollständige User Journey

Der MVP ist erfolgreich, wenn folgende Reise vollständig funktioniert:

1. Spieler startet das Spiel.
2. Spieler erstellt einen Manager.
3. Spieler wählt ein Land und eine Liga.
4. Spieler erhält einen zufälligen schwachen Verein.
5. Die Spielwelt wird vollständig generiert.
6. Manager analysiert seinen Kader.
7. Manager identifiziert Schwachstellen.
8. Manager beginnt mit Scouting.
9. Manager entdeckt Talente.
10. Manager tätigt Transfers.
11. Manager verwaltet seine Finanzen.
12. Manager entwickelt seinen Skilltree.
13. Manager organisiert das Training.
14. Manager verbessert die Teamchemie.
15. Manager legt seine Taktik fest.
16. Manager simuliert die Saisonvorbereitung.
17. Events und Medienanfragen treten auf.
18. Die Saison beginnt.
19. Der Manager stellt seine Mannschaft vor jedem Spieltag auf.
20. Spiele werden simuliert.
21. Liga und Pokal entwickeln sich parallel.
22. Erfolgreiche Vereine qualifizieren sich international.
23. Diamond League und Gold League werden ausgespielt.
24. Spieler entwickeln sich.
25. Neue Talente erscheinen.
26. Transfers und Spielerwechsel finden statt.
27. Der Manager erhält Angebote oder wird entlassen.
28. Bei Arbeitslosigkeit kann er sich weiterbilden.
29. Die Saison endet.
30. Manager, Vereine und Spieler entwickeln sich weiter.
31. Eine neue Saison beginnt.
32. Die Karriere kann unbegrenzt fortgesetzt werden.

Das zentrale Erfolgskriterium: Der Spieler muss nach einer Saison das Gefühl haben, eine eigene Fussballgeschichte erlebt zu haben. Er soll seine Spieler kennen, ihre Entwicklungen verfolgen, besondere Transfers in Erinnerung behalten, Rivalitäten aufbauen und gespannt auf die nächste Saison sein.

⸻

TEIL R – AUFTRAG AN CLAUDE

Das vorliegende Dokument ist die verbindliche konzeptionelle Grundlage für das Projekt.

Deine Aufgabe ist es, dieses Spiel schrittweise zu entwickeln.

Dabei gelten folgende Arbeitsregeln:

1. Lies und analysiere das gesamte Game Design Document, bevor du mit der Programmierung beginnst.
2. Erstelle zunächst einen technischen Umsetzungsplan und eine geeignete Architektur.
3. Identifiziere mögliche Konflikte und Abhängigkeiten zwischen den Spielsystemen.
4. Definiere die Datenmodelle und die Schnittstellen zwischen den Engines.
5. Entwickle die Simulation modular.
6. Implementiere keine blossen UI-Platzhalter für Kernfunktionen.
7. Jede implementierte Funktion muss tatsächlich mit der Spiellogik verbunden sein.
8. Erstelle automatisierte Tests für zentrale Spielmechaniken.
9. Dokumentiere wichtige Berechnungen und Annahmen.
10. Teste jede Phase, bevor du mit der nächsten Phase fortfährst.
11. Vermeide unnötige Komplexität, ohne die Kernmechaniken zu vereinfachen.
12. Achte auf Performance, insbesondere bei der Simulation der gesamten Fussballwelt.
13. Verwende ausschliesslich fiktive Namen und Marken.
14. Verändere keine bereits funktionierenden Spielmechaniken ohne nachvollziehbare Begründung.

Wichtig: Entwickle nicht das gesamte Spiel in einem einzigen Coding-Schritt.

Beginne mit einer Architektur- und Systemanalyse.

Erstelle anschliessend:

* Technische Architektur.
* Projektstruktur.
* Datenbankschema.
* Systemabhängigkeiten.
* Entwicklungsbacklog.
* Teststrategie.

Danach beginne mit Phase 1.

Nach jeder Phase soll ein funktionierender, getesteter und speicherbarer Zwischenstand existieren.

Bei offenen Detailfragen sollst du sinnvolle und konsistente Annahmen treffen, diese dokumentieren und nicht bei jeder Kleinigkeit die Entwicklung unterbrechen.

Das Ziel ist ein vollständiges, langfristig spielbares Football-Manager-Game und keine einfache Demonstrationsanwendung.