import { jest } from '@jest/globals';
import { api } from '../services/api.js';
import { dashboardService, eventService, participantService, registrationService } from '../services/index.js';

const originalAdapter = api.defaults.adapter;

afterEach(() => { api.defaults.adapter = originalAdapter; });

test('envía filtros y señal de cancelación y desenvuelve la respuesta REST', async () => {
  const payload = [{ id: 7, title: 'Métodos de investigación' }];
  api.defaults.adapter = jest.fn((config) => Promise.resolve({ data: { data: payload }, status: 200, config }));
  const signal = new AbortController().signal;
  const params = { q: 'investigación', category: 'Seminario' };
  await expect(eventService.list(params, signal)).resolves.toEqual(payload);
  expect(api.defaults.adapter).toHaveBeenCalledWith(expect.objectContaining({ baseURL: '/api', method: 'get', url: '/events', params, signal }));
});

test('utiliza método, recurso y carga útil correctos para cada operación', async () => {
  const calls = [];
  api.defaults.adapter = async (config) => {
    calls.push([config.method, config.url, config.data && JSON.parse(config.data)]);
    return { data: { data: true }, status: 200, config };
  };
  const event = { title: 'Taller de laboratorio' };
  const person = { first_name: 'Ana' };
  const enrollment = { event_id: 2, participant_id: 5 };
  await Promise.all([
    eventService.get(2), eventService.create(event), eventService.update(2, event),
    eventService.remove(2), eventService.participants(2),
    participantService.list(), participantService.get(5), participantService.create(person),
    participantService.update(5, person), participantService.remove(5),
    registrationService.list(), registrationService.create(enrollment), registrationService.remove(10),
    dashboardService.stats(),
  ]);
  expect(calls).toEqual([
    ['get', '/events/2', undefined], ['post', '/events', event], ['put', '/events/2', event],
    ['delete', '/events/2', undefined], ['get', '/events/2/participants', undefined],
    ['get', '/participants', undefined], ['get', '/participants/5', undefined], ['post', '/participants', person],
    ['put', '/participants/5', person], ['delete', '/participants/5', undefined],
    ['get', '/registrations', undefined], ['post', '/registrations', enrollment],
    ['delete', '/registrations/10', undefined], ['get', '/dashboard/stats', undefined],
  ]);
});

test('expone el mensaje y los errores de campo informados por el servidor', async () => {
  api.defaults.adapter = () => Promise.reject({ response: { status: 409, data: { message: 'Ya está inscrito.', errors: { event_id: 'Inscripción duplicada.' } } } });
  await expect(registrationService.create({ event_id: 2, participant_id: 5 })).rejects.toMatchObject({
    status: 409, message: 'Ya está inscrito.', errors: { event_id: 'Inscripción duplicada.' },
  });
});

test.each([
  [{ response: { status: 500 } }, /error al procesar/],
  [{ code: 'ERR_NETWORK' }, /No se pudo conectar/],
])('comunica un error remoto sin mensaje o una desconexión', async (failure, message) => {
  api.defaults.adapter = () => Promise.reject(failure);
  await expect(dashboardService.stats()).rejects.toThrow(message);
});
