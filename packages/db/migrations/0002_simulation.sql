-- Etappe 3: Simulation.
-- Nächste freie Nummer je Tabelle. Alte Zeilen liegen nur noch in der Datei, deshalb reicht das Maximum im Speicher nicht.
CREATE TABLE id_sequence (
  table_name TEXT PRIMARY KEY,
  next_id    INTEGER NOT NULL CHECK (next_id > 0)
) STRICT, WITHOUT ROWID;

-- Der Kalender lebt im Speicher. Dieser Index würde nur Platz brauchen.
DROP INDEX match_by_date;

-- Ohne diese Indizes durchsucht SQLite beim Löschen eines Spielers jedes Mal die ganze Tabelle.
CREATE INDEX contract_by_player ON contract(player_id);
CREATE INDEX injury_by_player ON player_injury(player_id);
CREATE INDEX match_event_by_player ON match_event(player_id);
CREATE INDEX match_event_by_other_player ON match_event(other_player_id);
CREATE INDEX inbox_by_player ON inbox_message(player_id);
