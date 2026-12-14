import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const limaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function calendarDate(date = new Date()) {
  const parts = Object.fromEntries(limaDate.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    db.function('search_text', { deterministic: true }, (value) => {
      return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    });
    db.exec(schema);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

// Toma el bloqueo de escritura antes de consultar cupos o dependencias.
export function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// Los nombres y las columnas provienen de recursos fijos y validadores internos.
export function insertRow(db, table, fields) {
  const columns = Object.keys(fields);
  const placeholders = columns.map(() => '?').join(', ');
  return db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`)
    .run(...Object.values(fields)).lastInsertRowid;
}

export function updateRow(db, table, id, fields) {
  const changes = Object.keys(fields).map((column) => `${column} = ?`);
  return db.prepare(`UPDATE ${table}
    SET ${changes.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ?`).run(...Object.values(fields), id);
}
