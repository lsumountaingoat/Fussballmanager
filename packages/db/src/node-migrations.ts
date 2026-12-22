import { readdirSync, readFileSync } from 'node:fs';
import type { Migration } from './migrate.ts';

const directory = new URL('../migrations/', import.meta.url);

/** Liest die SQL-Dateien von der Platte. Im Browser bindet Vite dieselben Dateien als Text ein (Etappe 2). */
export function loadMigrations(): Migration[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ version: Number.parseInt(file, 10), name: file, sql: readFileSync(new URL(file, directory), 'utf8') }));
}
