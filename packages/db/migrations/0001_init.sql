-- Migration 0001: vollständiges Grundschema eines Spielstands (eine SQLite-Datei = ein Spielstand).
-- Daten: ISO-Text (JJJJ-MM-TT). Geld: ganze Spielwährung. Werte 1-100 bzw. 0-100 wie in der Balancing Bible.

-- ───────────── Spielstand ─────────────
CREATE TABLE save_game (
  save_id                  TEXT PRIMARY KEY,
  name                     TEXT NOT NULL,
  world_seed               TEXT NOT NULL,
  world_generation_version INTEGER NOT NULL,
  balance_version          INTEGER NOT NULL,
  created_at               TEXT NOT NULL,
  game_date                TEXT NOT NULL,
  current_season_id        INTEGER REFERENCES season(season_id),
  singleton                INTEGER NOT NULL DEFAULT 1 UNIQUE CHECK (singleton = 1)
) STRICT;

-- Jeder Simulationsschritt läuft genau einmal, z. B. 'season-end:2026' oder 'day:2026-08-15'.
CREATE TABLE processed_step (
  step_key     TEXT PRIMARY KEY,
  game_date    TEXT NOT NULL
) STRICT, WITHOUT ROWID;

-- ───────────── Welt ─────────────
CREATE TABLE country (
  country_id                INTEGER PRIMARY KEY,
  key                       TEXT NOT NULL UNIQUE,
  name                      TEXT NOT NULL UNIQUE,                -- echter Ländername auf Deutsch
  code                      TEXT NOT NULL UNIQUE,                -- dreistellig, z. B. SUI
  continent                 TEXT NOT NULL,
  -- Länder ohne Ligen liefern nur Nationalitäten und Scouting-Regionen.
  has_leagues               INTEGER NOT NULL CHECK (has_leagues IN (0, 1)),
  scouting_region           TEXT NOT NULL CHECK (scouting_region IN ('west_europe', 'east_europe', 'scandinavia', 'south_america', 'north_america', 'africa', 'asia')),
  reputation                INTEGER NOT NULL CHECK (reputation BETWEEN 1 AND 100),
  football_quality          INTEGER NOT NULL CHECK (football_quality BETWEEN 1 AND 100),   -- Talentindex aus nationConfig, steuert die Talente
  youth_development_quality INTEGER NOT NULL CHECK (youth_development_quality BETWEEN 1 AND 100),
  financial_strength        INTEGER NOT NULL CHECK (financial_strength BETWEEN 1 AND 100)
) STRICT;

CREATE TABLE region (
  region_id           INTEGER PRIMARY KEY,
  country_id          INTEGER NOT NULL REFERENCES country(country_id),
  name                TEXT NOT NULL,
  population          INTEGER NOT NULL CHECK (population > 0),
  youth_talent_factor REAL NOT NULL,
  regional_reputation INTEGER NOT NULL CHECK (regional_reputation BETWEEN 1 AND 100)
) STRICT;

CREATE TABLE season (
  season_id  INTEGER PRIMARY KEY,          -- Startjahr, z. B. 2026
  start_date TEXT NOT NULL UNIQUE,
  end_date   TEXT NOT NULL UNIQUE,
  status     TEXT NOT NULL CHECK (status IN ('upcoming', 'active', 'completed')),
  CHECK (end_date > start_date)
) STRICT;
CREATE UNIQUE INDEX one_active_season ON season(status) WHERE status = 'active';

CREATE TABLE country_coefficient (
  country_id INTEGER NOT NULL REFERENCES country(country_id),
  season_id  INTEGER NOT NULL REFERENCES season(season_id),
  points     REAL NOT NULL,
  PRIMARY KEY (country_id, season_id)
) STRICT, WITHOUT ROWID;

-- ───────────── Ligen und Vereine ─────────────
CREATE TABLE league (
  league_id       INTEGER PRIMARY KEY,
  key             TEXT NOT NULL UNIQUE,    -- verweist auf competitionConfig.leagues; dort stehen Format und Auf-/Abstieg
  country_id      INTEGER NOT NULL REFERENCES country(country_id),
  name            TEXT NOT NULL,
  division_level  INTEGER NOT NULL CHECK (division_level BETWEEN 1 AND 5),
  reputation      INTEGER NOT NULL CHECK (reputation BETWEEN 1 AND 100),
  financial_level INTEGER NOT NULL CHECK (financial_level BETWEEN 1 AND 100),
  UNIQUE (country_id, division_level)
) STRICT;

CREATE TABLE club (
  club_id             INTEGER PRIMARY KEY,
  name                TEXT NOT NULL UNIQUE,
  short_name          TEXT NOT NULL,
  country_id          INTEGER NOT NULL REFERENCES country(country_id),
  region_id           INTEGER NOT NULL REFERENCES region(region_id),
  league_id           INTEGER REFERENCES league(league_id),   -- NULL = Reservepool
  founded_year        INTEGER NOT NULL,
  primary_color       TEXT NOT NULL,
  secondary_color     TEXT NOT NULL,
  crest_seed          TEXT NOT NULL,                           -- Wappen wird daraus gezeichnet
  club_type           TEXT NOT NULL,
  philosophy          TEXT NOT NULL,
  reputation          INTEGER NOT NULL CHECK (reputation BETWEEN 1 AND 100),
  fanbase_size        INTEGER NOT NULL CHECK (fanbase_size >= 0),
  financial_strength  INTEGER NOT NULL CHECK (financial_strength BETWEEN 1 AND 100),
  ambition            INTEGER NOT NULL CHECK (ambition BETWEEN 1 AND 100),
  preferred_formation TEXT NOT NULL,
  playing_style       TEXT NOT NULL,
  captain_id          INTEGER REFERENCES player(player_id)
) STRICT;
CREATE INDEX club_by_league ON club(league_id);

CREATE TABLE stadium (
  stadium_id       INTEGER PRIMARY KEY,
  club_id          INTEGER NOT NULL UNIQUE REFERENCES club(club_id),
  name             TEXT NOT NULL,
  capacity         INTEGER NOT NULL CHECK (capacity > 0),
  condition        INTEGER NOT NULL CHECK (condition BETWEEN 0 AND 100),
  atmosphere       INTEGER NOT NULL CHECK (atmosphere BETWEEN 0 AND 100),
  ticket_price     INTEGER NOT NULL CHECK (ticket_price >= 0)
) STRICT;

CREATE TABLE club_facility (
  club_id            INTEGER NOT NULL REFERENCES club(club_id),
  facility_type      TEXT NOT NULL CHECK (facility_type IN ('youthAcademy', 'scoutingNetwork', 'trainingCentre', 'medical', 'coachingStaff', 'stadium')),
  level              INTEGER NOT NULL CHECK (level BETWEEN 1 AND 10),
  upgrade_ready_date TEXT,                                      -- NULL = kein Ausbau im Gang
  PRIMARY KEY (club_id, facility_type)
) STRICT, WITHOUT ROWID;

CREATE TABLE club_ai_profile (
  club_id                 INTEGER PRIMARY KEY REFERENCES club(club_id),
  strategy                TEXT NOT NULL,
  transfer_aggressiveness INTEGER NOT NULL CHECK (transfer_aggressiveness BETWEEN 0 AND 100),
  wage_discipline         INTEGER NOT NULL CHECK (wage_discipline BETWEEN 0 AND 100),
  youth_focus             INTEGER NOT NULL CHECK (youth_focus BETWEEN 0 AND 100),
  short_term_ambition     INTEGER NOT NULL CHECK (short_term_ambition BETWEEN 0 AND 100),
  tactical_risk           INTEGER NOT NULL CHECK (tactical_risk BETWEEN 0 AND 100),
  financial_risk          INTEGER NOT NULL CHECK (financial_risk BETWEEN 0 AND 100),
  squad_rotation          INTEGER NOT NULL CHECK (squad_rotation BETWEEN 0 AND 100),
  preferred_age           INTEGER NOT NULL
) STRICT;

CREATE TABLE club_rivalry (
  club_a_id INTEGER NOT NULL REFERENCES club(club_id),
  club_b_id INTEGER NOT NULL REFERENCES club(club_id),
  origin    TEXT NOT NULL CHECK (origin IN ('regional', 'historical', 'sporting', 'event')),
  intensity INTEGER NOT NULL CHECK (intensity BETWEEN 1 AND 100),
  PRIMARY KEY (club_a_id, club_b_id),
  CHECK (club_a_id < club_b_id)                                 -- jedes Paar nur einmal
) STRICT, WITHOUT ROWID;

CREATE TABLE club_season (
  club_id          INTEGER NOT NULL REFERENCES club(club_id),
  season_id        INTEGER NOT NULL REFERENCES season(season_id),
  league_id        INTEGER REFERENCES league(league_id),
  board_confidence INTEGER NOT NULL CHECK (board_confidence BETWEEN 0 AND 100),
  fan_confidence   INTEGER NOT NULL CHECK (fan_confidence BETWEEN 0 AND 100),
  PRIMARY KEY (club_id, season_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE club_objective (
  objective_id INTEGER PRIMARY KEY,
  club_id      INTEGER NOT NULL,
  season_id    INTEGER NOT NULL,
  type         TEXT NOT NULL,
  target_value INTEGER,
  importance   INTEGER NOT NULL CHECK (importance BETWEEN 1 AND 5),
  status       TEXT NOT NULL CHECK (status IN ('open', 'reached', 'missed')),
  FOREIGN KEY (club_id, season_id) REFERENCES club_season(club_id, season_id)
) STRICT;

CREATE TABLE club_honour (
  honour_id      INTEGER PRIMARY KEY,
  club_id        INTEGER NOT NULL REFERENCES club(club_id),
  season_year    INTEGER NOT NULL,                              -- darf vor Spielbeginn liegen
  type           TEXT NOT NULL CHECK (type IN ('league_title', 'cup', 'diamond_league', 'gold_league', 'promotion', 'relegation', 'legend', 'stadium')),
  competition_id INTEGER REFERENCES competition(competition_id),
  description    TEXT NOT NULL
) STRICT;
CREATE INDEX club_honour_by_club ON club_honour(club_id);

-- ───────────── Finanzen ─────────────
CREATE TABLE club_finance (
  club_id         INTEGER PRIMARY KEY REFERENCES club(club_id),
  balance         INTEGER NOT NULL,
  debt            INTEGER NOT NULL DEFAULT 0 CHECK (debt >= 0),
  credit_limit    INTEGER NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),
  transfer_budget INTEGER NOT NULL CHECK (transfer_budget >= 0),
  wage_budget     INTEGER NOT NULL CHECK (wage_budget >= 0),    -- pro Woche
  status          TEXT NOT NULL CHECK (status IN ('veryStable', 'stable', 'strained', 'critical', 'insolvent')),
  -- Negativ nur im Rahmen eines bewilligten Kredits.
  CHECK (balance >= -credit_limit)
) STRICT;

-- Für den eigenen Verein jede Buchung, für KI-Vereine Monatssummen je Art.
CREATE TABLE finance_entry (
  entry_id   INTEGER PRIMARY KEY,
  club_id    INTEGER NOT NULL REFERENCES club(club_id),
  season_id  INTEGER NOT NULL REFERENCES season(season_id),
  entry_date TEXT NOT NULL,
  type       TEXT NOT NULL,
  amount     INTEGER NOT NULL CHECK (amount <> 0),              -- positiv = Einnahme
  source_key TEXT NOT NULL UNIQUE                               -- verhindert Doppelbuchungen
) STRICT;
CREATE INDEX finance_entry_by_club ON finance_entry(club_id, season_id);

-- ───────────── Spieler ─────────────
CREATE TABLE player (
  player_id             INTEGER PRIMARY KEY,
  first_name            TEXT NOT NULL,
  last_name             TEXT NOT NULL,
  date_of_birth         TEXT NOT NULL,
  nationality_id        INTEGER NOT NULL REFERENCES country(country_id),
  second_nationality_id INTEGER REFERENCES country(country_id),
  birthplace_region_id  INTEGER REFERENCES region(region_id),
  height_cm             INTEGER NOT NULL CHECK (height_cm BETWEEN 150 AND 215),
  preferred_foot        TEXT NOT NULL CHECK (preferred_foot IN ('left', 'right', 'both')),
  primary_position      TEXT NOT NULL CHECK (primary_position IN ('TW', 'IV', 'LV', 'RV', 'LAV', 'RAV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST')),
  ambition              INTEGER NOT NULL CHECK (ambition BETWEEN 1 AND 100),
  professionalism       INTEGER NOT NULL CHECK (professionalism BETWEEN 1 AND 100),
  loyalty               INTEGER NOT NULL CHECK (loyalty BETWEEN 1 AND 100),
  adaptability          INTEGER NOT NULL CHECK (adaptability BETWEEN 1 AND 100),
  injury_proneness      INTEGER NOT NULL CHECK (injury_proneness BETWEEN 1 AND 100),
  reputation            INTEGER NOT NULL CHECK (reputation BETWEEN 0 AND 100),
  -- abroad = Talent in einem Land ohne Liga im Spiel, nur über Scouting zu finden
  career_status         TEXT NOT NULL CHECK (career_status IN ('future', 'youth', 'abroad', 'active', 'free_agent', 'retired', 'left_football')),
  youth_club_id         INTEGER REFERENCES club(club_id),
  appears_on            TEXT NOT NULL,                          -- ab diesem Datum sichtbar
  generation_key        TEXT NOT NULL UNIQUE,                   -- verhindert doppelt erzeugte Spieler
  CHECK ((career_status = 'youth') = (youth_club_id IS NOT NULL) OR career_status IN ('retired', 'left_football'))
) STRICT;
CREATE INDEX player_by_status ON player(career_status);
CREATE INDEX player_by_youth_club ON player(youth_club_id) WHERE career_status = 'youth';

-- Neue 18-Jährige, die vor einer Saison ohne Verein auf den Markt kommen. Jeder Spieler höchstens einmal.
CREATE TABLE market_youth (
  player_id INTEGER PRIMARY KEY REFERENCES player(player_id),
  season_id INTEGER NOT NULL REFERENCES season(season_id)
) STRICT;
CREATE INDEX market_youth_by_season ON market_youth(season_id);

CREATE TABLE player_secondary_position (
  player_id INTEGER NOT NULL REFERENCES player(player_id),
  position  TEXT NOT NULL CHECK (position IN ('TW', 'IV', 'LV', 'RV', 'LAV', 'RAV', 'ZDM', 'ZM', 'ZOM', 'LM', 'RM', 'LF', 'RF', 'ST')),
  PRIMARY KEY (player_id, position)
) STRICT, WITHOUT ROWID;

-- Werte mit einer Nachkommastelle, damit kleine Fortschritte nicht verloren gehen. Anzeige gerundet.
CREATE TABLE player_attributes (
  player_id           INTEGER PRIMARY KEY REFERENCES player(player_id),
  passing             REAL NOT NULL CHECK (passing BETWEEN 1 AND 100),
  shooting            REAL NOT NULL CHECK (shooting BETWEEN 1 AND 100),
  ball_control        REAL NOT NULL CHECK (ball_control BETWEEN 1 AND 100),
  dribbling           REAL NOT NULL CHECK (dribbling BETWEEN 1 AND 100),
  crossing            REAL NOT NULL CHECK (crossing BETWEEN 1 AND 100),
  heading             REAL NOT NULL CHECK (heading BETWEEN 1 AND 100),
  tackling            REAL NOT NULL CHECK (tackling BETWEEN 1 AND 100),
  defensive_awareness REAL NOT NULL CHECK (defensive_awareness BETWEEN 1 AND 100),
  vision              REAL NOT NULL CHECK (vision BETWEEN 1 AND 100),
  decisions           REAL NOT NULL CHECK (decisions BETWEEN 1 AND 100),
  positioning         REAL NOT NULL CHECK (positioning BETWEEN 1 AND 100),
  concentration       REAL NOT NULL CHECK (concentration BETWEEN 1 AND 100),
  aggression          REAL NOT NULL CHECK (aggression BETWEEN 1 AND 100),
  leadership          REAL NOT NULL CHECK (leadership BETWEEN 1 AND 100),
  teamwork            REAL NOT NULL CHECK (teamwork BETWEEN 1 AND 100),
  work_rate           REAL NOT NULL CHECK (work_rate BETWEEN 1 AND 100),
  pace                REAL NOT NULL CHECK (pace BETWEEN 1 AND 100),
  acceleration        REAL NOT NULL CHECK (acceleration BETWEEN 1 AND 100),
  stamina             REAL NOT NULL CHECK (stamina BETWEEN 1 AND 100),
  strength            REAL NOT NULL CHECK (strength BETWEEN 1 AND 100),
  jumping             REAL NOT NULL CHECK (jumping BETWEEN 1 AND 100),
  agility             REAL NOT NULL CHECK (agility BETWEEN 1 AND 100),
  gk_reflexes         REAL NOT NULL CHECK (gk_reflexes BETWEEN 1 AND 100),
  gk_positioning      REAL NOT NULL CHECK (gk_positioning BETWEEN 1 AND 100),
  gk_handling         REAL NOT NULL CHECK (gk_handling BETWEEN 1 AND 100),
  gk_one_on_one       REAL NOT NULL CHECK (gk_one_on_one BETWEEN 1 AND 100),
  gk_distribution     REAL NOT NULL CHECK (gk_distribution BETWEEN 1 AND 100),
  gk_aerial_ability   REAL NOT NULL CHECK (gk_aerial_ability BETWEEN 1 AND 100)
) STRICT;

-- GEHEIM: nur Entwicklungs-, Markt- und Scouting-Engine lesen diese Tabelle. Nie an die Oberfläche geben.
CREATE TABLE player_potential (
  player_id        INTEGER PRIMARY KEY REFERENCES player(player_id),
  hidden_potential INTEGER NOT NULL CHECK (hidden_potential BETWEEN 40 AND 100),
  development_rate REAL NOT NULL CHECK (development_rate > 0),
  decline_rate     REAL NOT NULL CHECK (decline_rate > 0),
  peak_age         INTEGER NOT NULL,
  attribute_limits TEXT NOT NULL CHECK (json_valid(attribute_limits))   -- Limit je Attribut
) STRICT;

CREATE TABLE player_state (
  player_id INTEGER PRIMARY KEY REFERENCES player(player_id),
  overall   INTEGER NOT NULL CHECK (overall BETWEEN 1 AND 100),         -- abgeleitet, zum Sortieren gespeichert
  fitness   REAL NOT NULL CHECK (fitness BETWEEN 0 AND 100),
  morale    REAL NOT NULL CHECK (morale BETWEEN 0 AND 100),
  form      REAL NOT NULL CHECK (form BETWEEN 0 AND 100),
  market_value INTEGER NOT NULL CHECK (market_value >= 0),
  integration  REAL NOT NULL DEFAULT 100 CHECK (integration BETWEEN 0 AND 100)
) STRICT;

CREATE TABLE player_trait (
  player_id INTEGER NOT NULL REFERENCES player(player_id),
  trait     TEXT NOT NULL CHECK (trait IN ('ambitious', 'loyal', 'teamplayer', 'egoistic', 'professional', 'sensitive', 'leader', 'money_driven', 'disciplined', 'unpredictable', 'grounded')),
  strength  INTEGER NOT NULL CHECK (strength BETWEEN 1 AND 100),
  PRIMARY KEY (player_id, trait)
) STRICT, WITHOUT ROWID;

CREATE TABLE player_career_goal (
  goal_id    INTEGER PRIMARY KEY,
  player_id  INTEGER NOT NULL REFERENCES player(player_id),
  type       TEXT NOT NULL CHECK (type IN ('regular_starter', 'higher_league', 'international', 'more_salary', 'win_title', 'home_club', 'retire')),
  priority   INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 3),
  status     TEXT NOT NULL CHECK (status IN ('active', 'reached', 'dropped')),
  created_on TEXT NOT NULL
) STRICT;
CREATE UNIQUE INDEX one_active_goal_per_type ON player_career_goal(player_id, type) WHERE status = 'active';

CREATE TABLE player_relationship (
  player_a_id INTEGER NOT NULL REFERENCES player(player_id),
  player_b_id INTEGER NOT NULL REFERENCES player(player_id),
  value       INTEGER NOT NULL CHECK (value BETWEEN -100 AND 100),
  PRIMARY KEY (player_a_id, player_b_id),
  CHECK (player_a_id < player_b_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX relationship_by_b ON player_relationship(player_b_id);

CREATE TABLE player_injury (
  injury_id   INTEGER PRIMARY KEY,
  player_id   INTEGER NOT NULL REFERENCES player(player_id),
  type        TEXT NOT NULL,
  start_date  TEXT NOT NULL,
  return_date TEXT NOT NULL,
  match_id    INTEGER REFERENCES match(match_id) ON DELETE SET NULL,
  status      TEXT NOT NULL CHECK (status IN ('active', 'healed')),
  CHECK (return_date > start_date)
) STRICT;
CREATE UNIQUE INDEX one_active_injury ON player_injury(player_id) WHERE status = 'active';

CREATE TABLE player_suspension (
  suspension_id     INTEGER PRIMARY KEY,
  player_id         INTEGER NOT NULL REFERENCES player(player_id),
  competition_id    INTEGER NOT NULL REFERENCES competition(competition_id),
  matches_remaining INTEGER NOT NULL CHECK (matches_remaining >= 0),
  reason            TEXT NOT NULL
) STRICT;

CREATE TABLE player_season_stats (
  player_id      INTEGER NOT NULL REFERENCES player(player_id),
  season_id      INTEGER NOT NULL REFERENCES season(season_id),
  club_id        INTEGER NOT NULL REFERENCES club(club_id),
  competition_id INTEGER NOT NULL REFERENCES competition(competition_id),
  appearances    INTEGER NOT NULL DEFAULT 0,
  starts         INTEGER NOT NULL DEFAULT 0,
  minutes_played INTEGER NOT NULL DEFAULT 0,
  goals          INTEGER NOT NULL DEFAULT 0,
  assists        INTEGER NOT NULL DEFAULT 0,
  yellow_cards   INTEGER NOT NULL DEFAULT 0,
  red_cards      INTEGER NOT NULL DEFAULT 0,
  rating_sum     REAL NOT NULL DEFAULT 0,                       -- Durchschnitt = rating_sum / appearances
  PRIMARY KEY (player_id, season_id, club_id, competition_id),
  CHECK (starts <= appearances)
) STRICT, WITHOUT ROWID;

-- Grundlage der Entwicklungskurve: ein Punkt pro Saison.
CREATE TABLE player_development (
  player_id  INTEGER NOT NULL REFERENCES player(player_id),
  season_id  INTEGER NOT NULL REFERENCES season(season_id),
  overall    INTEGER NOT NULL,
  attributes TEXT CHECK (attributes IS NULL OR json_valid(attributes)),   -- nur für Spieler im eigenen Verein
  PRIMARY KEY (player_id, season_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE player_career_event (
  career_event_id INTEGER PRIMARY KEY,
  player_id       INTEGER NOT NULL REFERENCES player(player_id),
  event_date      TEXT NOT NULL,
  type            TEXT NOT NULL,
  club_id         INTEGER REFERENCES club(club_id),
  competition_id  INTEGER REFERENCES competition(competition_id),
  description     TEXT NOT NULL
) STRICT;
CREATE INDEX career_event_by_player ON player_career_event(player_id);

-- ───────────── Verträge und Transfers ─────────────
CREATE TABLE contract (
  contract_id     INTEGER PRIMARY KEY,
  player_id       INTEGER NOT NULL REFERENCES player(player_id),
  club_id         INTEGER NOT NULL REFERENCES club(club_id),
  start_date      TEXT NOT NULL,
  end_date        TEXT NOT NULL,
  weekly_salary   INTEGER NOT NULL CHECK (weekly_salary >= 0),
  squad_role      TEXT NOT NULL CHECK (squad_role IN ('team_leader', 'leader', 'regular', 'rotation', 'backup', 'talent')),
  release_clause  INTEGER CHECK (release_clause > 0),
  signing_bonus   INTEGER NOT NULL DEFAULT 0 CHECK (signing_bonus >= 0),
  appearance_bonus INTEGER NOT NULL DEFAULT 0 CHECK (appearance_bonus >= 0),
  goal_bonus      INTEGER NOT NULL DEFAULT 0 CHECK (goal_bonus >= 0),
  promotion_bonus INTEGER NOT NULL DEFAULT 0 CHECK (promotion_bonus >= 0),
  status          TEXT NOT NULL CHECK (status IN ('active', 'pre_contract', 'expired', 'terminated')),
  CHECK (end_date > start_date)
) STRICT;
CREATE UNIQUE INDEX one_active_contract ON contract(player_id) WHERE status = 'active';
CREATE UNIQUE INDEX one_pre_contract ON contract(player_id) WHERE status = 'pre_contract';
CREATE INDEX contract_by_club ON contract(club_id) WHERE status = 'active';

CREATE TABLE loan (
  loan_id             INTEGER PRIMARY KEY,
  player_id           INTEGER NOT NULL REFERENCES player(player_id),
  parent_club_id      INTEGER NOT NULL REFERENCES club(club_id),
  loan_club_id        INTEGER NOT NULL REFERENCES club(club_id),
  start_date          TEXT NOT NULL,
  end_date            TEXT NOT NULL,
  wage_share_percent  INTEGER NOT NULL CHECK (wage_share_percent BETWEEN 0 AND 100),
  purchase_price      INTEGER CHECK (purchase_price > 0),       -- NULL = keine Kaufoption
  recall_allowed      INTEGER NOT NULL CHECK (recall_allowed IN (0, 1)),
  status              TEXT NOT NULL CHECK (status IN ('active', 'ended')),
  CHECK (parent_club_id <> loan_club_id),
  CHECK (end_date > start_date)
) STRICT;
CREATE UNIQUE INDEX one_active_loan ON loan(player_id) WHERE status = 'active';
CREATE INDEX loan_by_loan_club ON loan(loan_club_id) WHERE status = 'active';

CREATE TABLE transfer_offer (
  offer_id         INTEGER PRIMARY KEY,
  player_id        INTEGER NOT NULL REFERENCES player(player_id),
  selling_club_id  INTEGER REFERENCES club(club_id),            -- NULL = vereinslos
  buying_club_id   INTEGER NOT NULL REFERENCES club(club_id),
  type             TEXT NOT NULL CHECK (type IN ('permanent', 'loan', 'free', 'pre_contract')),
  stage            TEXT NOT NULL CHECK (stage IN ('club', 'player', 'done')),
  status           TEXT NOT NULL CHECK (status IN ('pending', 'negotiation', 'accepted', 'rejected', 'completed', 'cancelled')),
  fee              INTEGER NOT NULL DEFAULT 0 CHECK (fee >= 0),
  bonus_terms      TEXT CHECK (bonus_terms IS NULL OR json_valid(bonus_terms)),
  contract_terms   TEXT CHECK (contract_terms IS NULL OR json_valid(contract_terms)),
  rounds           INTEGER NOT NULL DEFAULT 0,
  created_on       TEXT NOT NULL,
  expires_on       TEXT NOT NULL
) STRICT;
CREATE INDEX offer_open ON transfer_offer(status, expires_on);

CREATE TABLE transfer (
  transfer_id     INTEGER PRIMARY KEY,
  player_id       INTEGER NOT NULL REFERENCES player(player_id),
  from_club_id    INTEGER REFERENCES club(club_id),
  to_club_id      INTEGER REFERENCES club(club_id),
  transfer_date   TEXT NOT NULL,
  season_id       INTEGER NOT NULL REFERENCES season(season_id),
  type            TEXT NOT NULL CHECK (type IN ('permanent', 'loan', 'loan_return', 'free', 'pre_contract', 'youth_promotion', 'contract_termination', 'contract_expiry')),
  fee             INTEGER NOT NULL DEFAULT 0 CHECK (fee >= 0),
  weekly_salary   INTEGER,
  CHECK (from_club_id IS NOT NULL OR to_club_id IS NOT NULL),
  CHECK (from_club_id IS NOT to_club_id OR type = 'youth_promotion')
) STRICT;
CREATE INDEX transfer_by_player ON transfer(player_id);
CREATE INDEX transfer_by_season ON transfer(season_id);
CREATE TRIGGER transfer_is_final_update BEFORE UPDATE ON transfer
BEGIN SELECT RAISE(ABORT, 'Abgeschlossene Transfers sind unveränderlich'); END;
CREATE TRIGGER transfer_is_final_delete BEFORE DELETE ON transfer
BEGIN SELECT RAISE(ABORT, 'Abgeschlossene Transfers sind unveränderlich'); END;

-- Wer spielt sportlich wo: aktiver Vertrag, ausser eine aktive Leihe verschiebt den Spieler.
CREATE VIEW squad_member AS
SELECT c.player_id,
       COALESCE(l.loan_club_id, c.club_id) AS club_id,
       c.club_id                           AS contract_club_id,
       l.loan_id,
       c.contract_id,
       c.squad_role
FROM contract c
LEFT JOIN loan l ON l.player_id = c.player_id AND l.status = 'active'
WHERE c.status = 'active';

-- ───────────── Personal und Scouting ─────────────
CREATE TABLE staff (
  staff_id          INTEGER PRIMARY KEY,
  first_name        TEXT NOT NULL,
  last_name         TEXT NOT NULL,
  nationality_id    INTEGER NOT NULL REFERENCES country(country_id),
  date_of_birth     TEXT NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('assistant', 'head_scout', 'scout', 'fitness_coach', 'goalkeeping_coach', 'youth_coach', 'medical')),
  skill_level       INTEGER NOT NULL CHECK (skill_level BETWEEN 1 AND 100),
  reputation        INTEGER NOT NULL CHECK (reputation BETWEEN 0 AND 100),
  club_id           INTEGER REFERENCES club(club_id),
  weekly_salary     INTEGER NOT NULL CHECK (weekly_salary >= 0),
  contract_end_date TEXT,
  CHECK ((club_id IS NULL) = (contract_end_date IS NULL))
) STRICT;
CREATE INDEX staff_by_club ON staff(club_id);

CREATE TABLE scout_profile (
  staff_id         INTEGER PRIMARY KEY REFERENCES staff(staff_id),
  talent_judgement INTEGER NOT NULL CHECK (talent_judgement BETWEEN 1 AND 100),
  ability_judgement INTEGER NOT NULL CHECK (ability_judgement BETWEEN 1 AND 100),
  experience       INTEGER NOT NULL CHECK (experience BETWEEN 1 AND 100),
  region_knowledge TEXT NOT NULL CHECK (json_valid(region_knowledge))
) STRICT;

CREATE TABLE scouting_assignment (
  assignment_id INTEGER PRIMARY KEY,
  club_id       INTEGER NOT NULL REFERENCES club(club_id),
  staff_id      INTEGER NOT NULL REFERENCES staff(staff_id),
  target_player_id INTEGER REFERENCES player(player_id),        -- NULL = Suche nach Filter
  criteria      TEXT NOT NULL CHECK (json_valid(criteria)),
  start_date    TEXT NOT NULL,
  end_date      TEXT NOT NULL,
  cost          INTEGER NOT NULL CHECK (cost >= 0),
  status        TEXT NOT NULL CHECK (status IN ('active', 'completed', 'cancelled')),
  CHECK (end_date > start_date)
) STRICT;
CREATE UNIQUE INDEX one_assignment_per_scout ON scouting_assignment(staff_id) WHERE status = 'active';

-- Nur Schätzungen. Alles, was die Oberfläche über Potenzial weiss, kommt von hier.
CREATE TABLE scouting_report (
  club_id         INTEGER NOT NULL REFERENCES club(club_id),
  player_id       INTEGER NOT NULL REFERENCES player(player_id),
  updated_on      TEXT NOT NULL,
  weeks_observed  REAL NOT NULL CHECK (weeks_observed >= 0),
  accuracy        REAL NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  overall_low     INTEGER NOT NULL,
  overall_high    INTEGER NOT NULL,
  potential_low   INTEGER,                                       -- Spanne, nie der echte Wert
  potential_high  INTEGER,
  talent_tag      TEXT CHECK (talent_tag IN ('talent', 'interesting', 'great', 'super', 'exceptional', 'generational')),
  wage_low        INTEGER,
  wage_high       INTEGER,
  findings        TEXT NOT NULL CHECK (json_valid(findings)),
  PRIMARY KEY (club_id, player_id),
  CHECK (overall_low < overall_high),
  CHECK ((potential_low IS NULL AND potential_high IS NULL) OR potential_low < potential_high)
) STRICT, WITHOUT ROWID;

CREATE TABLE shortlist_entry (
  manager_id INTEGER NOT NULL REFERENCES manager(manager_id),
  player_id  INTEGER NOT NULL REFERENCES player(player_id),
  priority   INTEGER NOT NULL CHECK (priority BETWEEN 1 AND 3),
  note       TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (manager_id, player_id)
) STRICT, WITHOUT ROWID;

-- ───────────── Manager ─────────────
CREATE TABLE manager (
  manager_id     INTEGER PRIMARY KEY,
  is_user        INTEGER NOT NULL CHECK (is_user IN (0, 1)),
  first_name     TEXT NOT NULL,
  last_name      TEXT NOT NULL,
  date_of_birth  TEXT NOT NULL,
  nationality_id INTEGER NOT NULL REFERENCES country(country_id),
  start_profile  TEXT CHECK (start_profile IN ('tactician', 'talentScout', 'motivator', 'negotiator', 'allrounder')),
  reputation     REAL NOT NULL CHECK (reputation BETWEEN 0 AND 100),
  media_reputation REAL NOT NULL DEFAULT 50 CHECK (media_reputation BETWEEN 0 AND 100),
  total_xp       INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),  -- Level und Punkte werden daraus berechnet
  private_funds  INTEGER NOT NULL DEFAULT 0 CHECK (private_funds >= 0),
  career_status  TEXT NOT NULL CHECK (career_status IN ('employed', 'unemployed', 'retired'))
) STRICT;
CREATE UNIQUE INDEX one_user_manager ON manager(is_user) WHERE is_user = 1;

-- Karrierehistorie und aktueller Job in einem. Offen = end_date NULL.
CREATE TABLE manager_tenure (
  tenure_id   INTEGER PRIMARY KEY,
  manager_id  INTEGER NOT NULL REFERENCES manager(manager_id),
  club_id     INTEGER NOT NULL REFERENCES club(club_id),
  start_date  TEXT NOT NULL,
  end_date    TEXT,
  weekly_salary INTEGER NOT NULL CHECK (weekly_salary >= 0),
  end_reason  TEXT CHECK (end_reason IN ('sacked', 'resigned', 'new_job', 'contract_end', 'relegated_out')),
  CHECK ((end_date IS NULL) = (end_reason IS NULL))
) STRICT;
CREATE UNIQUE INDEX one_job_per_manager ON manager_tenure(manager_id) WHERE end_date IS NULL;
CREATE UNIQUE INDEX one_manager_per_club ON manager_tenure(club_id) WHERE end_date IS NULL;

CREATE TABLE manager_skill (
  manager_id INTEGER NOT NULL REFERENCES manager(manager_id),
  category   TEXT NOT NULL CHECK (category IN ('tactics', 'scouting', 'transfers', 'leadership', 'training', 'economy', 'media')),
  stage      INTEGER NOT NULL CHECK (stage BETWEEN 1 AND 5),
  unlocked_on TEXT NOT NULL,
  PRIMARY KEY (manager_id, category, stage)
) STRICT, WITHOUT ROWID;
CREATE TRIGGER skill_needs_previous_stage BEFORE INSERT ON manager_skill
WHEN NEW.stage > 1 AND NOT EXISTS (
  SELECT 1 FROM manager_skill WHERE manager_id = NEW.manager_id AND category = NEW.category AND stage = NEW.stage - 1)
BEGIN SELECT RAISE(ABORT, 'Vorherige Skillstufe fehlt'); END;

CREATE TABLE manager_ability_use (
  manager_id INTEGER NOT NULL REFERENCES manager(manager_id),
  ability    TEXT NOT NULL,
  used_on    TEXT NOT NULL,
  match_id   INTEGER REFERENCES match(match_id) ON DELETE SET NULL,
  PRIMARY KEY (manager_id, ability, used_on)
) STRICT, WITHOUT ROWID;

CREATE TABLE manager_xp_entry (
  source_key TEXT PRIMARY KEY,                                  -- z. B. 'match:812:win'; gleiches Ereignis zählt nur einmal
  manager_id INTEGER NOT NULL REFERENCES manager(manager_id),
  game_date  TEXT NOT NULL,
  category   TEXT,                                              -- gesetzt bei Weiterbildung
  amount     INTEGER NOT NULL CHECK (amount > 0)
) STRICT, WITHOUT ROWID;

CREATE TABLE manager_education (
  education_id INTEGER PRIMARY KEY,
  manager_id   INTEGER NOT NULL REFERENCES manager(manager_id),
  course_key   TEXT NOT NULL,
  category     TEXT NOT NULL CHECK (category IN ('tactics', 'scouting', 'leadership', 'training', 'economy', 'media')),
  start_date   TEXT NOT NULL,
  end_date     TEXT NOT NULL,
  cost         INTEGER NOT NULL CHECK (cost >= 0),
  xp_gained    INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL CHECK (status IN ('active', 'completed', 'cancelled'))
) STRICT;
CREATE UNIQUE INDEX one_active_course ON manager_education(manager_id) WHERE status = 'active';

CREATE TABLE job_offer (
  job_offer_id  INTEGER PRIMARY KEY,
  manager_id    INTEGER NOT NULL REFERENCES manager(manager_id),
  club_id       INTEGER NOT NULL REFERENCES club(club_id),
  origin        TEXT NOT NULL CHECK (origin IN ('club', 'application')),
  weekly_salary INTEGER NOT NULL CHECK (weekly_salary >= 0),
  created_on    TEXT NOT NULL,
  expires_on    TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('applied', 'open', 'accepted', 'declined', 'rejected', 'expired'))
) STRICT;

-- ───────────── Mannschaftsführung ─────────────
CREATE TABLE club_tactic (
  club_id     INTEGER PRIMARY KEY REFERENCES club(club_id),
  formation   TEXT NOT NULL,
  style       TEXT NOT NULL,
  mentality   TEXT NOT NULL,
  instructions TEXT NOT NULL CHECK (json_valid(instructions)),   -- Tempo, Pressing, Linie, Passspiel, Breite, Aufbau, Standards
  chemistry   REAL NOT NULL CHECK (chemistry BETWEEN 0 AND 100)
) STRICT;

CREATE TABLE tactic_familiarity (
  club_id   INTEGER NOT NULL REFERENCES club(club_id),
  formation TEXT NOT NULL,
  value     REAL NOT NULL CHECK (value BETWEEN 0 AND 100),
  PRIMARY KEY (club_id, formation)
) STRICT, WITHOUT ROWID;

-- Gespeicherte Aufstellung des eigenen Vereins. KI-Aufstellungen entstehen am Spieltag.
CREATE TABLE lineup_slot (
  club_id   INTEGER NOT NULL REFERENCES club(club_id),
  slot      INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 20),      -- 1-11 Startelf, ab 12 Bank
  player_id INTEGER NOT NULL REFERENCES player(player_id),
  position  TEXT,
  duties    TEXT CHECK (duties IS NULL OR json_valid(duties)),   -- Standards
  PRIMARY KEY (club_id, slot),
  UNIQUE (club_id, player_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE training_session (
  club_id      INTEGER NOT NULL REFERENCES club(club_id),
  weekday      INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  focus        TEXT NOT NULL CHECK (focus IN ('stamina', 'strength', 'speed', 'technique', 'passing', 'finishing', 'defence', 'setPieces', 'tactics', 'chemistry', 'recovery')),
  intensity    TEXT NOT NULL CHECK (intensity IN ('low', 'normal', 'high')),
  PRIMARY KEY (club_id, weekday)
) STRICT, WITHOUT ROWID;

CREATE TABLE player_training_focus (
  player_id INTEGER PRIMARY KEY REFERENCES player(player_id),
  focus     TEXT NOT NULL,
  since     TEXT NOT NULL,
  progress  REAL NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE team_activity (
  activity_id INTEGER PRIMARY KEY,
  club_id     INTEGER NOT NULL REFERENCES club(club_id),
  type        TEXT NOT NULL CHECK (type IN ('training_camp', 'joint_training', 'team_event', 'conflict_talk', 'captain_change', 'integration')),
  start_date  TEXT NOT NULL,
  end_date    TEXT NOT NULL,
  cost        INTEGER NOT NULL CHECK (cost >= 0),
  effects     TEXT CHECK (effects IS NULL OR json_valid(effects)),
  status      TEXT NOT NULL CHECK (status IN ('planned', 'completed', 'cancelled'))
) STRICT;

-- ───────────── Wettbewerbe ─────────────
CREATE TABLE competition (
  competition_id INTEGER PRIMARY KEY,
  key            TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL UNIQUE,
  type           TEXT NOT NULL CHECK (type IN ('league', 'domestic_cup', 'diamond_league', 'gold_league', 'promotion_playoff', 'friendly')),
  country_id     INTEGER REFERENCES country(country_id),
  league_id      INTEGER UNIQUE REFERENCES league(league_id),
  reputation     INTEGER NOT NULL CHECK (reputation BETWEEN 0 AND 100),
  CHECK ((type = 'league') = (league_id IS NOT NULL)),
  CHECK ((type IN ('league', 'domestic_cup', 'promotion_playoff')) = (country_id IS NOT NULL))
) STRICT;
-- Genau ein Pokal pro Land, je eine Diamond und Gold League weltweit.
CREATE UNIQUE INDEX one_cup_per_country ON competition(country_id) WHERE type = 'domestic_cup';
CREATE UNIQUE INDEX one_international_each ON competition(type) WHERE type IN ('diamond_league', 'gold_league');

CREATE TABLE competition_season (
  competition_season_id INTEGER PRIMARY KEY,
  competition_id        INTEGER NOT NULL REFERENCES competition(competition_id),
  season_id             INTEGER NOT NULL REFERENCES season(season_id),
  winner_club_id        INTEGER REFERENCES club(club_id),
  status                TEXT NOT NULL CHECK (status IN ('upcoming', 'active', 'completed')),
  UNIQUE (competition_id, season_id)
) STRICT;

CREATE TABLE competition_entry (
  competition_season_id INTEGER NOT NULL REFERENCES competition_season(competition_season_id),
  club_id               INTEGER NOT NULL REFERENCES club(club_id),
  qualified_via         TEXT NOT NULL CHECK (qualified_via IN ('membership', 'league_position', 'cup_winner', 'qualifying_loser', 'playoff', 'invitation')),
  PRIMARY KEY (competition_season_id, club_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE competition_stage (
  stage_id              INTEGER PRIMARY KEY,
  competition_season_id INTEGER NOT NULL REFERENCES competition_season(competition_season_id),
  stage_order           INTEGER NOT NULL,
  type                  TEXT NOT NULL CHECK (type IN ('table', 'knockout')),
  name                  TEXT NOT NULL,                          -- z. B. 'Gruppe A', '2. Runde', 'Final'
  carries_points_from   INTEGER REFERENCES competition_stage(stage_id),  -- Split-Runde der höchsten Schweizer Liga
  UNIQUE (competition_season_id, stage_order, name)
) STRICT;

CREATE TABLE stage_club (
  stage_id INTEGER NOT NULL REFERENCES competition_stage(stage_id),
  club_id  INTEGER NOT NULL REFERENCES club(club_id),
  has_bye  INTEGER NOT NULL DEFAULT 0 CHECK (has_bye IN (0, 1)),
  PRIMARY KEY (stage_id, club_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE knockout_tie (
  tie_id         INTEGER PRIMARY KEY,
  stage_id       INTEGER NOT NULL REFERENCES competition_stage(stage_id),
  club_a_id      INTEGER NOT NULL REFERENCES club(club_id),
  club_b_id      INTEGER NOT NULL REFERENCES club(club_id),
  legs           INTEGER NOT NULL CHECK (legs IN (1, 2)),
  winner_club_id INTEGER REFERENCES club(club_id),
  decided_by     TEXT CHECK (decided_by IN ('regular', 'extra_time', 'penalties')),
  CHECK (club_a_id <> club_b_id),
  CHECK (winner_club_id IS NULL OR winner_club_id IN (club_a_id, club_b_id)),
  UNIQUE (stage_id, club_a_id),
  UNIQUE (stage_id, club_b_id)
) STRICT;

CREATE TABLE match (
  match_id              INTEGER PRIMARY KEY,
  competition_season_id INTEGER NOT NULL REFERENCES competition_season(competition_season_id),
  stage_id              INTEGER NOT NULL REFERENCES competition_stage(stage_id),
  tie_id                INTEGER REFERENCES knockout_tie(tie_id),
  leg                   INTEGER NOT NULL DEFAULT 1 CHECK (leg IN (1, 2)),
  matchday              INTEGER NOT NULL,
  match_date            TEXT NOT NULL,
  home_club_id          INTEGER NOT NULL REFERENCES club(club_id),
  away_club_id          INTEGER NOT NULL REFERENCES club(club_id),
  neutral_venue         INTEGER NOT NULL DEFAULT 0 CHECK (neutral_venue IN (0, 1)),
  status                TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'played')),
  home_goals            INTEGER CHECK (home_goals >= 0),        -- nach Verlängerung, ohne Elfmeterschiessen
  away_goals            INTEGER CHECK (away_goals >= 0),
  home_penalties        INTEGER,
  away_penalties        INTEGER,
  went_to_extra_time    INTEGER NOT NULL DEFAULT 0 CHECK (went_to_extra_time IN (0, 1)),
  attendance            INTEGER,
  weather               TEXT,
  CHECK (home_club_id <> away_club_id),
  CHECK ((status = 'played') = (home_goals IS NOT NULL AND away_goals IS NOT NULL)),
  -- Kein Verein spielt zweimal am selben Tag.
  UNIQUE (home_club_id, match_date),
  UNIQUE (away_club_id, match_date)
) STRICT;
CREATE INDEX match_by_date ON match(match_date, status);
CREATE INDEX match_by_stage ON match(stage_id, matchday);
-- Deckt auch heim/auswärts gemischt ab, was die beiden UNIQUE-Regeln nicht sehen.
CREATE TRIGGER one_match_per_club_and_day BEFORE INSERT ON match
WHEN EXISTS (SELECT 1 FROM match WHERE match_date = NEW.match_date AND home_club_id = NEW.away_club_id)
  OR EXISTS (SELECT 1 FROM match WHERE match_date = NEW.match_date AND away_club_id = NEW.home_club_id)
BEGIN SELECT RAISE(ABORT, 'Verein hat an diesem Tag bereits ein Spiel'); END;
CREATE TRIGGER one_match_per_club_and_day_moved BEFORE UPDATE OF match_date ON match
WHEN EXISTS (SELECT 1 FROM match WHERE match_id <> OLD.match_id AND match_date = NEW.match_date AND home_club_id = NEW.away_club_id)
  OR EXISTS (SELECT 1 FROM match WHERE match_id <> OLD.match_id AND match_date = NEW.match_date AND away_club_id = NEW.home_club_id)
BEGIN SELECT RAISE(ABORT, 'Verein hat an diesem Tag bereits ein Spiel'); END;
CREATE TRIGGER result_is_final BEFORE UPDATE OF home_goals, away_goals, home_club_id, away_club_id ON match
WHEN OLD.status = 'played'
BEGIN SELECT RAISE(ABORT, 'Gespielte Resultate sind unveränderlich'); END;

CREATE TABLE match_event (
  match_id  INTEGER NOT NULL REFERENCES match(match_id) ON DELETE CASCADE,
  seq       INTEGER NOT NULL,
  minute    INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 130),
  type      TEXT NOT NULL CHECK (type IN ('chance', 'goal', 'own_goal', 'penalty_goal', 'penalty_miss', 'yellow', 'second_yellow', 'red', 'injury', 'substitution', 'tactical_change', 'set_piece', 'half_time', 'full_time')),
  club_id   INTEGER REFERENCES club(club_id),
  player_id INTEGER REFERENCES player(player_id),
  other_player_id INTEGER REFERENCES player(player_id),          -- Vorlage oder Eingewechselter
  xg        REAL CHECK (xg BETWEEN 0 AND 1),
  PRIMARY KEY (match_id, seq)
) STRICT, WITHOUT ROWID;

CREATE TABLE match_stats (
  match_id        INTEGER NOT NULL REFERENCES match(match_id) ON DELETE CASCADE,
  club_id         INTEGER NOT NULL REFERENCES club(club_id),
  possession      INTEGER NOT NULL CHECK (possession BETWEEN 0 AND 100),
  shots           INTEGER NOT NULL,
  shots_on_target INTEGER NOT NULL,
  expected_goals  REAL NOT NULL,
  corners         INTEGER NOT NULL,
  fouls           INTEGER NOT NULL,
  yellow_cards    INTEGER NOT NULL,
  red_cards       INTEGER NOT NULL,
  PRIMARY KEY (match_id, club_id),
  CHECK (shots_on_target <= shots)
) STRICT, WITHOUT ROWID;

-- Nur für Wettbewerbe des eigenen Vereins in der laufenden Saison; sonst reicht player_season_stats.
CREATE TABLE player_match_stats (
  match_id       INTEGER NOT NULL REFERENCES match(match_id) ON DELETE CASCADE,
  player_id      INTEGER NOT NULL REFERENCES player(player_id),
  club_id        INTEGER NOT NULL REFERENCES club(club_id),
  started        INTEGER NOT NULL CHECK (started IN (0, 1)),
  position       TEXT,
  minutes_played INTEGER NOT NULL CHECK (minutes_played BETWEEN 0 AND 130),
  goals          INTEGER NOT NULL DEFAULT 0,
  assists        INTEGER NOT NULL DEFAULT 0,
  rating         REAL NOT NULL CHECK (rating BETWEEN 1 AND 10),
  PRIMARY KEY (match_id, player_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX player_match_by_player ON player_match_stats(player_id);

CREATE TABLE points_adjustment (
  adjustment_id INTEGER PRIMARY KEY,
  stage_id      INTEGER NOT NULL REFERENCES competition_stage(stage_id),
  club_id       INTEGER NOT NULL REFERENCES club(club_id),
  points        INTEGER NOT NULL CHECK (points <> 0),
  reason        TEXT NOT NULL
) STRICT;

-- Laufende Tabelle: immer aus Resultaten berechnet, nie gespeichert. Punkte 3/1/0 stehen in competitionConfig.points;
-- die View setzt sie fest, ein Test vergleicht beide. Rang und Gleichstände berechnet die Competition Engine.
CREATE VIEW stage_table AS
WITH source AS (
  SELECT stage_id, stage_id AS from_stage FROM competition_stage
  UNION ALL
  SELECT stage_id, carries_points_from FROM competition_stage WHERE carries_points_from IS NOT NULL
),
result AS (
  SELECT stage_id, home_club_id AS club_id, home_goals AS gf, away_goals AS ga FROM match WHERE status = 'played'
  UNION ALL
  SELECT stage_id, away_club_id, away_goals, home_goals FROM match WHERE status = 'played'
)
SELECT sc.stage_id,
       sc.club_id,
       COUNT(r.club_id)                                                        AS matches_played,
       COALESCE(SUM(r.gf > r.ga), 0)                                           AS wins,
       COALESCE(SUM(r.gf = r.ga), 0)                                           AS draws,
       COALESCE(SUM(r.gf < r.ga), 0)                                           AS losses,
       COALESCE(SUM(r.gf), 0)                                                  AS goals_for,
       COALESCE(SUM(r.ga), 0)                                                  AS goals_against,
       COALESCE(SUM(r.gf - r.ga), 0)                                           AS goal_difference,
       COALESCE(SUM(CASE WHEN r.gf > r.ga THEN 3 WHEN r.gf = r.ga THEN 1 ELSE 0 END), 0)
         + COALESCE((SELECT SUM(pa.points) FROM points_adjustment pa JOIN source s2 ON s2.from_stage = pa.stage_id
                     WHERE s2.stage_id = sc.stage_id AND pa.club_id = sc.club_id), 0) AS points
FROM stage_club sc
JOIN source s ON s.stage_id = sc.stage_id
LEFT JOIN result r ON r.stage_id = s.from_stage AND r.club_id = sc.club_id
GROUP BY sc.stage_id, sc.club_id;

-- Schlusstabellen werden am Saisonende eingefroren und bleiben für immer.
CREATE TABLE final_standing (
  competition_season_id INTEGER NOT NULL REFERENCES competition_season(competition_season_id),
  club_id               INTEGER NOT NULL REFERENCES club(club_id),
  position              INTEGER NOT NULL CHECK (position >= 1),
  matches_played        INTEGER NOT NULL,
  wins                  INTEGER NOT NULL,
  draws                 INTEGER NOT NULL,
  losses                INTEGER NOT NULL,
  goals_for             INTEGER NOT NULL,
  goals_against         INTEGER NOT NULL,
  points                INTEGER NOT NULL,
  outcome               TEXT CHECK (outcome IN ('champion', 'promoted', 'relegated', 'stayed')),
  PRIMARY KEY (competition_season_id, club_id),
  UNIQUE (competition_season_id, position),
  CHECK (matches_played = wins + draws + losses)
) STRICT, WITHOUT ROWID;
CREATE INDEX final_standing_by_club ON final_standing(club_id);

-- ───────────── Ereignisse und Nachrichten ─────────────
CREATE TABLE event (
  event_id      INTEGER PRIMARY KEY,
  dedupe_key    TEXT NOT NULL UNIQUE,                           -- dasselbe Ereignis entsteht nie doppelt
  type          TEXT NOT NULL,
  trigger_reason TEXT NOT NULL,
  probability   REAL NOT NULL CHECK (probability BETWEEN 0 AND 1),
  severity      INTEGER NOT NULL CHECK (severity BETWEEN 1 AND 5),
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  created_on    TEXT NOT NULL,
  expires_on    TEXT,
  club_id       INTEGER REFERENCES club(club_id),
  manager_id    INTEGER REFERENCES manager(manager_id),
  related_offer_id INTEGER REFERENCES transfer_offer(offer_id),
  related_match_id INTEGER REFERENCES match(match_id) ON DELETE SET NULL,
  options       TEXT NOT NULL CHECK (json_valid(options)),      -- Antworten mit Konsequenzen
  status        TEXT NOT NULL CHECK (status IN ('open', 'resolved', 'expired')),
  chosen_option TEXT,
  outcome       TEXT CHECK (outcome IS NULL OR json_valid(outcome)),
  resolved_on   TEXT,
  CHECK ((status = 'open') = (resolved_on IS NULL))
) STRICT;
CREATE INDEX event_open ON event(status, created_on);
CREATE TRIGGER event_resolved_once BEFORE UPDATE OF status, chosen_option, outcome ON event
WHEN OLD.status <> 'open'
BEGIN SELECT RAISE(ABORT, 'Ereignis ist bereits abgeschlossen'); END;

CREATE TABLE event_player (
  event_id  INTEGER NOT NULL REFERENCES event(event_id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES player(player_id),
  PRIMARY KEY (event_id, player_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE inbox_message (
  message_id INTEGER PRIMARY KEY,
  category   TEXT NOT NULL CHECK (category IN ('general', 'transfers', 'players', 'media', 'board', 'scouting', 'match_reports', 'career')),
  sender     TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  sent_on    TEXT NOT NULL,
  importance INTEGER NOT NULL CHECK (importance BETWEEN 1 AND 3),
  event_id   INTEGER REFERENCES event(event_id) ON DELETE SET NULL,
  player_id  INTEGER REFERENCES player(player_id),
  club_id    INTEGER REFERENCES club(club_id),
  read_on    TEXT
) STRICT;
CREATE INDEX inbox_unread ON inbox_message(sent_on) WHERE read_on IS NULL;

CREATE TABLE news_article (
  article_id   INTEGER PRIMARY KEY,
  published_on TEXT NOT NULL,
  category     TEXT NOT NULL,
  headline     TEXT NOT NULL,
  body         TEXT NOT NULL,
  -- Jede Meldung braucht einen echten Anlass in der Welt.
  event_id     INTEGER REFERENCES event(event_id),
  transfer_id  INTEGER REFERENCES transfer(transfer_id),
  match_id     INTEGER REFERENCES match(match_id),
  honour_id    INTEGER REFERENCES club_honour(honour_id),
  tenure_id    INTEGER REFERENCES manager_tenure(tenure_id),
  career_event_id INTEGER REFERENCES player_career_event(career_event_id),
  CHECK ((event_id IS NOT NULL) + (transfer_id IS NOT NULL) + (match_id IS NOT NULL) + (honour_id IS NOT NULL)
       + (tenure_id IS NOT NULL) + (career_event_id IS NOT NULL) = 1)
) STRICT;
CREATE INDEX news_by_date ON news_article(published_on);
