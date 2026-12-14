import { insertRow, transaction, updateRow } from '../database/database.js';
import { ApiError } from '../middleware/errors.js';
import { compileFilters, deleteWithoutRegistrations, requireRecord } from './queries.js';

const notFound = 'No se encontró el participante.';

export function listParticipants(db, filters) {
  const { where, values } = compileFilters(filters, {
    status: 'status',
    participant_type: 'participant_type',
  }, `first_name || ' ' || last_name || ' ' || university_code || ' ' || email || ' ' || faculty`);
  return db.prepare(`SELECT * FROM participants ${where}
    ORDER BY last_name COLLATE NOCASE, first_name COLLATE NOCASE, id`).all(...values);
}

export function getParticipant(db, id) {
  return requireRecord(db.prepare('SELECT * FROM participants WHERE id = ?').get(id), notFound);
}

function checkUniqueFields(db, id, values) {
  const exists = db.prepare(`SELECT 1 FROM participants
    WHERE (? IS NULL OR id <> ?) AND university_code = ? LIMIT 1`);
  const duplicateCode = exists.get(id, id, values.university_code);
  if (duplicateCode) {
    throw new ApiError(409, 'Ya existe un participante con ese código universitario.', {
      university_code: 'Usa un código universitario diferente.',
    });
  }
  const duplicateEmail = db.prepare(`SELECT 1 FROM participants
    WHERE (? IS NULL OR id <> ?) AND email = ? LIMIT 1`).get(id, id, values.email);
  if (duplicateEmail) {
    throw new ApiError(409, 'Ya existe un participante con ese correo electrónico.', {
      email: 'Usa un correo electrónico diferente.',
    });
  }
}

export function createParticipant(db, values) {
  return transaction(db, () => {
    checkUniqueFields(db, null, values);
    return getParticipant(db, insertRow(db, 'participants', values));
  });
}

export function updateParticipant(db, id, values) {
  return transaction(db, () => {
    getParticipant(db, id);
    checkUniqueFields(db, id, values);
    updateRow(db, 'participants', id, values);
    return getParticipant(db, id);
  });
}

export function deleteParticipant(db, id) {
  deleteWithoutRegistrations(db, id, {
    table: 'participants',
    key: 'participant_id',
    notFound,
    withHistory: 'El participante tiene inscripciones asociadas. Puedes marcarlo como inactivo para conservar el historial.',
  });
}
