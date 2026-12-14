import { jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { api } from '../services/api.js';
import { todayIso } from '../utils.js';

const event = {
  id: 17, title: 'Foro de Investigación', category: 'Conferencia', date: `${todayIso().slice(0, 7)}-14`,
  time: '10:00', status: 'Programado', modality: 'Presencial', description: 'Intercambio de proyectos de investigación.',
  capacity: 20, available_slots: 15, registered_count: 5, location: 'Auditorio', organizer: 'Facultad de Ingeniería',
};
const workshop = { ...event, id: 18, title: 'Taller de diseño', category: 'Taller', modality: 'Virtual', date: `${todayIso().slice(0, 7)}-20`, image: '/images/workshop.webp' };
const person = { id: 22, university_code: 'UC301', first_name: 'Ángela', last_name: 'Pruebas', email: 'angela@example.test', participant_type: 'Estudiante', faculty: 'Ingeniería', status: 'Activo' };
const registration = { ...person, id: 29, event_id: event.id, participant_id: person.id, event_title: event.title, status: 'Activa', registration_date: todayIso() };
const stats = {
  total_events: 2, upcoming_events: 2, total_participants: 1, total_registrations: 1,
  featured: [event], upcoming: [workshop], categories: [{ category: 'Taller', count: 1 }],
  activity: [{ id: 30, event_id: event.id, title: 'Inscripción registrada', description: 'Nueva inscripción', date: todayIso() }],
};
const originalAdapter = api.defaults.adapter;
const originalScroll = window.scrollTo;

function mount(path, endpoints = {}) {
  const responses = {
    '/events': [event, workshop], [`/events/${event.id}`]: event, [`/events/${event.id}/participants`]: [person],
    '/participants': [person], [`/participants/${person.id}`]: person, '/registrations': [registration],
    '/dashboard/stats': stats, ...endpoints,
  };
  const adapter = jest.fn(async (config) => {
    const response = responses[`${config.method.toUpperCase()} ${config.url}`] ?? responses[config.url];
    const data = typeof response === 'function' ? await response(config) : response;
    return { status: 200, data: { data }, config };
  });
  api.defaults.adapter = adapter;
  const user = userEvent.setup();
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);
  return { adapter, user, main: within(screen.getByRole('main')) };
}

beforeEach(() => { window.scrollTo = jest.fn(); });
afterEach(() => { api.defaults.adapter = originalAdapter; window.scrollTo = originalScroll; });

test('obtiene indicadores, evento destacado y actividad reciente al abrir el panel', async () => {
  const { adapter, main } = mount('/');
  expect(await main.findByRole('heading', { name: event.title })).toBeVisible();
  expect(main.getByRole('region', { name: 'Indicadores académicos' })).toHaveTextContent('Total de eventos');
  expect(main.getByText('Eventos por categoría')).toBeVisible();
  expect(main.getByRole('link', { name: 'Inscripción registrada' })).toHaveAttribute('href', '/eventos/17');
  expect(adapter).toHaveBeenCalledWith(expect.objectContaining({ url: '/dashboard/stats' }));
});

test('presenta estados vacíos de destacados, agenda, categorías y actividad', async () => {
  const { main } = mount('/', { '/dashboard/stats': { ...stats, featured: [], upcoming: [], categories: [], activity: [] } });
  expect(await main.findByText('Aún no hay eventos destacados')).toBeVisible();
  expect(main.getByText('Sin actividades programadas')).toBeVisible();
  expect(main.getByText('Sin categorías registradas')).toBeVisible();
  expect(main.getByText('Sin actividad reciente')).toBeVisible();
});

test('reintenta el tablero al recuperarse la conexión', async () => {
  const fetchStats = jest.fn().mockRejectedValueOnce({ response: { status: 500, data: { message: 'No se pudo cargar el panel.' } } }).mockResolvedValueOnce(stats);
  const { main, user } = mount('/', { '/dashboard/stats': fetchStats });
  expect(await main.findByRole('alert')).toHaveTextContent('No se pudo cargar el panel.');
  await user.click(main.getByRole('button', { name: 'Reintentar' }));
  expect(await main.findByRole('heading', { name: event.title })).toBeVisible();
  expect(fetchStats).toHaveBeenCalledTimes(2);
});

test('el catálogo busca sin acentos, combina filtros y permite ver la lista', async () => {
  const { main, user, adapter } = mount('/eventos');
  expect(await main.findByRole('link', { name: event.title })).toBeVisible();
  await user.type(main.getByRole('searchbox', { name: 'Buscar eventos' }), 'DISENO');
  await waitFor(() => expect(main.queryByRole('link', { name: event.title })).not.toBeInTheDocument());
  expect(main.getByRole('link', { name: workshop.title })).toBeVisible();
  await user.selectOptions(main.getByLabelText('Categoría'), 'Conferencia');
  expect(await main.findByText('No se encontraron eventos')).toBeVisible();
  expect(adapter).toHaveBeenLastCalledWith(expect.objectContaining({ params: { category: 'Conferencia', modality: '', status: '' } }));
  await user.click(main.getAllByRole('button', { name: 'Limpiar filtros' })[0]);
  expect(await main.findByRole('link', { name: event.title })).toBeVisible();
  await user.click(main.getByRole('button', { name: 'Lista' }));
  expect(main.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
  await user.selectOptions(main.getByLabelText('Orden'), 'latest');
  expect(within(main.getAllByRole('article')[0]).getByRole('link', { name: workshop.title })).toBeVisible();
  await user.selectOptions(main.getByLabelText('Orden'), 'name');
  expect(within(main.getAllByRole('article')[0]).getByRole('link', { name: event.title })).toBeVisible();
});

test('consulta los eventos en el calendario y navega entre meses', async () => {
  const { main, user } = mount('/calendario');
  const calendar = await main.findByRole('region', { name: 'Calendario mensual' });
  const monthTitle = within(calendar).getByRole('heading').textContent;
  const day = within(calendar).getAllByRole('button', { name: /actividades/ })[0];
  await user.click(day);
  expect(day).toHaveAttribute('aria-pressed', 'true');
  await user.click(day);
  expect(day).toHaveAttribute('aria-pressed', 'false');
  await user.click(within(calendar).getByRole('button', { name: 'Mes siguiente' }));
  expect(within(calendar).getByRole('heading')).not.toHaveTextContent(monthTitle);
  expect(main.getByText('No hay actividades en este periodo')).toBeVisible();
  await user.click(within(calendar).getByRole('button', { name: 'Mes anterior' }));
  expect(within(calendar).getByRole('heading')).toHaveTextContent(monthTitle);
  await user.click(within(calendar).getByRole('button', { name: 'Hoy' }));
  expect(within(calendar).getByRole('link', { name: event.title })).toHaveAttribute('href', '/eventos/17');
});

test('abre el detalle, muestra disponibilidad y busca inscritos por código y nombre', async () => {
  const { main, user } = mount('/eventos/17');
  expect(await main.findByRole('heading', { name: event.title })).toBeVisible();
  expect(main.getByRole('link', { name: 'Inscribir participante' })).toHaveAttribute('href', '/inscripciones?event_id=17&nuevo=1');
  expect(main.getByRole('progressbar')).toHaveAttribute('value', '5');
  const table = await main.findByRole('table', { name: 'Tabla de inscritos' });
  expect(within(table).getByText(/Ángela Pruebas/)).toBeVisible();
  const search = main.getByRole('searchbox', { name: 'Buscar inscritos' });
  await user.type(search, 'angela');
  expect(main.getByRole('table', { name: 'Tabla de inscritos' })).toBeVisible();
  await user.clear(search);
  await user.type(search, 'ABC000');
  expect(main.getByText('Sin participantes inscritos para mostrar')).toBeVisible();
});

test('explica que un evento lleno no admite inscripciones', async () => {
  const { main } = mount('/eventos/17', { '/events/17': { ...event, available_slots: 0 }, '/events/17/participants': [] });
  expect(await main.findByText('Evento sin cupos disponibles.')).toBeVisible();
  expect(main.queryByRole('link', { name: 'Inscribir participante' })).not.toBeInTheDocument();
});

test('la gestión consulta un registro para edición y confirma su eliminación', async () => {
  const remove = jest.fn();
  const { main, user } = mount('/gestion/eventos', { 'DELETE /events/17': remove });
  const edit = await main.findByRole('button', { name: `Editar ${event.title}` });
  await user.click(edit);
  expect(await screen.findByDisplayValue(event.title)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Cerrar' }));
  await user.click(main.getByRole('button', { name: `Eliminar ${event.title}` }));
  const dialog = screen.getByRole('dialog', { name: 'Eliminar evento' });
  expect(remove).not.toHaveBeenCalled();
  await user.click(within(dialog).getByRole('button', { name: 'Eliminar evento' }));
  expect(await main.findByText('Evento eliminado.')).toBeVisible();
  expect(remove).toHaveBeenCalledTimes(1);
});

test('edita un evento desde su ruta directa y actualiza el listado', async () => {
  const save = jest.fn();
  const { main, user, adapter } = mount('/gestion/eventos?edit=17', { 'PUT /events/17': save });
  const name = await screen.findByDisplayValue(event.title);
  await user.clear(name);
  await user.type(name, 'Foro de métodos de investigación');
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(await main.findByText('Evento actualizado.')).toBeVisible();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ data: expect.stringContaining('Foro de métodos de investigación') }));
  await waitFor(() => expect(adapter.mock.calls.filter(([config]) => config.url === '/events')).toHaveLength(2));
});

test('crea un evento desde el panel y conserva los campos de su formulario', async () => {
  const save = jest.fn();
  const { main, user } = mount('/', { 'POST /events': save });
  await user.click(main.getByRole('link', { name: 'Nuevo evento' }));
  const dialog = screen.getByRole('dialog', { name: 'Nuevo evento' });
  const fields = within(dialog);
  await user.type(fields.getByLabelText('Nombre del evento'), event.title);
  await user.selectOptions(fields.getByLabelText('Categoría'), event.category);
  await user.type(fields.getByLabelText('Descripción'), event.description);
  await user.type(fields.getByLabelText('Organizador'), event.organizer);
  fireEvent.change(fields.getByLabelText('Fecha'), { target: { value: event.date } });
  fireEvent.change(fields.getByLabelText('Hora'), { target: { value: event.time } });
  await user.type(fields.getByLabelText('Ubicación'), event.location);
  await user.type(fields.getByLabelText('Capacidad máxima'), String(event.capacity));
  await user.click(fields.getByRole('button', { name: 'Guardar evento' }));
  expect(await main.findByText('Evento registrado.')).toBeVisible();
  expect(JSON.parse(save.mock.calls[0][0].data)).toMatchObject({ title: event.title, capacity: event.capacity, status: event.status });
});

test('abre la ficha de un participante y filtra por tipo', async () => {
  const { main, user, adapter } = mount('/participantes');
  const view = await main.findByRole('button', { name: 'Ver Ángela Pruebas' });
  await user.click(view);
  const dialog = await screen.findByRole('dialog', { name: 'Ficha del participante' });
  expect(await within(dialog).findByText(person.email)).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
  await user.selectOptions(main.getByLabelText('Filtrar por tipo'), 'Docente');
  expect(adapter).toHaveBeenLastCalledWith(expect.objectContaining({ params: { q: '', participant_type: 'Docente' } }));
});

test('actualiza y elimina una ficha sin inscripciones', async () => {
  const update = jest.fn();
  const remove = jest.fn();
  const { main, user } = mount('/participantes', { 'PUT /participants/22': update, 'DELETE /participants/22': remove });
  await user.click(await main.findByRole('button', { name: 'Editar Ángela Pruebas' }));
  const name = await screen.findByDisplayValue(person.first_name);
  await user.clear(name);
  await user.type(name, 'Andrea');
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(await main.findByText('Participante actualizado.')).toBeVisible();
  expect(JSON.parse(update.mock.calls[0][0].data)).toMatchObject({ first_name: 'Andrea' });
  await user.click(await main.findByRole('button', { name: 'Eliminar Ángela Pruebas' }));
  await user.click(within(screen.getByRole('dialog', { name: 'Eliminar participante' })).getByRole('button', { name: 'Eliminar participante' }));
  expect(await main.findByText('Participante eliminado.')).toBeVisible();
  expect(remove).toHaveBeenCalledTimes(1);
});

test('registra a un docente y recarga la lista con los datos devueltos por la API', async () => {
  const save = jest.fn();
  const { main, user } = mount('/participantes', { 'POST /participants': save });
  await user.click(main.getByRole('button', { name: 'Nuevo participante' }));
  const form = within(screen.getByRole('dialog', { name: 'Nuevo participante' }));
  await user.type(form.getByLabelText('Código universitario'), 'UC500');
  await user.type(form.getByLabelText('Nombres'), 'Alejandra');
  await user.type(form.getByLabelText('Apellidos'), 'Vera');
  await user.type(form.getByLabelText('Correo electrónico'), 'ale@example.test');
  await user.type(form.getByLabelText('Facultad o carrera'), 'Ciencias');
  await user.selectOptions(form.getByLabelText('Tipo de participante'), 'Docente');
  await user.click(form.getByRole('button', { name: 'Guardar participante' }));
  expect(await main.findByText('Participante registrado.')).toBeVisible();
  expect(JSON.parse(save.mock.calls[0][0].data)).toMatchObject({ university_code: 'UC500', participant_type: 'Docente' });
});

test('consulta cupos y cancela una inscripción usando la API', async () => {
  const remove = jest.fn();
  const { main, user } = mount('/inscripciones?event_id=17', { 'DELETE /registrations/29': remove });
  expect(await main.findByText('15 de 20 cupos disponibles')).toBeVisible();
  await user.click(main.getByRole('button', { name: 'Cancelar inscripción de Ángela Pruebas' }));
  const dialog = screen.getByRole('dialog', { name: 'Cancelar inscripción' });
  await user.click(within(dialog).getByRole('button', { name: 'Cancelar inscripción' }));
  expect(await main.findByText('Inscripción cancelada.')).toBeVisible();
  expect(remove).toHaveBeenCalledTimes(1);
});

test('inscribe desde el detalle y recarga los cupos y registros', async () => {
  const enroll = jest.fn();
  const { main, user } = mount('/eventos/17', { 'POST /registrations': enroll });
  await user.click(await main.findByRole('link', { name: 'Inscribir participante' }));
  const dialog = await screen.findByRole('dialog', { name: 'Nueva inscripción' });
  const form = within(dialog);
  const personOption = await form.findByRole('option', { name: /Ángela Pruebas/ });
  expect(form.getByLabelText('Evento')).toHaveValue('17');
  await user.selectOptions(form.getByLabelText('Participante'), personOption);
  await user.click(form.getByRole('button', { name: 'Registrar inscripción' }));
  expect(await main.findByText('Inscripción registrada.')).toBeVisible();
  expect(JSON.parse(enroll.mock.calls[0][0].data)).toEqual({ event_id: 17, participant_id: 22 });
});

test('la ruta inexistente ofrece volver al panel y el menú responde a Escape', async () => {
  const { main, user } = mount('/ruta-inexistente');
  expect(main.getByText('Página no encontrada')).toBeVisible();
  const menu = screen.getByRole('button', { name: 'Abrir menú' });
  await user.click(menu);
  expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false');
  await user.click(main.getByRole('link', { name: 'Volver al panel' }));
  expect(await main.findByRole('heading', { name: 'Panel académico' })).toBeVisible();
});
