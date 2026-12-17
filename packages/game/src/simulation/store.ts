import { ATTRIBUTES, type Position } from '@fm/config';
import { WORLD_TABLES, type AttributeRow, type ClubRow, type ContractRow, type PlayerRow, type PlayerStateRow, type PotentialRow, type WorldTables } from '@fm/engine';

export type TableName = keyof WorldTables;
export type RowOf<T extends TableName> = WorldTables[T][number];

export interface TableChanges { readonly deleted: readonly object[]; readonly updated: readonly object[]; readonly inserted: readonly object[] }

/** Tabellen mit fortlaufender Nummer. */
const ID_FIELD: Partial<Record<TableName, string>> = {
  player: 'playerId', player_career_goal: 'goalId', player_career_event: 'careerEventId', contract: 'contractId', transfer: 'transferId', club_honour: 'honourId', club_objective: 'objectiveId', staff: 'staffId', manager: 'managerId',
  manager_tenure: 'tenureId', competition_season: 'competitionSeasonId', competition_stage: 'stageId', knockout_tie: 'tieId', match: 'matchId', player_injury: 'injuryId', player_suspension: 'suspensionId', inbox_message: 'messageId', finance_entry: 'entryId', loan: 'loanId', transfer_offer: 'offerId', scouting_assignment: 'assignmentId',
};

/** Alles, was zu einem lebenden Profi gehört und mit ihm verschwindet. */
export const PLAYER_DETAIL_TABLES = ['player_attributes', 'player_potential', 'player_state', 'player_secondary_position', 'player_trait', 'player_career_goal'] as const;

/**
 * Weltzustand im Speicher. Merkt sich jede Änderung, damit beim Speichern nur geschrieben wird, was neu ist,
 * und hält Nachschlagewerke für schnelle Zugriffe bereit. Enthält selbst keine Spielregeln.
 */
export class WorldStore {
  readonly world: WorldTables;
  readonly player = new Map<number, PlayerRow>();
  readonly state = new Map<number, PlayerStateRow>();
  readonly attributes = new Map<number, AttributeRow>();
  readonly potential = new Map<number, PotentialRow>();
  readonly limits = new Map<number, number[]>();
  readonly secondary = new Map<number, Position[]>();
  readonly club = new Map<number, ClubRow>();
  /** Aktiver Vertrag je Spieler. */
  readonly contractOf = new Map<number, ContractRow>();
  /** Aktive Verträge je Verein, nach Spielernummer sortiert. */
  readonly squad = new Map<number, ContractRow[]>();
  readonly facilities = new Map<number, Record<string, number>>();

  readonly #inserted = new Map<TableName, Set<object>>();
  readonly #updated = new Map<TableName, Set<object>>();
  readonly #deleted = new Map<TableName, Set<object>>();

  constructor(world: WorldTables) {
    this.world = world;
    for (const table of Object.keys(ID_FIELD) as TableName[]) this.#sequence(table);
    this.reindex();
  }

  insert<T extends TableName>(table: T, row: RowOf<T>): RowOf<T> {
    (this.world[table] as RowOf<T>[]).push(row);
    mark(this.#inserted, table, row);
    return row;
  }

  /** Meldet eine Zeile, die direkt verändert wurde. */
  touch<T extends TableName>(table: T, row: RowOf<T>): void {
    if (!this.#inserted.get(table)?.has(row)) mark(this.#updated, table, row);
  }

  /** Löscht Zeilen auch aus der Datei. */
  deleteWhere<T extends TableName>(table: T, matches: (row: RowOf<T>) => boolean): void {
    this.#filter(table, matches, (row) => {
      this.#updated.get(table)?.delete(row);
      if (!this.#inserted.get(table)?.delete(row)) mark(this.#deleted, table, row);
    });
  }

  /** Nimmt Zeilen aus dem Speicher. In der Datei bleiben sie erhalten. */
  archiveWhere<T extends TableName>(table: T, matches: (row: RowOf<T>) => boolean): void {
    this.#filter(table, matches, () => undefined);
  }

  nextId(table: TableName): number {
    const sequence = this.#sequence(table);
    const id = sequence.nextId;
    sequence.nextId += 1;
    this.touch('id_sequence', sequence);
    return id;
  }

  /** Meldet Zeilen, die eine Engine direkt an die Tabellen angehängt hat, etwa neue Spieler. */
  adoptNewRows(tables: readonly TableName[], lengthsBefore: ReadonlyMap<TableName, number>): void {
    for (const table of tables) {
      const rows = this.world[table] as object[];
      for (let i = lengthsBefore.get(table)!; i < rows.length; i++) mark(this.#inserted, table, rows[i]!);
      const field = ID_FIELD[table];
      const last = rows.at(-1) as Record<string, number> | undefined;
      if (!field || !last) continue;
      const sequence = this.#sequence(table);
      if (last[field]! >= sequence.nextId) {
        sequence.nextId = last[field]! + 1;
        this.touch('id_sequence', sequence);
      }
    }
  }

  peekId(table: TableName): number { return this.#sequence(table).nextId; }

  /** Baut alle Nachschlagewerke neu auf. Nötig nach dem Laden und nach jedem Saisonwechsel. */
  reindex(): void {
    const { world } = this;
    for (const map of [this.player, this.state, this.attributes, this.potential, this.limits, this.secondary, this.club, this.contractOf, this.squad, this.facilities]) map.clear();
    for (const p of world.player) this.player.set(p.playerId, p);
    for (const s of world.player_state) this.state.set(s.playerId, s);
    for (const a of world.player_attributes) this.attributes.set(a.playerId, a);
    for (const p of world.player_potential) {
      this.potential.set(p.playerId, p);
      this.limits.set(p.playerId, JSON.parse(p.attributeLimits) as number[]);
    }
    for (const s of world.player_secondary_position) this.secondary.set(s.playerId, [...(this.secondary.get(s.playerId) ?? []), s.position]);
    for (const c of world.club) { this.club.set(c.clubId, c); this.squad.set(c.clubId, []); }
    for (const c of world.contract) {
      if (c.status !== 'active') continue;
      this.contractOf.set(c.playerId, c);
      this.squad.get(c.clubId)!.push(c);
    }
    for (const squad of this.squad.values()) squad.sort((a, b) => a.playerId - b.playerId);
    for (const f of world.club_facility) this.facilities.set(f.clubId, { ...this.facilities.get(f.clubId), [f.facilityType]: f.level });
  }

  addContract(contract: ContractRow): void {
    this.insert('contract', contract);
    this.contractOf.set(contract.playerId, contract);
    const squad = this.squad.get(contract.clubId)!;
    squad.push(contract);
    squad.sort((a, b) => a.playerId - b.playerId);
  }

  endContract(contract: ContractRow, status: 'expired' | 'terminated'): void {
    contract.status = status;
    this.touch('contract', contract);
    this.contractOf.delete(contract.playerId);
    const squad = this.squad.get(contract.clubId)!;
    squad.splice(squad.indexOf(contract), 1);
  }

  /** Alle Änderungen seit der letzten erfolgreichen Speicherung. */
  pendingChanges(): Map<TableName, TableChanges> {
    const changes = new Map<TableName, TableChanges>();
    for (const table of WORLD_TABLES) {
      const deleted = [...(this.#deleted.get(table) ?? [])];
      const updated = [...(this.#updated.get(table) ?? [])];
      const inserted = [...(this.#inserted.get(table) ?? [])];
      if (deleted.length + updated.length + inserted.length > 0) changes.set(table, { deleted, updated, inserted });
    }
    return changes;
  }

  /** Erst aufrufen, wenn die Änderungen sicher in der Datei stehen. */
  clearChanges(): void {
    for (const map of [this.#inserted, this.#updated, this.#deleted]) map.clear();
  }

  #sequence(table: TableName): { tableName: string; nextId: number } {
    const existing = this.world.id_sequence.find((s) => s.tableName === table);
    if (existing) return existing;
    const field = ID_FIELD[table]!;
    const highest = (this.world[table] as unknown as Record<string, number>[]).reduce((max, row) => Math.max(max, row[field]!), 0);
    return this.insert('id_sequence', { tableName: table, nextId: highest + 1 });
  }

  #filter<T extends TableName>(table: T, matches: (row: RowOf<T>) => boolean, removed: (row: RowOf<T>) => void): void {
    const rows = this.world[table] as RowOf<T>[];
    let kept = 0;
    for (const row of rows) {
      if (matches(row)) removed(row); else rows[kept++] = row;
    }
    rows.length = kept;
  }
}

function mark(map: Map<TableName, Set<object>>, table: TableName, row: object): void {
  let set = map.get(table);
  if (!set) map.set(table, (set = new Set()));
  set.add(row);
}

export const attributesJson = (row: AttributeRow): string => JSON.stringify(ATTRIBUTES.map((a) => Math.round(row[a] * 10) / 10));
