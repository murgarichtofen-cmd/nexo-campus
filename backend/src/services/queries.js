import { transaction } from '../database/database.js';
import { ApiError } from '../middleware/errors.js';

// Busca literalmente, con equivalencia de acentos y mayúsculas.
export function compileFilters(filters, columns, searchColumn, fixed = {}) {
  const conditions = [...(fixed.conditions ?? [])];
  const values = [...(fixed.values ?? [])];
  for (const [key, value] of Object.entries(filters)) {
    if (key === 'q') {
      if (value) {
        conditions.push(`instr(search_text(${searchColumn}), search_text(?)) > 0`);
        values.push(value);
      }
    } else {
      conditions.push(`${columns[key]} = ?`);
      values.push(value);
    }
  }
  return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}

export function requireRecord(record, message) {
  if (!record) throw new ApiError(404, message);
  return record;
}

// Las tablas y columnas se seleccionan a partir de literales internos.
export function deleteWithoutRegistrations(db, id, { table, key, notFound, withHistory }) {
  transaction(db, () => {
    const referenced = db.prepare(`SELECT 1 FROM registrations WHERE ${key} = ? LIMIT 1`).get(id);
    if (referenced) throw new ApiError(409, withHistory);
    const { changes } = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    if (!changes) throw new ApiError(404, notFound);
  });
}
