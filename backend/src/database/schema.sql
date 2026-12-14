-- Esquema del catálogo, padrón y control de cupos.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
  description TEXT NOT NULL CHECK(length(description) BETWEEN 10 AND 3000),
  category TEXT NOT NULL CHECK(category IN ('Conferencia', 'Taller', 'Seminario', 'Congreso', 'Feria')),
  organizer TEXT NOT NULL,
  date TEXT NOT NULL CHECK(length(date) = 10),
  time TEXT NOT NULL CHECK(length(time) = 5),
  location TEXT NOT NULL,
  modality TEXT NOT NULL CHECK(modality IN ('Presencial', 'Virtual', 'Híbrida')),
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 10000),
  image TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('Programado', 'En curso', 'Finalizado', 'Cancelado')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  university_code TEXT NOT NULL COLLATE NOCASE UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  participant_type TEXT NOT NULL CHECK(participant_type IN ('Estudiante', 'Docente')),
  faculty TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('Activo', 'Inactivo')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
  registration_date TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  status TEXT NOT NULL DEFAULT 'Activa' CHECK(status IN ('Activa', 'Cancelada')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (event_id, participant_id)
) STRICT;

CREATE INDEX IF NOT EXISTS events_calendar_idx ON events (date, time);
CREATE INDEX IF NOT EXISTS registrations_event_status_idx ON registrations (event_id, status);
CREATE INDEX IF NOT EXISTS registrations_participant_idx ON registrations (participant_id);

-- La marca de semilla persiste aunque el usuario modifique o elimine datos demostrativos.
CREATE TABLE IF NOT EXISTS metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;
