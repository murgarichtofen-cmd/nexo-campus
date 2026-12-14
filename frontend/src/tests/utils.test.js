import { availableSlots, filterEvents, formatDate, isEmail } from '../utils.js';

const events = [
  { title: 'Diseño de interfaces', description: 'Práctica de navegación', organizer: 'Escuela de Diseño', category: 'Taller', modality: 'Presencial', status: 'Programado' },
  { title: 'Investigación en la universidad', description: 'Ponencia académica', organizer: 'Escuela de Ciencias', category: 'Conferencia', modality: 'Virtual', status: 'Finalizado' },
  { title: 'Diseño editorial', description: 'Metodología académica', organizer: 'Escuela de Diseño', category: 'Seminario', modality: 'Híbrida', status: 'Cancelado' },
];

describe('Utilidades de los eventos', () => {
  test('el formato conserva el día del calendario al interpretar una fecha ISO', () => {
    expect(formatDate('2026-12-13')).toMatch(/13.*(diciembre|dic)/i);
  });

  test.each([[12, 8, 4], [4, 4, 0], [2, 4, 0]])('calcula los cupos para capacidad %d, inscritos %d', (capacity, enrolled, result) => {
    expect(availableSlots(capacity, enrolled)).toBe(result);
  });

  test('procesa búsquedas de título sin distinguir mayúsculas', () => {
    expect(filterEvents(events, { q: 'DISEÑO' })).toEqual([events[0], events[2]]);
  });

  test('combina categoría, modalidad y estado sin alterar el conjunto original', () => {
    expect(filterEvents(events, { category: 'Conferencia', modality: 'Virtual', status: 'Finalizado' })).toEqual([events[1]]);
    expect(filterEvents(events, { category: 'Seminario', modality: 'Virtual' })).toEqual([]);
    expect(events).toHaveLength(3);
  });

  test('devuelve todos los registros con filtros vacíos', () => {
    expect(filterEvents(events, { q: '', category: '', modality: '', status: '' })).toEqual(events);
  });

  test.each(['alumno@example.test', 'ana.lopez+grupo@continental.example'])('acepta la estructura de correo %s', (address) => {
    expect(isEmail(address)).toBe(true);
  });

  test.each(['', 'alumno', 'alumno@', 'al umno@dominio.test', 'alumno@dominio'])('rechaza el correo inválido %s', (address) => {
    expect(isEmail(address)).toBe(false);
  });
});
