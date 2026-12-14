import { insertRow, transaction, updateRow } from '../database/database.js';
import { ApiError } from '../middleware/errors.js';
import { getEvent } from './events.js';
import { getParticipant } from './participants.js';
import { compileFilters, requireRecord } from './queries.js';

const projection = `SELECT r.*, e.title AS event_title,
  p.first_name, p.last_name, p.email, p.university_code, p.faculty, p.participant_type,
  p.first_name || ' ' || p.last_name AS participant_name
  FROM registrations r JOIN events e ON e.id = r.event_id
  JOIN participants p ON p.id = r.participant_id`;

export function listRegistrations(db, filters) {
  const { where, values } = compileFilters(filters, {
    status: 'r.status',
    event_id: 'r.event_id',
  }, `p.first_name || ' ' || p.last_name || ' ' || p.university_code || ' ' || p.email || ' ' || e.title`);
  return db.prepare(`${projection} ${where} ORDER BY r.registration_date DESC, r.id DESC`).all(...values);
}

function getRegistration(db, id) {
  return requireRecord(db.prepare(`${projection} WHERE r.id = ?`).get(id), 'No se encontró la inscripción.');
}

// El bloqueo se mantiene desde la verificación de cupos hasta la escritura.
export function createRegistration(db, { event_id, participant_id }) {
  return transaction(db, () => {
    const event = getEvent(db, event_id);
    const participant = getParticipant(db, participant_id);
    const existing = db.prepare('SELECT id, status FROM registrations WHERE event_id = ? AND participant_id = ?')
      .get(event_id, participant_id);
    if (existing?.status === 'Activa') {
      throw new ApiError(409, 'El participante ya está inscrito en este evento.');
    }
    if (!['Programado', 'En curso'].includes(event.status)) {
      throw new ApiError(409, 'El evento no admite nuevas inscripciones.');
    }
    if (participant.status !== 'Activo') {
      throw new ApiError(409, 'El participante debe estar activo para inscribirse.');
    }
    if (event.available_slots < 1) {
      throw new ApiError(409, 'El evento ya no tiene cupos disponibles.');
    }
    if (existing) {
      updateRow(db, 'registrations', existing.id, {
        registration_date: new Date().toISOString(),
        status: 'Activa',
      });
      return getRegistration(db, existing.id);
    }
    const id = insertRow(db, 'registrations', { event_id, participant_id });
    return getRegistration(db, id);
  });
}

export function cancelRegistration(db, id) {
  return transaction(db, () => {
    const registration = getRegistration(db, id);
    if (registration.status === 'Cancelada') return registration;
    updateRow(db, 'registrations', id, { status: 'Cancelada' });
    return getRegistration(db, id);
  });
}
