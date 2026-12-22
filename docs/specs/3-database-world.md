DATABASE & WORLD GENERATION SPECIFICATION

Football Manager Simulation – Technical & Game Design Bible

Version: 1.0
Starting Year: 2026
Document Type: Database Architecture & World Generation
Status: Core Specification

⸻

1. Ziel und Grundprinzipien

Dieses Dokument definiert die Datenbankstruktur und die Generierung der Spielwelt für die Football-Manager-Simulation.

Die Datenbank muss eine langfristig simulierbare Fussballwelt ermöglichen, in der:

* Mehrere Länder mit eigenen Ligen und Pokalwettbewerben existieren.
* Jedes Land mehrere Spielklassen besitzt.
* Jeder Verein über einen vollständigen Kader, eine Geschichte, Finanzen und Infrastruktur verfügt.
* Jeder Spieler ein individuelles Profil, Attribute, Persönlichkeit, Potenzial und eine Karriere besitzt.
* Transfers, Vertragsverlängerungen, Leihen und Spielerentwicklungen automatisch stattfinden.
* Neue Spieler regelmässig in die Welt integriert werden.
* Wettbewerbe, Tabellen, Auf- und Abstiege sowie internationale Qualifikationen automatisch berechnet werden.
* Die Welt unabhängig vom Spieler weiterläuft.
* Die Datenbank über mindestens 30–50 Saisons stabil bleibt.

Leitprinzip: Die Datenbank ist die Grundlage einer dynamischen Fussballwelt. Kein Verein und kein Spieler soll nur als statischer Datensatz existieren.

⸻

2. Technische Architektur

2.1 Grundstruktur

Die Datenbank wird relational aufgebaut.

Empfohlene Technologie für den MVP:

* SQLite für lokale Speicherung.
* Eine klare Trennung zwischen Datenbank, Spielsimulation und Benutzeroberfläche.
* Eindeutige IDs für sämtliche Entitäten.
* Versionierte Datenbankstruktur mit Migrationen.
* Keine fest codierten Vereins- oder Spielernamen in der Spiellogik.

Bei späterem Wachstum kann die Datenbank auf PostgreSQL migriert werden.

2.2 Zentrale Datenbereiche

Die Datenbank besteht aus folgenden Hauptbereichen:

Bereich	Inhalt
World	Länder, Regionen, Weltkonfiguration
Competition	Ligen, Pokale, internationale Wettbewerbe
Club	Vereine, Infrastruktur, Finanzen, Geschichte
Player	Spieler, Attribute, Potenzial, Persönlichkeit
Staff	Trainer, Scouts, medizinisches Personal
Contract	Verträge, Gehälter, Klauseln
Transfer	Transfers, Leihen, Angebote
Match	Spiele, Ergebnisse, Statistiken
Season	Spielzeiten, Tabellen, Auf-/Abstieg
Manager	Managerprofile, XP, Skills, Karriere
Development	Training, Entwicklung, Alterung
Events	Ereignisse, Nachrichten, Interviews
History	Historische Statistiken, Titel, Rekorde

⸻

3. Datenbank-Entitäten

3.1 Länder (Country)

Jedes Land besitzt ein eigenes Ligasystem, einen nationalen Pokal und eine Fussballstruktur.

Pflichtfelder:

* country_id
* name
* short_name
* fictional_country_code
* continent_id
* reputation (1–100)
* football_quality (1–100)
* youth_development_quality (1–100)
* financial_strength (1–100)
* league_count
* active

Jedes Land erhält eine individuelle Fussballidentität.

Beispiele:

* Germania – Deutschland-inspiriertes Ligasystem
* Albion – England-inspiriertes Ligasystem
* Iberia – Spanien-inspiriertes Ligasystem
* Caledonia – Italien-inspiriertes Ligasystem
* Gallia – Frankreich-inspiriertes Ligasystem

Die Ländernamen sind fiktiv. Reale Namen, Logos und geschützte Vereinsidentitäten werden nicht übernommen.

3.2 Regionen (Region)

Regionen ermöglichen geografische Zuordnung, Rivalitäten und regionale Talentgenerierung.

Felder:

* region_id
* country_id
* name
* population
* youth_talent_factor
* regional_reputation

Vereine erhalten eine Region. Spieler können einen Geburtsort beziehungsweise eine Herkunftsregion besitzen.

3.3 Ligen (League)

Jede Liga ist einer Division innerhalb eines Landes zugeordnet.

Felder:

* league_id
* country_id
* name
* division_level
* reputation
* financial_level
* club_count
* promotion_places
* relegation_places
* points_for_win
* points_for_draw
* active

Wichtig: Die Anzahl der Vereine pro Liga wird anhand der jeweiligen realen Liga-Vorbilder festgelegt.

Die Germania als zentrale Liga soll beispielsweise eine Bundesliga-inspirierte Struktur besitzen. Weitere Länder erhalten entsprechend ihrer Vorbilder eigene Ligagrössen.

3.4 Vereine (Club)

Jeder Verein ist eine eigenständige wirtschaftliche und sportliche Einheit.

Felder:

* club_id
* name
* short_name
* country_id
* region_id
* league_id
* founded_year
* reputation (1–100)
* fanbase_size
* financial_strength
* club_ambition
* youth_academy_level
* training_facility_level
* stadium_id
* club_status
* preferred_formation
* playing_style
* rival_club_ids

Club-Typen:

1. Globaler Topverein
2. Nationaler Spitzenverein
3. Europäischer Teilnehmer
4. Ambitionierter Erstligist
5. Durchschnittlicher Erstligist
6. Aufsteiger
7. Zweitligist
8. Unterklassiger Traditionsverein
9. Amateurverein

Der Club-Typ beeinflusst:

* Transferverhalten
* Gehaltsstruktur
* Spielerattraktivität
* Erwartungen
* Finanzplanung
* Jugendentwicklung
* Trainererwartungen

3.5 Stadion (Stadium)

Felder:

* stadium_id
* club_id
* name
* capacity
* average_attendance
* stadium_condition
* atmosphere
* ticket_price
* renovation_level

Die Stadionkapazität beeinflusst langfristig die Einnahmen eines Vereins.

⸻

4. Spieler-Datenbank

Die Spieler-Datenbank ist das Herzstück des Spiels.

Jeder Spieler besitzt eine eindeutige ID und bleibt über seine gesamte Karriere hinweg derselbe Datensatz.

4.1 Player – Stammdaten

Felder:

* player_id
* first_name
* last_name
* display_name
* date_of_birth
* nationality_country_id
* second_nationality_country_id
* birthplace_region_id
* height_cm
* preferred_foot
* primary_position
* secondary_positions
* personality_type
* ambition
* professionalism
* loyalty
* adaptability
* injury_proneness
* hidden_potential
* potential_class
* reputation
* career_status
* generated_player
* generation_date

Spielerstatus:

* Active
* Free Agent
* Retired
* Deceased (optional, nicht Teil des MVP)
* Youth Player

Spielerattribute werden gemäss der Game Mechanics & Balancing Bible gespeichert.

4.2 Spielerattribute (PlayerAttributes)

Attribute werden in einer separaten Tabelle gespeichert.

Felder:

* player_id
* pace
* acceleration
* stamina
* strength
* agility
* jumping
* positioning
* finishing
* passing
* crossing
* dribbling
* first_touch
* tackling
* marking
* heading
* technique
* vision
* decisions
* composure
* concentration
* work_rate
* leadership
* aggression
* goalkeeper_reflexes
* goalkeeper_handling
* goalkeeper_positioning
* goalkeeper_kicking
* goalkeeper_one_on_ones

Alle Attribute liegen zwischen 1 und 100.

Die Attributwerte werden nicht direkt in der Benutzeroberfläche verändert. Änderungen erfolgen durch Training, Alterung, Form, Verletzungen und andere definierte Spielmechaniken.

4.3 Spielerpotenzial

Das tatsächliche Potenzial ist für den Manager grundsätzlich unsichtbar.

Felder:

* player_id
* hidden_potential
* potential_class
* development_curve
* development_rate
* peak_age
* decline_rate

Die Werte werden bei der Spielergenerierung festgelegt und bleiben grundsätzlich stabil. Dynamische Karriereereignisse können die tatsächliche Entwicklung jedoch beeinflussen.

Potenzialklassen:

Potenzial	Klasse
40–54	Begrenztes Potenzial
55–64	Solider Spieler
65–74	Gute Entwicklung möglich
75–84	Grosses Talent
85–94	Ausnahmetalent
95–100	Generationstalent

Die Klasse ist eine interne Zuordnung. Der Manager sieht nur die durch Scouting ermittelte Einschätzung.

4.4 Spielerstatus und Karriere

Zusätzliche Tabellen:

PlayerClubHistory

* history_id
* player_id
* club_id
* start_date
* end_date
* transfer_fee
* transfer_type

PlayerSeasonStats

* player_id
* club_id
* season_id
* appearances
* starts
* minutes_played
* goals
* assists
* yellow_cards
* red_cards
* average_rating

PlayerCareerHistory

* player_id
* career_event_type
* event_date
* description
* related_club_id
* related_competition_id

Damit kann die Karriere eines Spielers vollständig nachvollzogen werden.

⸻

5. Spielergenerierung und Spielerpopulation

5.1 Grundpopulation zum Spielstart

Das Spiel startet im Jahr 2026.

Die Welt wird vor dem Start des Managers vollständig generiert.

Jeder Verein besitzt einen realistischen Kader.

Zielgrösse pro Verein:

* 22–26 Spieler im Profikader.
* Mindestens 2 Torhüter.
* Ausreichende Abdeckung aller Positionen.
* Unterschiedliche Alters- und Leistungsstrukturen.

Die Kaderqualität orientiert sich an der jeweiligen Liga.

Ligaebene	Durchschnittlicher Spieler-OVR
1. Liga	68
2. Liga	62
3. Liga	56
4. Liga	51
5. Liga	46

Diese Werte sind Startparameter und müssen durch Simulationstests kalibriert werden.

5.2 Zusätzlicher Spielerpool

Zum Spielstart werden mindestens 150 zusätzliche Spieler generiert, die nicht fest einem Profiverein zugeordnet sind.

Aufteilung:

* 100 Free Agents im Jahr 2026.
* 50 Spieler, die zwischen 2028 und 2029 neu in die Welt eintreten.

Diese Spieler sollen unterschiedliche Qualitäten besitzen.

Der Pool muss insbesondere enthalten:

* Junge Talente
* Erfahrene Spieler
* Spieler mit niedriger Reputation
* Spieler mit hohem Potenzial
* Spieler ohne Profierfahrung
* Spieler, die nach Vertragsende vereinslos werden

Die 150 Spieler sind eine Mindestanforderung, keine Begrenzung des gesamten Spielerpools.

5.3 Automatische Jugendspielergenerierung

Jede Saison werden neue Jugendspieler generiert.

Empfohlene Generierungslogik:

* Jeder Verein erhält jährlich neue Jugendspieler.
* Die Anzahl hängt von der Jugendakademie ab.
* Die Qualität hängt von Akademie, Land, Region und Zufall ab.
* Spieler werden zunächst als Youth Players gespeichert.
* Mit Erreichen des entsprechenden Alters können sie in den Profikader aufsteigen oder freigegeben werden.

Jugendspieler-Generierung:

Akademie-Level	Neue Spieler pro Saison
1–2	2–3
3–4	3–5
5–6	4–6
7–8	5–8
9–10	6–10

Die Anzahl bezeichnet generierte Jugendspieler, nicht automatisch Profiverträge.

5.4 Altersverteilung

Die Spielerpopulation soll realistisch verteilt sein.

Alter	Anteil
16–18	12 %
19–21	18 %
22–25	25 %
26–29	24 %
30–33	15 %
34+	6 %

Die Verteilung dient als Startwert für die Profikader und muss über die Zeit durch Jugendgenerierung und Karriereende stabilisiert werden.

⸻

6. Spieler-Namen und Identitäten

Alle Spielernamen sind fiktiv.

Die Generierung erfolgt länderspezifisch.

Dafür wird eine Namensdatenbank aufgebaut.

6.1 Name-Datenbank

Tabelle: NamePool

Felder:

* name_id
* country_id
* first_name
* last_name
* gender (optional)
* frequency_weight

Jedes Land besitzt eigene Vor- und Nachnamenslisten.

Die Gewichtung sorgt dafür, dass häufige Namen öfter vorkommen als seltene.

6.2 Nationalität

Spieler können besitzen:

* Eine Hauptnationalität.
* Optional eine zweite Nationalität.
* Eine Herkunftsregion.
* Eine bevorzugte Nationalmannschaft (späteres Feature).

Die Nationalität beeinflusst:

* Scouting
* Spielerreputation
* Internationale Wettbewerbe
* Kaderregeln (falls später eingeführt)
* Medienereignisse

⸻

7. Verträge und Transferdatenbank

7.1 Verträge (Contract)

Jeder Spieler kann maximal einen aktiven Hauptvertrag besitzen.

Felder:

* contract_id
* player_id
* club_id
* start_date
* end_date
* weekly_salary
* squad_role
* release_clause
* signing_bonus
* contract_status

Mögliche Vertragsstatus:

* Active
* Expired
* Terminated
* Loan
* Pre-Contract

7.2 Transferhistorie

Tabelle: Transfer

Felder:

* transfer_id
* player_id
* selling_club_id
* buying_club_id
* transfer_date
* transfer_fee
* transfer_type
* contract_duration
* wage
* transfer_status

Transferarten:

* Permanent
* Loan
* Free Transfer
* Pre-Contract
* Youth Promotion
* Contract Termination

Jeder abgeschlossene Transfer wird dauerhaft gespeichert.

7.3 Leihen

Tabelle: Loan

Felder:

* loan_id
* player_id
* parent_club_id
* loan_club_id
* start_date
* end_date
* wage_contribution
* optional_purchase_clause
* purchase_clause_value
* recall_option

Die Leihe muss in beiden Vereinskadern korrekt abgebildet werden.

Der Spieler bleibt vertraglich beim Stammverein, spielt aber für den Leihverein.

⸻

8. Personal und Staff

Neben Spielern existiert eine Personalstruktur.

8.1 Staff-Daten

Felder:

* staff_id
* first_name
* last_name
* nationality_country_id
* age
* staff_role
* reputation
* skill_level
* salary
* contract_end_date
* club_id

Rollen:

* Assistant Manager
* Head Scout
* Scout
* Fitness Coach
* Goalkeeping Coach
* Youth Coach
* Medical Staff

Der MVP kann die Mitarbeiter zunächst stark vereinfachen. Wichtig ist eine Datenstruktur, die spätere Erweiterungen erlaubt.

8.2 Manager

Der spielergesteuerte Manager besitzt eine eigene Tabelle.

Felder:

* manager_id
* first_name
* last_name
* nationality_country_id
* age
* reputation
* manager_level
* total_xp
* current_club_id
* career_status
* created_at

Weitere Tabellen:

ManagerSkills

* manager_id
* skill_category
* skill_level
* experience_points

ManagerCareerHistory

* manager_id
* club_id
* start_date
* end_date
* reason_for_departure
* achievements

ManagerEducation

* education_id
* manager_id
* course_id
* start_date
* completion_date
* result
* skill_points_gained

⸻

9. Wettbewerbsstruktur

9.1 Liga-Wettbewerbe

Tabelle: Competition

Felder:

* competition_id
* name
* competition_type
* country_id
* reputation
* season_id
* participant_count
* format
* active

Wettbewerbstypen:

* League
* Domestic Cup
* International League
* International Cup

9.2 Liga-Saisons

Tabelle: LeagueSeason

Felder:

* league_season_id
* league_id
* season_id
* start_date
* end_date
* champion_club_id
* promoted_club_ids
* relegated_club_ids

9.3 Tabellenstände

Tabelle: LeagueTable

Felder:

* league_season_id
* club_id
* matches_played
* wins
* draws
* losses
* goals_for
* goals_against
* goal_difference
* points
* position

Die Tabelle wird aus den Matchresultaten berechnet. Sie soll nicht unabhängig von den Spielergebnissen verändert werden.

9.4 Pokalwettbewerbe

Jedes Land erhält einen nationalen Pokal.

Die Anzahl der Teilnehmer richtet sich nach der definierten nationalen Fussballstruktur.

Tabelle: CupTie

* cup_tie_id
* competition_id
* season_id
* round
* home_club_id
* away_club_id
* match_id
* winner_club_id
* leg_number

Der MVP kann zunächst mit einfachen K.-o.-Wettbewerben arbeiten.

9.5 Internationale Wettbewerbe

Zwei internationale Wettbewerbe sind obligatorisch:

Diamond League

* Höchster internationaler Wettbewerb.
* Teilnahme der stärksten Clubs.
* Hohe Reputation und Einnahmen.
* Gruppenphase und anschliessende K.-o.-Phase.

Gold League

* Zweiter internationaler Wettbewerb.
* Teilnahme weiterer qualifizierter Clubs.
* Eigenständige Gruppen- und K.-o.-Phase.

Die Qualifikation erfolgt über nationale Tabellenplätze und Länderkoeffizienten.

Tabelle: InternationalQualification

* qualification_id
* country_id
* season_id
* competition_id
* league_position
* qualification_place
* club_id

⸻

10. Spiel- und Matchdaten

10.1 Match

Felder:

* match_id
* competition_id
* season_id
* match_date
* home_club_id
* away_club_id
* home_goals
* away_goals
* status
* matchday
* attendance

10.2 Match-Statistiken

Tabelle: MatchStats

* match_id
* club_id
* possession
* shots
* shots_on_target
* expected_goals
* corners
* fouls
* yellow_cards
* red_cards

10.3 Spieler-Matchdaten

Tabelle: PlayerMatchStats

* match_id
* player_id
* club_id
* starting_eleven
* position
* minutes_played
* goals
* assists
* rating
* injury_during_match

Die Spielstatistiken sind Grundlage für:

* Spielerentwicklung
* Reputation
* Medienereignisse
* Manager-XP
* Vereinsgeschichte
* Saisonrekorde

⸻

11. Weltgenerierung

Die Welt wird beim Start eines neuen Spielstands generiert.

11.1 Generierungsreihenfolge

1. Weltkonfiguration laden.
2. Länder generieren.
3. Regionen generieren.
4. Ligen erstellen.
5. Vereine erstellen.
6. Stadien erstellen.
7. Vereinsreputation und Finanzen festlegen.
8. Spielerpopulation generieren.
9. Spielerattribute und Potenziale festlegen.
10. Kader zuweisen.
11. Verträge erstellen.
12. Free Agents generieren.
13. Staff generieren.
14. Wettbewerbe erstellen.
15. Spielpläne generieren.
16. Historische Ausgangsdaten erstellen.
17. Manager-Startauswahl ermöglichen.

11.2 Seed-System

Jeder Spielstand erhält einen World Seed.

Der Seed ermöglicht reproduzierbare Weltgenerierung.

Felder:

* save_id
* world_seed
* world_generation_version
* creation_date
* current_date
* current_season

Bei gleichem Seed und gleicher Generierungsversion muss dieselbe Ausgangswelt entstehen.

Zufallsereignisse während des Spielbetriebs sollen ebenfalls kontrolliert und nachvollziehbar sein.

11.3 Weltkonfiguration

Die Spielwelt muss über eine zentrale Konfigurationsdatei steuerbar sein.

Beispiel:

{
  "world": {
    "starting_year": 2026,
    "starting_month": 7,
    "minimum_player_age": 16,
    "maximum_player_age": 42
  },
  "generation": {
    "minimum_free_agents": 100,
    "future_player_pool": 50,
    "youth_generation_enabled": true
  },
  "simulation": {
    "auto_simulation": true,
    "ai_transfers_enabled": true,
    "ai_player_development_enabled": true
  }
}

Alle wichtigen Balancingwerte müssen zentral veränderbar sein.

⸻

12. Dynamische Weltentwicklung

Die Welt darf nicht statisch bleiben.

12.1 Jährliche Generierung

Zu jeder neuen Saison:

* Neue Jugendspieler generieren.
* Spieler altern lassen.
* Spielerattribute entwickeln oder reduzieren.
* Verträge auslaufen lassen.
* Neue Verträge abschliessen.
* Transfers simulieren.
* Spieler in den Ruhestand schicken.
* Neue Staff-Mitglieder generieren.
* Vereinsfinanzen aktualisieren.
* Wettbewerbe neu aufsetzen.

12.2 Karriereende

Spieler können abhängig von Alter, Fitness, Reputation und persönlicher Situation zurücktreten.

Richtwerte:

Alter	Verhalten
30–32	Seltene Rücktritte
33–35	Zunehmende Rücktritte
36–38	Häufigere Rücktritte
39+	Hohe Rücktrittswahrscheinlichkeit

Ein Rücktritt ist nicht automatisch. Individuelle Spielerprofile und Karrieresituationen beeinflussen die Entscheidung.

12.3 Weltbevölkerung stabil halten

Die Zahl aktiver Spieler muss langfristig kontrolliert werden.

Dafür werden folgende Mechanismen verwendet:

* Jugendgenerierung
* Vertragslose Spieler
* Vereinslose Spieler
* Karriereenden
* Freigaben
* Neueinsteiger

Die Welt soll weder unbegrenzt wachsen noch in einen Spielermangel geraten.

⸻

13. AI-Vereinsdaten und Verhalten

Jeder Verein benötigt eine eigene AI-Konfiguration.

Tabelle: ClubAIProfile

Felder:

* club_id
* transfer_aggressiveness
* wage_discipline
* youth_focus
* short_term_ambition
* tactical_risk
* financial_risk
* squad_rotation
* preferred_age_profile

Beispielhafte Clubtypen:

Typ	Transferverhalten	Jugendfokus	Finanzrisiko
Topclub	Hoch	Mittel	Mittel
Ausbildungsverein	Mittel	Sehr hoch	Niedrig
Traditionsverein	Mittel	Mittel	Mittel
Aufsteiger	Niedrig	Mittel	Niedrig
Finanzstarker Club	Sehr hoch	Niedrig	Hoch
Sanierungsclub	Sehr niedrig	Mittel	Sehr niedrig

AI-Vereine sollen entsprechend ihrer wirtschaftlichen und sportlichen Situation handeln.

Sie dürfen nicht alle nach derselben Logik einkaufen.

⸻

14. Nachrichten und Ereignisse

Tabelle: Event

Felder:

* event_id
* event_type
* event_date
* involved_club_id
* involved_player_id
* involved_manager_id
* severity
* description
* outcome
* resolved

Eventtypen:

* Injury
* Transfer Rumour
* Transfer Offer
* Contract Dispute
* Player Unhappiness
* Dressing Room Conflict
* Media Interview
* Board Meeting
* Financial Problem
* Youth Breakthrough
* Manager Job Offer
* Manager Sacking
* Unexpected Event

Zusätzlich:

NewsArticle

* article_id
* publication_date
* headline
* article_text
* article_category
* related_club_id
* related_player_id
* related_event_id

Nachrichten müssen aus tatsächlichen Ereignissen der Welt entstehen. Es dürfen keine widersprüchlichen Meldungen generiert werden.

⸻

15. Historische Daten

Die Welt soll von Beginn an eine glaubwürdige Fussballgeschichte besitzen.

Für jeden Verein werden generiert:

* Gründungsjahr
* Historische Titel
* Frühere Ligazugehörigkeiten
* Frühere Auf- und Abstiege
* Historische Rivalitäten
* Frühere Vereinslegenden
* Stadiongeschichte

Diese Daten können zum Start teilweise fiktiv generiert werden.

Wichtig ist, dass historische Daten logisch zusammenpassen.

Beispiel: Ein kleiner Verein mit geringer Reputation sollte nicht ohne plausible Erklärung eine grosse Anzahl internationaler Titel besitzen.

Tabelle: ClubHistory

* history_id
* club_id
* season_id
* event_type
* competition_id
* achievement
* description

⸻

16. Datenintegrität und technische Regeln

Folgende Regeln sind verbindlich:

1. Jede Entität besitzt eine eindeutige ID.
2. Beziehungen werden über IDs und Foreign Keys hergestellt.
3. Spieler dürfen nicht gleichzeitig bei zwei Vereinen fest unter Vertrag stehen.
4. Ein Spieler darf nur einem aktiven Hauptkader zugeordnet sein.
5. Leihspieler bleiben ihrem Stammverein zugeordnet, werden aber dem Leihverein sportlich zur Verfügung gestellt.
6. Abgeschlossene Transfers dürfen nicht rückwirkend verändert werden.
7. Matchresultate sind die Grundlage der Ligatabelle.
8. Spielerstatistiken müssen mit den tatsächlichen Einsätzen übereinstimmen.
9. Jede Saison besitzt ein eindeutiges Start- und Enddatum.
10. Auf- und Abstiege müssen die Ligagrössen erhalten.
11. Spielerpotenzial bleibt für den Manager verborgen.
12. Alle Zufallsereignisse müssen über den World Seed beziehungsweise einen kontrollierten Zufallsmechanismus nachvollziehbar sein.
13. Historische Daten dürfen nicht durch aktuelle Daten überschrieben werden.
14. Gelöschte oder pensionierte Spieler müssen für historische Statistiken erhalten bleiben.

⸻

17. MVP-Umfang und Priorisierung

Die gesamte Architektur wird von Beginn an berücksichtigt. Nicht alle Funktionen müssen jedoch direkt implementiert werden.

Phase 1 – Unverzichtbarer MVP

* Länder
* Regionen in vereinfachter Form
* Ligen und Divisionen
* Vereine
* Stadien in vereinfachter Form
* Spieler und Attribute
* Potenzial und Talentklassen
* Verträge
* Free Agents
* Transferhistorie
* Managerprofil
* Liga- und Pokalwettbewerbe
* Spielpläne
* Matchresultate
* Ligatabellen
* Saisonwechsel
* Jugendspielergenerierung
* Datenbank-Speicherung und Laden

Phase 2 – Dynamische Fussballwelt

* AI-Transfers
* Vertragsverhandlungen
* Leihen
* Staff
* Spielerhistorien
* Vereinsfinanzen
* Internationale Wettbewerbe
* Spielerentwicklung
* Karriereenden
* Medienereignisse

Phase 3 – Langfristige Simulation

* Historische Rekorde
* Detaillierte Vereinsgeschichte
* Regionale Talentgenerierung
* Erweiterte AI-Clubprofile
* Internationale Länderkoeffizienten
* Langfristige Wirtschaftssimulation
* Detaillierte Spielerkarrieren
* Erweiterte Nationalmannschaftsmechaniken

⸻

18. Qualitäts- und Simulationstests

Die Weltgenerierung muss automatisiert getestet werden.

18.1 Startwelt-Tests

Bei jeder neuen Welt müssen folgende Bedingungen erfüllt sein:

* Alle definierten Ligen enthalten die korrekte Anzahl Vereine.
* Jeder Verein besitzt einen vollständigen Kader.
* Jeder Spieler besitzt gültige Attribute.
* Kein Spieler ist gleichzeitig bei mehreren Vereinen fest unter Vertrag.
* Alle Free Agents sind korrekt zugeordnet.
* Alle Wettbewerbe besitzen gültige Teilnehmer.
* Alle Vereine besitzen eine finanzielle Ausgangslage.
* Es existieren mindestens 150 zusätzliche Spieler gemäss Vorgabe.

18.2 Langzeittests

Die Welt muss mindestens 30 Saisons automatisch simuliert werden können.

Dabei werden geprüft:

* Anzahl aktiver Spieler
* Anzahl Free Agents
* Durchschnittsalter
* Durchschnitts-OVR pro Liga
* Gehaltsentwicklung
* Transferausgaben
* Vereinsverschuldung
* Anzahl Generationstalente
* Karriereenden
* Auf- und Abstiege
* Wettbewerbsintegrität

18.3 Warnsystem

Das Spiel soll intern Warnungen ausgeben, wenn beispielsweise:

* Eine Liga zu wenige Spieler besitzt.
* Zu viele Spieler vereinslos sind.
* Die durchschnittliche Spielerqualität stark steigt oder sinkt.
* Zu viele Vereine bankrottgehen.
* Die Spielergehälter schneller steigen als die Einnahmen.
* Zu viele Generationstalente entstehen.
* Ein Wettbewerb ungültige Teilnehmer besitzt.

⸻

19. Verbindliche Entwickleranweisungen

Für die Implementierung gelten folgende Regeln:

1. Die Datenbankstruktur muss modular und erweiterbar sein.
2. Spiellogik darf nicht direkt von UI-Komponenten abhängig sein.
3. Balancingwerte gehören in zentrale Konfigurationen.
4. Datenbankmigrationen müssen unterstützt werden.
5. Alle relevanten Beziehungen müssen mit Foreign Keys abgesichert sein.
6. Generierungslogik und Simulationslogik müssen getrennt sein.
7. Die Weltgenerierung muss reproduzierbar sein.
8. Jede Saison muss konsistent gespeichert werden.
9. Die Anwendung muss nach einem Neustart exakt am gespeicherten Spielstand fortsetzen können.
10. Vor grösseren Erweiterungen müssen automatisierte Tests ausgeführt werden.

Keine unnötige Komplexität im MVP: Die Architektur soll langfristig professionell sein, die erste Implementierung aber bewusst einfach bleiben.

⸻

20. Definition of Done

Die Database & World Generation Specification gilt als umgesetzt, wenn:

* Eine neue Welt mit Seed generiert werden kann.
* Alle Länder und Ligen korrekt erstellt werden.
* Jeder Verein einen plausiblen Kader besitzt.
* Mindestens 150 zusätzliche Spieler vorhanden sind.
* Spielerattribute und verborgenes Potenzial korrekt generiert werden.
* Verträge und Vereinszugehörigkeiten konsistent sind.
* Wettbewerbe und Spielpläne funktionieren.
* Ein kompletter Spielstand gespeichert und geladen werden kann.
* Eine Saison simuliert und abgeschlossen werden kann.
* Auf- und Abstiege korrekt durchgeführt werden.
* Neue Jugendspieler generiert werden.
* Die Datenbank mindestens 30 Saisons ohne strukturelle Fehler übersteht.

Ergebnis: Eine reproduzierbare, persistente und dynamische Fussballwelt, die als technische Grundlage für sämtliche weiteren Spielmechaniken dient.