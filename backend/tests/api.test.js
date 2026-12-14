import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/database/database.js';
import { seedDemo } from '../src/database/seed.js';

const eventFixture = {
  title: 'Encuentro de investigación',
  description: 'Presentación de los proyectos del ciclo académico.',
  category: 'Conferencia',
  organizer: 'Escuela de Ingeniería',
  date: '2035-06-08',
  time: '16:30',
  location: 'Auditorio principal',
  modality: 'Presencial',
  capacity: 2,
  image: '/images/science.webp',
  status: 'Programado',
};

const participantFixture = {
  university_code: 'ACD-001',
  first_name: 'Lucía',
  last_name: 'Ramírez',
  email: 'lucia@example.test',
  participant_type: 'Estudiante',
  faculty: 'Ingeniería',
  status: 'Activo',
};

let db;
let api;

beforeEach(() => {
  db = openDatabase(':memory:');
  api = request(createApp({ db }));
});

afterEach(() => db.close());

async function newEvent(changes = {}) {
  const response = await api.post('/api/events').send({ ...eventFixture, ...changes }).expect(201);
  return response.body.data;
}

async function newParticipant(changes = {}) {
  const response = await api.post('/api/participants').send({ ...participantFixture, ...changes }).expect(201);
  return response.body.data;
}

function enroll(event, participant) {
  return api.post('/api/registrations').send({ event_id: event.id, participant_id: participant.id });
}

describe('Contrato HTTP', () => {
  test('verifica salud y responde a una ruta desconocida', async () => {
    await api.get('/api/health').expect(200, { data: { status: 'ok' } });
    await api.get('/api/desconocido').expect(404, { message: 'No se encontró la ruta solicitada.' });
  });

  test('aplica CORS según orígenes configurados y admite solicitudes locales sin Origin', async () => {
    await api.options('/api/events').set('Origin', 'http://localhost:5173')
      .expect('Access-Control-Allow-Origin', 'http://localhost:5173').expect(204);
    await api.get('/api/events').set('Origin', 'http://localhost:4173')
      .expect('X-Content-Type-Options', 'nosniff').expect(200);
    await api.get('/api/events').set('Origin', 'https://otro.example.test').expect(403);
    await api.get('/api/events').expect('Cache-Control', 'no-store').expect(200);
  });

  test('distingue JSON inválido, cuerpo excesivo, ruta mal codificada y método sin cuerpo', async () => {
    await api.post('/api/events').set('Content-Type', 'application/json').send('{').expect(400);
    await api.post('/api/events').send({ description: 'x'.repeat(33000) }).expect(413);
    await api.get('/api/events/%ZZ').expect(400);
    await api.post('/api/events').expect(400);
  });

  test('oculta los detalles internos de errores imprevistos', async () => {
    const invalidDb = { prepare() { throw new Error('Detalle interno de la base de datos'); } };
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await request(createApp({ db: invalidDb })).get('/api/health')
        .expect(500, { message: 'Ocurrió un error inesperado. Vuelve a intentarlo.' });
      expect(consoleError).toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  test('sirve el build y los enlaces directos sin interceptar rutas API', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nexocampus-web-'));
    const shell = join(directory, 'index.html');
    const script = join(directory, 'app.js');
    writeFileSync(shell, '<!doctype html><title>NEXO Campus</title><main id="root"></main>');
    writeFileSync(script, 'document.title = "NEXO Campus";');
    try {
      const origin = 'http://127.0.0.1:3001';
      const production = request(createApp({ db, frontendDirectory: directory, frontendOrigins: [origin] }));
      await production.get('/').set('Accept', 'text/html').expect(200).expect(/id="root"/);
      await production.get('/eventos/12').set('Accept', 'text/html').expect(200).expect(/id="root"/);
      await production.get('/pagina-desconocida').set('Accept', 'text/html').expect(200).expect(/id="root"/);
      await production.get('/app.js').expect(200).expect(/document.title/);
      await production.get('/app-ausente.js').set('Accept', 'application/javascript').expect(404);
      await production.get('/api/desconocida').set('Accept', 'text/html')
        .expect('Content-Type', /json/).expect(404);
      await production.post('/api/events').set('Origin', origin)
        .send(eventFixture).expect('Access-Control-Allow-Origin', origin).expect(201);
    } finally {
      unlinkSync(shell);
      unlinkSync(script);
      rmdirSync(directory);
    }
  });
});

describe('Eventos', () => {
  test('crea, consulta, edita y elimina un evento mediante REST', async () => {
    const created = await api.post('/api/events').send(eventFixture).expect(201);
    const path = `/api/events/${created.body.data.id}`;
    expect(created.headers.location).toBe(path);
    const queried = await api.get(path).expect(200);
    expect(queried.body.data).toEqual(expect.objectContaining({
      ...eventFixture, registered_count: 0, available_slots: 2,
    }));
    const updated = await api.put(path).send({ ...eventFixture, capacity: '3', title: 'Encuentro actualizado' }).expect(200);
    expect(updated.body.data).toEqual(expect.objectContaining({ available_slots: 3, title: 'Encuentro actualizado' }));
    await api.delete(path).expect(204);
    await api.get(path).expect(404);
    await api.delete(path).expect(404);
  });

  test('busca con acentos, filtros combinados y símbolos literales', async () => {
    const original = await newEvent();
    await newEvent({ category: 'Taller', modality: 'Híbrida', title: 'Taller de SQL_100%' });
    await newEvent({ status: 'Cancelado' });
    const response = await api.get('/api/events').query({
      q: 'investigacion', category: 'Conferencia', modality: 'Presencial', status: 'Programado',
    }).expect(200);
    expect(response.body.data.map((item) => item.id)).toEqual([original.id]);
    const literal = await api.get('/api/events').query({ q: '_100%' }).expect(200);
    expect(literal.body.data).toHaveLength(1);
    const whitespace = await api.get('/api/events').query({ q: '  ' }).expect(200);
    expect(whitespace.body.data).toHaveLength(3);
    await api.get('/api/events').query({ category: 'Otra' }).expect(400);
    await api.get('/api/events?q=uno&q=dos').expect(400);
    await api.get('/api/events').query({ q: 'x'.repeat(161) }).expect(400);
  });

  test('valida campos, enum, fecha gregoriana, hora, imagen e identificadores', async () => {
    const bad = await api.post('/api/events').send({
      title: '', description: 'x', category: 'Inventada', organizer: '', date: '2027-02-29',
      time: '25:05', location: '', modality: 'Otro', capacity: 0, image: 'javascript:alert(1)', status: 'A',
    }).expect(400);
    expect(Object.keys(bad.body.errors).sort()).toEqual(Object.keys(eventFixture).sort());
    await api.post('/api/events').send({ ...eventFixture, image: 'https://user:pass@example.test/a.png' }).expect(400);
    await api.post('/api/events').send({ ...eventFixture, image: 'texto/no-es-url' }).expect(400);
    await newEvent({ image: 'https://example.test/a.png', date: '2028-02-29' });
    await newEvent({ image: '' });
    await api.get('/api/events/0').expect(400);
    await api.get('/api/events/-1').expect(400);
    await api.get('/api/events/99999999999999999999999999').expect(400);
    await api.get('/api/events/999').expect(404);
    await api.put('/api/events/999').send(eventFixture).expect(404);
  });
});

describe('Participantes', () => {
  test('normaliza, busca, actualiza y elimina un participante', async () => {
    const created = await api.post('/api/participants')
      .send({ ...participantFixture, university_code: 'acd-001 ', email: ' LUCIA@example.test ' }).expect(201);
    const path = `/api/participants/${created.body.data.id}`;
    expect(created.headers.location).toBe(path);
    const result = await api.get(path).expect(200);
    expect(result.body.data).toEqual(expect.objectContaining(participantFixture));
    const response = await api.get('/api/participants')
      .query({ q: 'lucia ramirez', status: 'Activo', participant_type: 'Estudiante' }).expect(200);
    expect(response.body.data).toHaveLength(1);
    const edit = await api.put(path).send({ ...participantFixture, faculty: 'Humanidades', status: 'Inactivo' }).expect(200);
    expect(edit.body.data.status).toBe('Inactivo');
    await api.delete(path).expect(204);
    await api.get(path).expect(404);
    await api.get('/api/participants/inválido').expect(400);
  });

  test('valida formato y unicidad de código y correo al crear y actualizar', async () => {
    const first = await newParticipant();
    await api.post('/api/participants').send(participantFixture).expect(409);
    await api.post('/api/participants').send({ ...participantFixture, university_code: 'ACD-002' }).expect(409);
    const second = await newParticipant({ university_code: 'ACD-002', email: 'docente@example.test' });
    await api.put(`/api/participants/${second.id}`).send({ ...participantFixture }).expect(409);
    await api.put(`/api/participants/${first.id}`)
      .send({ ...participantFixture, email: 'docente@example.test' }).expect(409);
    const invalid = await api.post('/api/participants').send({
      ...participantFixture, email: 'lucia@ejemplo', university_code: '$9', participant_type: 'Otro', first_name: '',
    }).expect(400);
    expect(invalid.body.errors).toEqual(expect.objectContaining({
      email: expect.any(String),
      university_code: expect.any(String),
      participant_type: expect.any(String),
      first_name: expect.any(String),
    }));
  });
});

describe('Inscripciones y cupos', () => {
  test('registra, consulta y cancela una inscripción, con reactivación en la misma fila', async () => {
    const event = await newEvent({ capacity: 1 });
    const participant = await newParticipant();
    const result = await enroll(event, participant).expect(201);
    const registration = result.body.data;
    expect(registration).toEqual(expect.objectContaining({
      event_id: event.id, participant_id: participant.id, participant_name: 'Lucía Ramírez',
      event_title: event.title, status: 'Activa',
    }));

    const listPath = `/api/events/${event.id}/participants`;
    const attendees = await api.get(listPath).query({ q: 'lucia' }).expect(200);
    expect(attendees.body.data).toEqual([expect.objectContaining({
      id: participant.id, registration_id: registration.id, registration_status: 'Activa',
    })]);
    const registrations = await api.get('/api/registrations')
      .query({ event_id: event.id, q: 'RAMIREZ', status: 'Activa' }).expect(200);
    expect(registrations.body.data).toHaveLength(1);
    const before = await api.get(`/api/events/${event.id}`).expect(200);
    expect(before.body.data.available_slots).toBe(0);

    const cancellation = await api.delete(`/api/registrations/${registration.id}`).expect(200);
    expect(cancellation.body.data.status).toBe('Cancelada');
    await api.delete(`/api/registrations/${registration.id}`).expect(200);
    await api.get(listPath).expect(200, { data: [] });
    const after = await api.get(`/api/events/${event.id}`).expect(200);
    expect(after.body.data.available_slots).toBe(1);
    const again = await enroll(event, participant).expect(201);
    expect(again.body.data.id).toBe(registration.id);
  });

  test('rechaza duplicados, cupos agotados y reducciones de capacidad incompatibles', async () => {
    const event = await newEvent();
    const one = await newParticipant();
    const two = await newParticipant({ email: 'p2@example.test', university_code: 'ACD-002' });
    const three = await newParticipant({ email: 'p3@example.test', university_code: 'ACD-003' });
    await enroll(event, one).expect(201);
    const duplicate = await enroll(event, one).expect(409);
    expect(duplicate.body.message).toMatch(/ya está inscrito/);
    const outcomes = await Promise.all([enroll(event, two), enroll(event, three)]);
    expect(outcomes.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(outcomes.find((response) => response.status === 409).body.message).toMatch(/cupos disponibles/);
    await api.put(`/api/events/${event.id}`).send({ ...eventFixture, capacity: 1 }).expect(409);
  });

  test('permite conservar historial e impide inscripciones incompatibles', async () => {
    const event = await newEvent();
    const cancelled = await newEvent({ status: 'Cancelado' });
    const inactive = await newParticipant({ status: 'Inactivo', email: 'p2@example.test', university_code: 'ACD-002' });
    const active = await newParticipant();
    await enroll(cancelled, active).expect(409);
    await enroll(event, inactive).expect(409);
    await enroll({ id: 999 }, active).expect(404);
    await enroll(event, { id: 999 }).expect(404);
    await enroll(event, { id: -1 }).expect(400);
    await api.delete('/api/registrations/999').expect(404);
    await api.get('/api/events/999/participants').expect(404);
    await api.get('/api/registrations').query({ event_id: 'invalido' }).expect(400);
    const enrollment = await enroll(event, active).expect(201);
    await api.delete(`/api/registrations/${enrollment.body.data.id}`).expect(200);
    await api.delete(`/api/events/${event.id}`).expect(409);
    await api.delete(`/api/participants/${active.id}`).expect(409);
  });
});

describe('Panel y persistencia', () => {
  test('actualiza indicadores y actividad con operaciones reales', async () => {
    const empty = await api.get('/api/dashboard/stats').expect(200);
    expect(empty.body.data).toEqual({
      total_events: 0, total_participants: 0, total_registrations: 0, upcoming_events: 0,
      featured: [], upcoming: [], categories: [], activity: [], is_demo: false,
    });
    const event = await newEvent();
    const participant = await newParticipant();
    const registration = await enroll(event, participant).expect(201);
    const updated = await api.get('/api/dashboard/stats').expect(200);
    expect(updated.body.data).toEqual(expect.objectContaining({
      total_events: 1, total_participants: 1, total_registrations: 1, upcoming_events: 1,
      featured: [expect.objectContaining({ id: event.id })],
      categories: [{ category: 'Conferencia', count: 1 }],
      activity: expect.arrayContaining([expect.objectContaining({ type: 'registration' })]),
    }));
    await api.delete(`/api/registrations/${registration.body.data.id}`).expect(200);
    const after = await api.get('/api/dashboard/stats').expect(200);
    expect(after.body.data.total_registrations).toBe(0);
    expect(after.body.data.activity).toContainEqual(expect.objectContaining({ description: 'Inscripción cancelada' }));
  });

  test('aplica la semilla demostrativa una única vez', async () => {
    expect(seedDemo(db)).toBe(true);
    expect(seedDemo(db)).toBe(false);
    const { body } = await api.get('/api/dashboard/stats').expect(200);
    expect(body.data.is_demo).toBe(true);
    expect(body.data.total_events).toBe(10);
    expect(body.data.total_participants).toBe(24);
    expect(body.data.featured[0].title).toBe('Foro de Innovación 2026');
  });

  test('conserva los datos al cerrar y reabrir una base descartable', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nexocampus-db-'));
    const filename = join(directory, 'data.sqlite');
    let persisted = openDatabase(filename);
    try {
      const first = await request(createApp({ db: persisted })).post('/api/events').send(eventFixture).expect(201);
      persisted.close();
      persisted = openDatabase(filename);
      const second = await request(createApp({ db: persisted }))
        .get(`/api/events/${first.body.data.id}`).expect(200);
      expect(second.body.data.title).toBe(eventFixture.title);
    } finally {
      persisted.close();
      unlinkSync(filename);
      rmdirSync(directory);
    }
  });

  test('devuelve un error recuperable durante un bloqueo temporal de escritura', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nexocampus-lock-'));
    const filename = join(directory, 'data.sqlite');
    const activeConnection = openDatabase(filename);
    const blockingConnection = openDatabase(filename);
    try {
      activeConnection.exec('PRAGMA busy_timeout = 0');
      blockingConnection.exec('BEGIN IMMEDIATE');
      const lockedApi = request(createApp({ db: activeConnection }));
      await lockedApi.post('/api/participants').send(participantFixture)
        .expect('Retry-After', '1').expect(503);
      blockingConnection.exec('ROLLBACK');
      await lockedApi.post('/api/participants').send(participantFixture).expect(201);
    } finally {
      blockingConnection.close();
      activeConnection.close();
      unlinkSync(filename);
      rmdirSync(directory);
    }
  });
});
