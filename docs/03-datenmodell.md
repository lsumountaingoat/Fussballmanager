# Datenmodell

Das vollständige Schema steht in [`packages/db/migrations/0001_init.sql`](../packages/db/migrations/0001_init.sql): 69 Tabellen, 2 Ansichten. [`0002_simulation.sql`](../packages/db/migrations/0002_simulation.sql) ergänzt `id_sequence` und Indizes für die Simulation. Es ist lauffähig und getestet. Dieses Dokument erklärt Aufbau und Abweichungen.

## 1. Kern

```mermaid
erDiagram
  COUNTRY ||--o{ LEAGUE : hat
  COUNTRY ||--|| DOMESTIC_CUP : "hat genau einen"
  LEAGUE ||--o{ CLUB : umfasst
  CLUB ||--o{ CONTRACT : schliesst
  PLAYER ||--o{ CONTRACT : "höchstens einer aktiv"
  PLAYER ||--o{ LOAN : "höchstens eine aktiv"
  PLAYER ||--|| PLAYER_ATTRIBUTES : hat
  PLAYER ||--|| PLAYER_POTENTIAL : "hat, geheim"
  CLUB ||--o{ SCOUTING_REPORT : erstellt
  PLAYER ||--o{ SCOUTING_REPORT : "wird geschätzt"
  MANAGER ||--o{ MANAGER_TENURE : "höchstens eine offen"
  CLUB ||--o{ MANAGER_TENURE : "höchstens eine offen"
  COMPETITION ||--o{ COMPETITION_SEASON : "pro Saison"
  COMPETITION_SEASON ||--o{ COMPETITION_STAGE : gliedert
  COMPETITION_STAGE ||--o{ KNOCKOUT_TIE : "K.-o."
  COMPETITION_STAGE ||--o{ MATCH : "Tabelle und K.-o."
  KNOCKOUT_TIE ||--o{ MATCH : "1 oder 2 Spiele"
```

`DOMESTIC_CUP` ist eine Zeile in `competition` mit dem Typ `domestic_cup`.

Alle Wettbewerbe nutzen dieselben Bausteine. Eine Liga hat eine Tabellenstufe, die höchste Schweizer Liga zwei weitere nach dem Split. Der Pokal hat eine K.-o.-Stufe pro Runde. Diamond und Gold League kombinieren Qualifikation, Gruppen und K.-o.

## 2. Objekte aus dem Briefing

| Briefing | Tabellen |
|---|---|
| Manager, ManagerSkill, ManagerEducation | `manager`, `manager_skill`, `manager_education`, dazu `manager_tenure`, `manager_xp_entry`, `manager_ability_use`, `job_offer` |
| Club, ClubFinance, ClubFacility, Rivalry | `club`, `club_finance`, `finance_entry`, `club_facility`, `club_rivalry`, dazu `stadium`, `club_season`, `club_objective`, `club_ai_profile`, `club_honour` |
| Player, PlayerAttribute, PlayerPersonality | `player`, `player_secondary_position`, `player_attributes`, `player_trait`, `player_state`, `player_potential` |
| PlayerRelationship, PlayerCareerGoal, PlayerInjury | `player_relationship`, `player_career_goal`, `player_injury`, `player_suspension` |
| PlayerContract, Transfer | `contract`, `loan`, `transfer_offer`, `transfer` |
| League, Country, Season | `league`, `country`, `region`, `season`, `country_coefficient` |
| Competition, CompetitionSeason, Standings | `competition`, `competition_season`, `competition_entry`, `competition_stage`, `stage_club`, `knockout_tie`, `points_adjustment`, `final_standing`, Ansicht `stage_table` |
| Match, MatchEvent | `match`, `match_event`, `match_stats`, `player_match_stats` |
| Scout, ScoutingAssignment | `staff`, `scout_profile`, `scouting_assignment`, `scouting_report`, `shortlist_entry` |
| Event | `event`, `event_player`, `inbox_message`, `news_article` |
| YouthGeneration | `player` mit Status `youth` und eindeutigem `generation_key`, `market_youth` für neue 18-Jährige je Saison |
| Statistik und Karriere | `player_season_stats`, `player_development`, `player_career_event` |
| Training und Taktik | `club_tactic`, `tactic_familiarity`, `lineup_slot`, `training_session`, `player_training_focus`, `team_activity` |

## 3. Regeln, die die Datenbank selbst erzwingt

| Regel | Umsetzung |
|---|---|
| Ein aktiver Vertrag, ein Vorvertrag und eine Leihe pro Spieler | eindeutige Teilindizes |
| Ein Pokal pro Land | eindeutiger Teilindex |
| Ein Verein spielt höchstens einmal pro Tag | eindeutige Schlüssel und Trigger |
| Resultate und Transfers sind endgültig | Trigger |
| Skillstufe nur nach der vorherigen | Trigger |
| XP, Buchungen und Ereignisse nur einmal | eindeutiger `source_key` oder `dedupe_key` |
| Minus nur im Kreditrahmen | CHECK auf `club_finance` |
| Jede Meldung hat genau einen Anlass | CHECK auf `news_article` |
| Ein Job pro Manager, ein Manager pro Verein | eindeutige Teilindizes |

Regeln über mehrere Tabellen prüft die Engine nach jedem simulierten Tag im Testlauf. Beispiele: Aktive Spieler haben einen Vertrag, Kader haben 22 bis 26 Spieler, Ligen die richtige Grösse (Testplan T-20 ff.).

## 4. Abweichungen von der Database-Spec

| Spec | Umsetzung | Grund |
|---|---|---|
| Listen in Feldern (`rival_club_ids`, `promoted_club_ids`, `secondary_positions`) | eigene Tabellen oder `final_standing.outcome` | Fremdschlüssel und Abfragen funktionieren nur so |
| `LeagueTable` gespeichert | Ansicht `stage_table` plus eingefrorene `final_standing` | Tabelle kann nie von den Resultaten abweichen |
| `CupTie` | `knockout_tie` für Pokal, Playoffs und international | ein Baustein statt drei |
| `LeagueSeason` | `competition_season` | gilt für alle Wettbewerbe |
| `league_count`, `club_count`, Auf-/Abstiegsplätze | in `competitionConfig` | ein Ort für Regeln |
| `ManagerSkills.experience_points` | `manager_xp_entry.category` | jede Vergabe bleibt nachvollziehbar |
| `manager_level` | wird aus `total_xp` berechnet | kann nicht widersprechen |
| `current_club_id` beim Manager | offene Zeile in `manager_tenure` | eine Quelle statt zwei |
| `fictional_country_code` | `code` mit echtem Kürzel, z. B. SUI | Länder heissen wie in Wirklichkeit (E-01) |
| sechs Scouting-Regionen, Spielerstatus | dazu Region `north_america` und Status `abroad` | Auslandstalente (B-06) |
| `NamePool` | Datei im Code | bläht sonst jeden Spielstand auf |
| Vertragsstatus `Loan` | Tabelle `loan` | Der Vertrag bleibt beim Stammverein aktiv |

## 5. Aufbewahrung

| Daten | Regel |
|---|---|
| Resultate, Transfers, Saisonstatistiken, Schlusstabellen, Titel | für immer |
| Matchereignisse und Einzelstatistiken | eigene Spiele für immer, übrige Spiele im eigenen Wettbewerb bis Saisonende |
| Buchungen der KI-Vereine | Monatssummen, nach Saisonende eine Jahressumme je Art |
| Nachrichten der Welt | drei Saisons |
| Zurückgetretene Spieler | Name, Verträge, Statistiken und Lebenslauf bleiben, Attribute und Potenzial werden gelöscht |
| Verletzungen fremder Spieler unter 28 Tagen | bis Saisonende |
| Jugendliche und Auslandstalente ohne Profieinsatz, die aufhören | werden gelöscht |

Gemessen mit einer echten Simulation über 30 Saisons: 77 MB. Buchungen und Nachrichten kommen in den Etappen 5 und 7 dazu, die Grenze von 120 MB bleibt deshalb unter Beobachtung. `npm run measure:save` rechnet mit Fülldaten inklusive dieser Teile.


## Im Speicher seit Etappe 5

`finance_entry` (Mensch alle, KI zwei Saisonen), `transfer_offer` (offene und die der laufenden Saison), `scouting_assignment`, `scouting_report`, `shortlist_entry` (alle ganz), `loan` (nur aktive Leihen). Ladefilter stehen in `save.ts` (`WINDOW`). Verträge mit Status `pre_contract` bleiben im Speicher, bis sie am 1. Juli in Kraft treten oder verfallen. Neue Migrationen waren nicht nötig.
