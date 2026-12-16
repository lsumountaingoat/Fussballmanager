UI/UX DESIGN SPECIFICATION

Football Manager Simulation

Version: 1.0
Starting Year: 2026
Design Direction: Modern Football Management Simulator
Platform: Desktop-first, responsive
Status: Core UI/UX Specification

⸻

1. Designvision

1.1 Grundidee

Die Benutzeroberfläche soll das Gefühl vermitteln, tatsächlich einen professionellen Fussballverein zu managen.

Der Spieler soll nicht einfach durch Menüs navigieren, sondern das Gefühl haben, ein eigenes Trainerbüro zu besitzen.

Die Oberfläche muss drei Dinge besonders gut vermitteln:

1. Kontrolle: Der Manager hat jederzeit den Überblick über seinen Verein.
2. Entscheidungsfreiheit: Wichtige Entscheidungen sind einfach erreichbar.
3. Atmosphäre: Nachrichten, Spielerprofile, Tabellen und Spieltage erzeugen das Gefühl einer lebendigen Fussballwelt.

1.2 Designreferenzen

Die visuelle Richtung orientiert sich an einer Kombination aus:

* Football Manager: Informationsdichte, Spielerprofile, Statistiken und Kaderverwaltung.
* Moderne Sport-Dashboards: klare Kennzahlen, visuelle Hierarchien und kompakte Informationsdarstellung.
* Moderne SaaS-Anwendungen: konsistente Navigation, Karten, Filter und übersichtliche Datenansichten.

Die Benutzeroberfläche soll jedoch eine eigenständige Identität erhalten.

Wichtig: Keine direkte Kopie bestehender Spiele oder geschützter Markenauftritte.

⸻

2. Visuelle Identität

2.1 Designstil

Der gewünschte Stil:

* Modern
* Hochwertig
* Sportlich
* Minimalistisch
* Informationsreich
* Professionell
* Immersiv

Keine überladenen Menüs, unnötigen Animationen oder verspielten Comic-Elemente.

2.2 Farbkonzept

Empfohlen wird ein Dark-First-Design.

Element	Farbe	Verwendung
Background	#10141C	Hauptbackground
Surface	#191F2B	Hauptkarten
Surface Light	#222B39	Hervorgehobene Karten
Border	#303A49	Trennlinien
Primary	#45D483	Hauptaktionen
Secondary	#5B9CFF	Sekundäre Informationen
Warning	#F2B84B	Warnungen
Danger	#F06464	Kritische Situationen
Text Primary	#F4F6FA	Haupttexte
Text Secondary	#9BA7B7	Zusatzinformationen

Grün steht für positive sportliche Entwicklung und erfolgreiche Aktionen.

Rot steht für negative Entwicklungen, Verletzungen und kritische Situationen.

Gelb steht für Warnungen und besondere Aufmerksamkeit.

2.3 Typografie

Empfohlene Schriftarten:

* Inter
* Manrope
* DM Sans

Die Schrift muss bei Tabellen und Zahlen besonders gut lesbar sein.

Empfohlene Hierarchie:

Element	Grösse
Hauptüberschrift	28–32 px
Seitenüberschrift	22–26 px
Kartenüberschrift	16–18 px
Fliesstext	14–16 px
Tabellen	13–14 px
Zusatzinformationen	11–12 px

2.4 Komponenten

Einheitliche Komponenten für:

* Buttons
* Dropdowns
* Tabs
* Spielerbilder
* Vereinslogos
* Statistiken
* Fortschrittsanzeigen
* Badges
* Tabellen
* Modals
* Benachrichtigungen
* Nachrichtenkarten

Alle Komponenten sollen wiederverwendbar sein.

⸻

3. Hauptnavigation

Die Navigation ist dauerhaft sichtbar.

3.1 Desktop-Layout

Links befindet sich eine vertikale Sidebar.

Oben werden Spielstand, aktueller Verein und Manager angezeigt.

Rechts beziehungsweise im oberen Bereich befindet sich die Zeitsteuerung.

Hauptmenü

1. Dashboard
2. Inbox
3. Squad
4. Tactics
5. Training
6. Scouting
7. Transfers
8. Competitions
9. Club
10. Manager
11. World

Jeder Menüpunkt erhält ein eindeutiges Icon.

Die Navigation soll bei Unterseiten aktiv anzeigen, in welchem Bereich sich der Manager befindet.

3.2 Navigation im Detail

Bereich	Unterseiten
Dashboard	Overview, Next Match, Club News
Inbox	All Messages, Transfers, Media, Board, Players
Squad	First Team, Reserves, Youth, Player List
Tactics	Formation, Line-up, Instructions, Set Pieces
Training	Weekly Plan, Individual Training, Development
Scouting	Assignments, Reports, Shortlist, Scout Network
Transfers	Transfer Market, Offers, Contracts, Loans
Competitions	League, Cup, Diamond League, Gold League
Club	Overview, Finances, Facilities, Staff, Board
Manager	Profile, Skills, Reputation, Career, Education
World	Countries, Leagues, Clubs, Players, History

Nicht alle Funktionen müssen im MVP vollständig implementiert sein. Die Navigation soll aber bereits eine klare Struktur für spätere Erweiterungen bieten.

⸻

4. Dashboard

Das Dashboard ist der zentrale Bildschirm und wird nach dem Laden eines Spielstands geöffnet.

Es soll auf einen Blick zeigen, was im Verein gerade passiert und welche Entscheidungen anstehen.

4.1 Aufbau

Oberer Bereich:

* Vereinslogo
* Vereinsname
* Liga und Tabellenplatz
* Aktuelles Datum
* Managername
* Managerlevel
* Weiter-Simulieren-Button

Hauptbereich:

Linke Spalte:

* Nächstes Spiel
* Aktuelle Tabelle
* Letzte Ergebnisse

Mittlere Spalte:

* Wichtige Nachrichten
* Offene Aufgaben
* Transferaktivitäten

Rechte Spalte:

* Finanzen
* Team-Moral
* Fitness
* Vorstandszufriedenheit
* Manager-XP

4.2 Next Match Card

Die nächste Partie wird prominent dargestellt.

Anzeigen:

* Gegner
* Vereinslogo
* Wettbewerb
* Datum
* Heim/Auswärts
* Tabellenpositionen
* Letzte Ergebnisse
* Spielvorbereitung

Button: Prepare Match

4.3 Quick Actions

Schnellzugriffe:

* Set Line-up
* Open Transfer Market
* Review Scouting
* Manage Training
* Check Inbox

Die wichtigsten Aktionen sollen maximal zwei Klicks entfernt sein.

4.4 Dashboard-Priorisierung

Das Dashboard soll wichtige Probleme automatisch hervorheben.

Beispiele:

* Ein Spieler fordert einen neuen Vertrag.
* Ein Schlüsselspieler ist verletzt.
* Ein Transferangebot läuft bald ab.
* Die Mannschaft hat eine schlechte Moral.
* Der Vorstand erwartet bessere Ergebnisse.
* Das nächste Spiel steht bevor.

Nicht relevante Informationen dürfen das Dashboard nicht überladen.

⸻

5. Inbox und Nachrichten

Die Inbox ist die zentrale Kommunikationsstelle.

Alle relevanten Ereignisse werden hier gesammelt.

5.1 Kategorien

* General
* Transfers
* Players
* Media
* Board
* Scouting
* Match Reports
* Manager Career

5.2 Nachrichtendarstellung

Jede Nachricht enthält:

* Datum
* Kategorie
* Absender
* Betreff
* Kurzbeschreibung
* Relevanz
* Zugehörige Spieler oder Vereine

Wichtige Nachrichten werden visuell hervorgehoben.

5.3 Interaktionen

Je nach Nachricht kann der Manager direkt reagieren.

Beispiele:

Transferangebot

* Accept
* Reject
* Negotiate

Spielerbeschwerde

* Talk to Player
* Promise More Playing Time
* Reject Request

Medienanfrage

* Give Interview
* Decline Interview

Vorstand

* Review Objectives
* Respond

Nachrichten müssen mit der tatsächlichen Spielwelt und dem Event-System verbunden sein.

⸻

6. Squad – Kaderverwaltung

Die Kaderverwaltung gehört zu den wichtigsten Bereichen des Spiels.

Sie muss viele Spielerinformationen gleichzeitig darstellen können.

6.1 Kaderübersicht

Standardansicht als Tabelle.

Spalten:

Feld	Inhalt
Player	Spielername und Bild
Age	Alter
Position	Hauptposition
OVR	Gesamtbewertung
Potential	Scouting-Einschätzung
Fitness	Fitnesswert
Morale	Moral
Form	Aktuelle Form
Value	Marktwert
Wage	Gehalt
Contract	Vertragslaufzeit

Funktionen:

* Sortieren
* Filtern
* Suchen
* Spieler auswählen
* Spieler vergleichen
* Mehrfachauswahl
* Kader nach Position gruppieren

6.2 Positionsdarstellung

Spieler sollen farblich oder mit kompakten Labels nach Position kategorisiert werden.

* GK
* CB
* LB / RB
* DM
* CM
* AM
* LW / RW
* ST

6.3 Spielerprofil

Beim Klick auf einen Spieler öffnet sich eine vollständige Profilseite.

Kopfbereich

* Spielerbild
* Name
* Alter
* Nationalität
* Position
* Verein
* OVR
* Marktwert
* Vertragslaufzeit

Tabs

1. Overview
2. Attributes
3. Development
4. Performance
5. Contract
6. Career

Overview

* Aktuelle Form
* Fitness
* Moral
* Teamrolle
* Potenzial-Einschätzung
* Letzte Leistungen

Attributes

Grafische Darstellung aller Attribute.

Die Attribute werden in Kategorien gruppiert:

* Technical
* Mental
* Physical
* Goalkeeping

Ein Radar-Chart kann ergänzend verwendet werden.

Development

* Entwicklung über die letzten Saisons
* Attributveränderungen
* Trainingseffekt
* Potenzial-Einschätzung
* Entwicklungsprognose

Das tatsächliche Potenzial bleibt verborgen.

Contract

* Gehalt
* Vertragslaufzeit
* Rolle
* Ausstiegsklausel
* Verhandlungen

Career

* Frühere Vereine
* Transfers
* Einsätze
* Tore
* Titel
* Auszeichnungen

⸻

7. Tactics – Taktik und Aufstellung

Die Taktikseite muss visuell und intuitiv sein.

7.1 Spielfeldansicht

Zentrales Element ist ein Fussballfeld mit der aktuellen Formation.

Spieler werden als interaktive Elemente auf dem Feld dargestellt.

Jeder Spieler zeigt:

* Kurzname
* Position
* OVR
* Fitness
* Moral

Beim Anklicken öffnet sich die Spielerauswahl.

7.2 Formation

Verfügbare Formationen im MVP:

* 4-4-2
* 4-3-3
* 4-2-3-1
* 4-1-4-1
* 3-5-2
* 3-4-3
* 5-3-2

Spätere Erweiterungen können weitere Formationen ergänzen.

7.3 Taktische Einstellungen

Mentalität:

* Very Defensive
* Defensive
* Balanced
* Positive
* Attacking
* Very Attacking

Spielstil:

* Possession
* Gegenpressing
* Direct Play
* Counter Attack
* Wing Play
* Balanced

Weitere Einstellungen:

* Pressing intensity
* Defensive line
* Passing directness
* Tempo
* Width
* Build-up style

Die Einstellungen müssen mit der Match-Engine verbunden sein.

7.4 Line-up Management

Der Manager muss:

* Startelf festlegen
* Ersatzbank definieren
* Spieler auswechseln
* Kapitän bestimmen
* Standardschützen festlegen
* Rollen und Positionen anpassen

Warnungen:

* Spieler auf ungeeigneter Position
* Verletzte Spieler
* Gesperrte Spieler
* Nicht genügend Ersatzspieler
* Spieler mit geringer Fitness

⸻

8. Training

Die Trainingsseite zeigt den aktuellen Trainingsplan.

8.1 Wochenübersicht

Kalenderansicht mit Trainingseinheiten und Spieltagen.

Beispiele:

* Recovery
* Fitness
* Tactical
* Attacking
* Defensive
* Technical
* Team Cohesion

8.2 Trainingsdetails

Pro Einheit:

* Trainingsart
* Intensität
* Dauer
* Belastung
* Erwarteter Effekt

8.3 Individual Training

Jeder Spieler kann einem individuellen Trainingsfokus zugeordnet werden.

Beispiele:

* Finishing
* Passing
* Pace
* Strength
* Positioning

Anzeigen:

* Aktueller Trainingsfokus
* Trainingsfortschritt
* Attributentwicklung
* Belastungszustand

⸻

9. Scouting

Die Scoutingseite ermöglicht das Entdecken neuer Spieler.

9.1 Scouting Dashboard

Anzeigen:

* Aktive Scoutingaufträge
* Verfügbare Scouts
* Neue Berichte
* Spieler auf der Shortlist
* Scoutingbudget

9.2 Scoutingauftrag

Filter:

* Land
* Liga
* Position
* Alter
* Mindest-OVR
* Marktwert
* Vertragsstatus

Zusätzlich kann ein Scout auf ein bestimmtes Spielerprofil angesetzt werden.

9.3 Scouting Report

Ein Spielerbericht zeigt:

* Spielerbild
* Name
* Alter
* Position
* Geschätzter OVR
* Geschätztes Potenzial
* Marktwert
* Gehaltsvorstellung
* Stärken
* Schwächen
* Persönlichkeitsmerkmale

Die Genauigkeit hängt vom Scout und der Scoutingdauer ab.

Die Unsicherheit muss visuell dargestellt werden.

Beispiel:

* OVR: 68–72
* Potenzial: 80–90
* Marktwert: CHF 4–6 Mio.

9.4 Shortlist

Spieler können dauerhaft auf eine persönliche Beobachtungsliste gesetzt werden.

Funktionen:

* Spieler vergleichen
* Notizen hinzufügen
* Priorität festlegen
* Scoutingbericht öffnen
* Transferangebot vorbereiten

⸻

10. Transfers

Der Transferbereich ist ein zentraler Bestandteil der Managerkarriere.

10.1 Transfermarkt

Tabellarische Spielerübersicht mit:

* Spieler
* Alter
* Position
* Verein
* OVR
* Potenzial-Einschätzung
* Marktwert
* Gehalt
* Vertragslaufzeit
* Transferstatus

Filter:

* Position
* Alter
* Liga
* Land
* Marktwert
* OVR
* Vertragsstatus
* Leihoption

10.2 Spieler-Transferseite

Beim Öffnen eines Spielers:

* Profil
* Attribute
* Vertragsdetails
* Marktwert
* Transferinteresse
* Gehaltsvorstellung
* Verfügbarkeit

10.3 Verhandlungen

Die Verhandlung erfolgt in einem eigenen Dialog.

Elemente:

* Transferangebot
* Fixbetrag
* Bonuszahlungen
* Weiterverkaufsbeteiligung
* Leihgebühr
* Kaufoption
* Vertragsdauer
* Gehalt
* Signing Bonus

Der Manager sieht eine Einschätzung, wie attraktiv sein Angebot ist.

10.4 Transfer Inbox

Alle Angebote und Verhandlungen werden in der Inbox gesammelt.

Status:

* Pending
* Accepted
* Rejected
* Negotiation
* Completed
* Cancelled

⸻

11. Competitions – Wettbewerbe

Die Wettbewerbsseite zeigt sämtliche nationalen und internationalen Wettbewerbe.

11.1 Ligaübersicht

Anzeigen:

* Tabelle
* Spieltage
* Resultate
* Nächste Spiele
* Torschützenliste
* Assistliste
* Formtabelle

11.2 Pokal

Darstellung als Turnierbaum.

Jede Runde zeigt:

* Paarungen
* Resultate
* Weiterkommende Teams
* Nächste Runde

11.3 Diamond League und Gold League

Beide Wettbewerbe erhalten eine eigene Übersichtsseite.

Anzeigen:

* Gruppen
* Tabelle
* Spielplan
* Resultate
* K.-o.-Baum
* Torschützenliste

11.4 Vereinsansicht

Beim Klick auf einen Verein öffnet sich dessen Profil mit:

* Kader
* Liga
* Finanzen (sofern sichtbar)
* Stadion
* Trainer
* Reputation
* Historie
* Titel

⸻

12. Club – Vereinsmanagement

Der Club-Bereich zeigt die wirtschaftliche und organisatorische Situation.

12.1 Club Overview

* Vereinslogo
* Name
* Liga
* Tabellenposition
* Reputation
* Fanbase
* Vorstandserwartungen
* Aktuelle Finanzen

12.2 Finanzen

Darstellung mit:

* Kontostand
* Transferbudget
* Gehaltsbudget
* Einnahmen
* Ausgaben
* Ticketing
* Sponsoring
* Transferbilanz

Grafische Darstellung der finanziellen Entwicklung.

12.3 Facilities

* Training Facility
* Youth Academy
* Stadium
* Medical Facilities

Jede Einrichtung besitzt ein Level und kann später verbessert werden.

12.4 Staff

Liste aller Vereinsmitarbeiter mit:

* Name
* Rolle
* Skill-Level
* Gehalt
* Vertragsende

⸻

13. Manager – Karriere und Skill Tree

Der Manager besitzt ein eigenes Profil und entwickelt sich über die gesamte Karriere.

13.1 Managerprofil

* Name
* Alter
* Nationalität
* Aktueller Verein
* Reputation
* Managerlevel
* XP
* Karriereübersicht
* Erfolge

13.2 Skill Tree

Die sieben Kategorien:

1. Tactics
2. Scouting
3. Transfers
4. Leadership
5. Training
6. Economy
7. Media

Jede Kategorie wird als eigener Entwicklungszweig dargestellt.

Anzeigen:

* Aktuelles Level
* Freie Skillpunkte
* Freigeschaltete Fähigkeiten
* Nächste Fähigkeiten
* Anforderungen

13.3 Career History

Chronologische Karriereübersicht mit:

* Vereinen
* Amtszeiten
* Erfolgen
* Entlassungen
* Jobangeboten
* Reputation

13.4 Education

Arbeitslose Manager können Kurse absolvieren.

Die Seite zeigt:

* Verfügbare Kurse
* Voraussetzungen
* Dauer
* Kosten
* Skillgewinn
* Abschlussstatus

⸻

14. World – Fussballwelt

Die World-Seite bietet einen Überblick über die gesamte simulierte Welt.

14.1 Länderübersicht

* Länder
* Reputation
* Fussballqualität
* Anzahl Ligen
* Internationale Erfolge

14.2 Ligaübersicht

Alle Ligen mit:

* Land
* Division
* Vereinen
* Reputation
* Aktuellem Meister

14.3 Vereinsübersicht

Suchbare Datenbank aller Vereine.

Filter:

* Land
* Liga
* Reputation
* Finanzen
* Stadionkapazität

14.4 Spielerdatenbank

Weltweite Suche nach Spielern.

Filter:

* Alter
* Position
* Nationalität
* Verein
* OVR
* Potenzial-Einschätzung
* Vertragsstatus

Der Manager darf nur Informationen sehen, die ihm gemäss Spielmechanik zugänglich sind. Nicht gescoutete Spieler dürfen beispielsweise keine präzisen Potenzialwerte offenlegen.

⸻

15. Matchday Experience

Der Spieltag ist einer der wichtigsten emotionalen Momente des Spiels.

Die Benutzeroberfläche muss sich deutlich vom normalen Management-Dashboard unterscheiden.

15.1 Pre-Match Screen

Anzeigen:

* Heim- und Auswärtsteam
* Wettbewerb
* Tabellenpositionen
* Aufstellungen
* Form
* Verletzungen und Sperren
* Taktikvergleich
* Schlüsselspieler

Manageraktionen:

* Aufstellung bestätigen
* Taktik anpassen
* Teamansprache
* Match starten

15.2 Match Simulation

Für den MVP reicht eine interaktive 2D- beziehungsweise Event-basierte Darstellung.

Die Spielsimulation zeigt:

* Spielminute
* Spielstand
* Ballbesitz
* Torchancen
* Tore
* Karten
* Verletzungen
* Auswechslungen

Die Simulation soll wahlweise:

* Sofort simulieren
* In normalem Tempo laufen
* In erhöhtem Tempo laufen
* Pausiert werden

Die Match-Engine bleibt unabhängig von der Darstellung.

15.3 Match Report

Nach dem Spiel:

* Endresultat
* Torschützen
* Assists
* Spielerbewertungen
* Teamstatistiken
* Schlüsselereignisse
* Verletzungen
* Auswirkungen auf Tabelle und Moral

⸻

16. Zeitsteuerung und Simulationskontrolle

Die Zeitsteuerung ist dauerhaft im oberen Bereich sichtbar.

16.1 Steuerung

* Continue
* Pause
* Simulate Day
* Simulate Week

Für den MVP soll die Simulation in klar definierten Zeitschritten funktionieren.

16.2 Automatische Stopps

Die Simulation stoppt automatisch bei wichtigen Ereignissen:

* Matchday
* Transferangebot
* Spielerbeschwerde
* Medienanfrage
* Vorstandsgespräch
* Jobangebot
* Verletzung eines Schlüsselspielers
* Wichtige Vertragsentscheidung

Der Manager soll wichtige Entscheidungen nicht verpassen.

16.3 Kalender

Ein eigener Kalender zeigt:

* Spieltage
* Training
* Transferfenster
* Vertragsenden
* Scoutingabschlüsse
* Saisonübergänge

⸻

17. Onboarding und Spielstart

Der Spieler soll einfach in seine Managerkarriere starten können.

17.1 New Game Flow

1. New Game
2. Manager erstellen
3. Name und Nationalität auswählen
4. Startland auswählen
5. Ligaebene auswählen
6. Schwachen Verein zufällig zugewiesen bekommen
7. Managerprofil bestätigen
8. Start in der Vorbereitung 2026

Der Manager soll nicht direkt einen Topverein auswählen können.

17.2 Tutorial

Ein optionales Tutorial erklärt:

* Dashboard
* Kader
* Taktik
* Training
* Transfers
* Scouting
* Zeitsteuerung
* Spielsimulation

Das Tutorial soll überspringbar sein.

⸻

18. Responsive Design

Die Anwendung wird Desktop-first entwickelt.

18.1 Desktop

* Permanente Sidebar
* Mehrspaltige Dashboards
* Vollständige Tabellen
* Grosser Taktikbereich
* Erweiterte Statistiken

18.2 Tablet

* Einklappbare Sidebar
* Reduzierte Spalten
* Angepasste Karten
* Touch-optimierte Interaktionen

18.3 Smartphone

* Mobile Navigation
* Vereinfachte Tabellen
* Karten statt breiter Tabellen
* Spielerprofile in vertikaler Ansicht
* Vereinfachte Taktikansicht

Die mobile Version darf nicht einfach die Desktopseite verkleinern.

⸻

19. UX-Regeln

Diese Regeln gelten für alle Screens.

1. Wichtige Aktionen sind maximal zwei Klicks entfernt.
2. Jede Seite hat eine klare Hauptaufgabe.
3. Daten werden konsistent dargestellt.
4. Tabellen müssen sortier- und filterbar sein.
5. Spieler- und Vereinsnamen sind überall anklickbar.
6. Wichtige Ereignisse werden visuell hervorgehoben.
7. Fehler müssen verständlich erklärt werden.
8. Aktionen mit grossen Auswirkungen benötigen eine Bestätigung.
9. Es gibt keine unnötigen Pop-ups.
10. Ladezeiten und Simulationsprozesse werden sichtbar dargestellt.
11. Die Benutzeroberfläche muss auch mit grossen Datenmengen funktionieren.
12. Alle Werte müssen aus der zentralen Spiellogik kommen, nicht aus UI-seitig fest codierten Beispieldaten.

⸻

20. Technische UI-Architektur

20.1 Komponentenstruktur

Die UI wird modular aufgebaut.

Empfohlene Struktur:

src/
  components/
    layout/
      Sidebar
      TopBar
      PageHeader
      MainLayout
    dashboard/
      NextMatchCard
      LeagueTableCard
      NewsFeed
      FinanceWidget
      SquadStatusWidget
    players/
      PlayerCard
      PlayerTable
      PlayerProfile
      AttributeChart
    tactics/
      FootballPitch
      FormationSelector
      PlayerPosition
      TacticsPanel
    transfers/
      TransferMarket
      TransferOffer
      NegotiationModal
    competitions/
      LeagueTable
      CupBracket
      CompetitionHeader
  pages/
    Dashboard
    Inbox
    Squad
    Tactics
    Training
    Scouting
    Transfers
    Competitions
    Club
    Manager
    World
  services/
    gameStateService
    playerService
    clubService
    competitionService
  styles/
    tokens
    theme
    global

Die genaue Ordnerstruktur darf sich mit dem gewählten Framework ändern. Die funktionale Trennung muss erhalten bleiben.

20.2 Datenanbindung

Die UI darf keine eigenständigen Spielwerte erzeugen.

Beispiel:

* Spielername kommt aus Player.
* OVR kommt aus der Attributberechnung.
* Marktwert kommt aus der Wirtschaftssimulation.
* Moral kommt aus dem Spielerstatus.
* Tabellenplatz kommt aus den Matchresultaten.
* Managerlevel kommt aus dem XP-System.

Die UI stellt diese Werte dar und löst Aktionen aus.

20.3 State Management

Es muss eine zentrale Verwaltung des aktuellen Spielstands geben.

Dazu gehören:

* Aktueller Manager
* Aktueller Verein
* Aktuelles Datum
* Aktuelle Saison
* Aktuelle Wettbewerbsauswahl
* Offene Nachrichten
* Aktuelle Aufstellung
* Simulationsstatus

Änderungen müssen konsistent gespeichert werden.

⸻

21. MVP-Bildschirme und Entwicklungsreihenfolge

Nicht alle Seiten müssen gleichzeitig umgesetzt werden.

Phase 1 – Spielbarer Kern

1. New Game Screen
2. Manager Creation
3. Dashboard
4. Hauptnavigation
5. Squad
6. Player Profile
7. Tactics
8. Competitions
9. Matchday
10. Save/Load

Phase 2 – Managementfunktionen

1. Inbox
2. Transfers
3. Scouting
4. Training
5. Club Finances
6. Manager Skill Tree
7. Calendar

Phase 3 – Erweiterte Welt

1. World Database
2. Vereinsprofile
3. Spielerhistorien
4. Staff
5. Internationale Wettbewerbe
6. Erweiterte Matchdarstellung
7. Mobile Optimierung

⸻

22. Definition of Done

Die UI/UX Specification gilt als umgesetzt, wenn:

* Alle Hauptbereiche erreichbar sind.
* Dashboard die wichtigsten Vereinsinformationen anzeigt.
* Der Kader übersichtlich verwaltet werden kann.
* Spielerprofile vollständig dargestellt werden.
* Aufstellungen über eine Spielfeldansicht erstellt werden können.
* Training verwaltet werden kann.
* Transfers und Scouting über eigene Seiten funktionieren.
* Wettbewerbe und Tabellen dargestellt werden.
* Der Spieltag verständlich und interaktiv abläuft.
* Die Zeitsteuerung funktioniert.
* Wichtige Ereignisse über die Inbox verarbeitet werden.
* Der Spielstand gespeichert und wieder geladen werden kann.
* Die Oberfläche auf Desktop und Tablet funktioniert.

Endergebnis: Eine moderne, hochwertige und intuitive Football-Manager-Oberfläche, die eine grosse simulierte Fussballwelt übersichtlich und immersiv bedienbar macht.