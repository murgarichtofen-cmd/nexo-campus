import { Router } from 'express';
import * as events from '../services/events.js';
import * as participants from '../services/participants.js';
import * as registrations from '../services/registrations.js';
import { getDashboard } from '../services/dashboard.js';
import {
  categories, eventStatuses, modalities, participantStatuses, participantTypes, readQuery,
  registrationStatuses, requireId, validateEvent, validateParticipant, validateRegistration,
} from '../validators/input.js';

function send(response, data) {
  response.json({ data });
}

function created(response, data, resource) {
  if (resource) response.location(`/api/${resource}/${data.id}`);
  response.status(201).json({ data });
}

export function apiRoutes(db) {
  const router = Router();
  router.param('id', (req, _res, next, value) => {
    req.resourceId = requireId(value);
    next();
  });

  // Catálogo y participantes inscritos por evento.
  router.get('/events', (req, res) => {
    const filters = readQuery(req.query, { category: categories, modality: modalities, status: eventStatuses });
    send(res, events.listEvents(db, filters));
  });
  router.get('/events/:id', (req, res) => send(res, events.getEvent(db, req.resourceId)));
  router.get('/events/:id/participants', (req, res) => {
    send(res, events.listEventParticipants(db, req.resourceId, readQuery(req.query)));
  });
  router.post('/events', (req, res) => {
    created(res, events.createEvent(db, validateEvent(req.body)), 'events');
  });
  router.put('/events/:id', (req, res) => {
    send(res, events.updateEvent(db, req.resourceId, validateEvent(req.body)));
  });
  router.delete('/events/:id', (req, res) => {
    events.deleteEvent(db, req.resourceId);
    res.sendStatus(204);
  });

  // Padrón universitario.
  router.get('/participants', (req, res) => {
    const filters = readQuery(req.query, { status: participantStatuses, participant_type: participantTypes });
    send(res, participants.listParticipants(db, filters));
  });
  router.get('/participants/:id', (req, res) => send(res, participants.getParticipant(db, req.resourceId)));
  router.post('/participants', (req, res) => {
    created(res, participants.createParticipant(db, validateParticipant(req.body)), 'participants');
  });
  router.put('/participants/:id', (req, res) => {
    send(res, participants.updateParticipant(db, req.resourceId, validateParticipant(req.body)));
  });
  router.delete('/participants/:id', (req, res) => {
    participants.deleteParticipant(db, req.resourceId);
    res.sendStatus(204);
  });

  // Inscripciones y cifras del panel principal.
  router.get('/registrations', (req, res) => {
    const filters = readQuery(req.query, { status: registrationStatuses }, { event: true });
    send(res, registrations.listRegistrations(db, filters));
  });
  router.post('/registrations', (req, res) => {
    created(res, registrations.createRegistration(db, validateRegistration(req.body)));
  });
  router.delete('/registrations/:id', (req, res) => {
    send(res, registrations.cancelRegistration(db, req.resourceId));
  });
  router.get('/dashboard/stats', (_req, res) => send(res, getDashboard(db)));
  router.get('/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    send(res, { status: 'ok' });
  });

  return router;
}
