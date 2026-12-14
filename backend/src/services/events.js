import { calendarDate, insertRow, transaction, updateRow } from '../database/database.js';
import { ApiError } from '../middleware/errors.js';
import { compileFilters, deleteWithoutRegistrations, requireRecord } from './queries.js';

const projection = `WITH counted AS (
  SELECT events.*, (
    SELECT count(*) FROM registrations WHERE event_id = events.id AND status = 'Activa'
  ) AS registered_count FROM events
)
SELECT counted.*, capacity - registered_count AS available_slots FROM counted`;
const notFound = 'No se encontró el evento.';

export function listEvents(db, filters) {
  const { where, values } = compileFilters(filters, {
    category: 'category',
    modality: 'modality',
    status: 'status',
  }, `title || ' ' || organizer || ' ' || location || ' ' || category || ' ' || description`);
  return db.prepare(`${projection} ${where} ORDER BY date, time, id`).all(...values);
}

export function listUpcoming(db, limit) {
  return db.prepare(`${projection}
    WHERE date >= ? AND status IN ('Programado', 'En curso')
    ORDER BY date, time, id LIMIT ?`).all(calendarDate(), limit);
}

export function getEvent(db, id) {
  return requireRecord(db.prepare(`${projection} WHERE id = ?`).get(id), notFound);
}

export function createEvent(db, values) {
  const id = insertRow(db, 'events', values);
  return getEvent(db, id);
}

export function updateEvent(db, id, values) {
  return transaction(db, () => {
    const { registered_count } = getEvent(db, id);
    if (values.capacity < registered_count) {
      throw new ApiError(409, 'La capacidad debe cubrir las inscripciones activas.', {
        capacity: `Hay ${registered_count} inscripciones activas.`,
      });
    }
    updateRow(db, 'events', id, values);
    return getEvent(db, id);
  });
}

export function deleteEvent(db, id) {
  deleteWithoutRegistrations(db, id, {
    table: 'events',
    key: 'event_id',
    notFound,
    withHistory: 'El evento tiene inscripciones asociadas. Cambia su estado para conservar el historial.',
  });
}

export function listEventParticipants(db, id, filters) {
  getEvent(db, id);
  const { where, values } = compileFilters(filters, {},
    `p.first_name || ' ' || p.last_name || ' ' || p.university_code || ' ' || p.email`, {
      conditions: ['r.event_id = ?', "r.status = 'Activa'"],
      values: [id],
    });
  return db.prepare(`
    SELECT p.*, r.id AS registration_id, r.registration_date, r.status AS registration_status
    FROM participants p JOIN registrations r ON p.id = r.participant_id
    ${where}
    ORDER BY p.last_name COLLATE NOCASE, p.first_name COLLATE NOCASE, p.id
  `).all(...values);
}
