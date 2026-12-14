import { calendarDate } from '../database/database.js';
import { listUpcoming } from './events.js';

export function getDashboard(db) {
  const totals = db.prepare(`SELECT
    (SELECT count(*) FROM events) AS total_events,
    (SELECT count(*) FROM events WHERE date >= ? AND status IN ('Programado', 'En curso')) AS upcoming_events,
    (SELECT count(*) FROM participants) AS total_participants,
    (SELECT count(*) FROM registrations WHERE status = 'Activa') AS total_registrations
  `).get(calendarDate());
  const upcoming = listUpcoming(db, 6);
  const categories = db.prepare(`
    SELECT category, count(*) AS count FROM events GROUP BY category ORDER BY count DESC, category
  `).all();

  // La actividad refleja los últimos cambios de registros que siguen en el sistema.
  const activity = db.prepare(`
    SELECT 'event-' || id AS id, 'event' AS type, title,
      CASE WHEN created_at = updated_at THEN 'Evento registrado' ELSE 'Evento actualizado' END AS description,
      updated_at AS date, id AS event_id FROM events
    UNION ALL
    SELECT 'participant-' || id, 'participant', first_name || ' ' || last_name,
      CASE WHEN created_at = updated_at THEN 'Participante registrado' ELSE 'Participante actualizado' END,
      updated_at, NULL FROM participants
    UNION ALL
    SELECT 'registration-' || r.id, 'registration', e.title,
      CASE WHEN r.status = 'Activa' THEN 'Inscripción registrada' ELSE 'Inscripción cancelada' END,
      r.updated_at, e.id FROM registrations r JOIN events e ON e.id = r.event_id
    ORDER BY date DESC, id DESC LIMIT 6
  `).all();
  const is_demo = Boolean(db.prepare("SELECT 1 FROM metadata WHERE key = 'demo-seed-v1'").get());
  return { ...totals, featured: upcoming.slice(0, 3), upcoming, categories, activity, is_demo };
}
