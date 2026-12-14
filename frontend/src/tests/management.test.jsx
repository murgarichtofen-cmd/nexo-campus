import { jest } from '@jest/globals';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventForm, ParticipantForm, RegistrationForm } from '../components/management/forms.jsx';
import { ConfirmAction, DataState, DataTable } from '../components/management/ui.jsx';

const event = {
  id: 17, title: 'Taller de datos abiertos', category: 'Taller', description: 'Prácticas de datos abiertos.',
  organizer: 'Facultad de Ingeniería', date: '2026-12-23', time: '09:00', location: 'Laboratorio A-301',
  modality: 'Presencial', capacity: 20, available_slots: 7, status: 'Programado', image: '/images/workshop.webp',
};
const person = { id: 3, university_code: 'UC301', first_name: 'Ana', last_name: 'Pruebas', participant_type: 'Estudiante', faculty: 'Ingeniería', email: 'ana@example.test', status: 'Activo' };

test('valida campos obligatorios, enfoca el primero y evita enviar el formulario', async () => {
  const save = jest.fn();
  render(<EventForm onSave={save} onClose={jest.fn()} />);
  const dialog = screen.getByRole('dialog', { name: 'Nuevo evento' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar evento' }));
  expect(within(dialog).getByRole('alert')).toHaveTextContent('Completa el campo nombre del evento.');
  expect(within(dialog).getByLabelText('Nombre del evento')).toHaveFocus();
  expect(save).not.toHaveBeenCalled();
});

test('valida el cupo y envía como entero al editar un evento', async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<EventForm initial={event} onSave={save} onClose={jest.fn()} />);
  const capacity = screen.getByRole('spinbutton', { name: 'Capacidad máxima' });
  await user.clear(capacity);
  await user.type(capacity, '0');
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Indica un número entero');
  expect(save).not.toHaveBeenCalled();
  await user.clear(capacity);
  await user.type(capacity, '25');
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: event.title, capacity: 25 }));
});

test('muestra el correo inválido y el conflicto devuelto por la API', async () => {
  const user = userEvent.setup();
  const save = jest.fn().mockRejectedValue({ response: { data: { message: 'El código ya existe.', errors: { university_code: 'Usa otro código universitario.' } } } });
  render(<ParticipantForm initial={{ ...person, email: 'correo.invalido' }} onSave={save} onClose={jest.fn()} />);
  const email = screen.getByLabelText('Correo electrónico');
  const saveButton = screen.getByRole('button', { name: 'Guardar cambios' });
  await user.click(saveButton);
  expect(screen.getByRole('alert')).toHaveTextContent('Escribe un correo electrónico válido.');
  await user.clear(email);
  await user.type(email, person.email);
  await user.click(saveButton);
  expect(await screen.findByRole('alert')).toHaveTextContent('El código ya existe.');
  expect(screen.getByLabelText('Código universitario')).toHaveAccessibleDescription('Usa otro código universitario.');
});

test('enseña disponibilidad del evento y envía los identificadores numéricos', async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<RegistrationForm eventId={event.id} events={[event]} participants={[person]} onSave={save} onClose={jest.fn()} />);
  expect(screen.getByText('7 de 20 cupos disponibles.')).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Participante'), String(person.id));
  await user.click(screen.getByRole('button', { name: 'Registrar inscripción' }));
  expect(save).toHaveBeenCalledWith({ event_id: event.id, participant_id: person.id });
});

test('una confirmación fallida conserva el diálogo y permite corregir', async () => {
  const confirm = jest.fn().mockRejectedValueOnce(new Error('El evento tiene inscripciones.')).mockResolvedValueOnce(undefined);
  render(<ConfirmAction title="Eliminar evento" description={event.title} action="Eliminar evento" onConfirm={confirm} onClose={jest.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Eliminar evento' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('El evento tiene inscripciones.');
  await userEvent.click(screen.getByRole('button', { name: 'Eliminar evento' }));
  expect(confirm).toHaveBeenCalledTimes(2);
});

test('muestra filas paginadas y un estado vacío cuando se agotan resultados', async () => {
  const rows = Array.from({ length: 9 }, (_, index) => ({ id: index, title: `Evento ${index + 1}` }));
  const props = { columns: [{ label: 'Nombre', cell: (row) => row.title }], label: 'Eventos', emptyTitle: 'Sin coincidencias' };
  const { rerender } = render(<DataTable rows={rows} {...props} />);
  expect(screen.getByRole('table', { name: 'Eventos' })).toBeVisible();
  expect(screen.queryByText('Evento 9')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(screen.getByText('Evento 9')).toBeVisible();
  rerender(<DataTable rows={[]} {...props} />);
  expect(screen.getByText('Sin coincidencias')).toBeVisible();
});

test('maneja carga, error recuperable y datos de la API', async () => {
  const reload = jest.fn();
  const body = (data) => <p>{data.title}</p>;
  const { rerender } = render(<DataState resource={{ data: null }}>{body}</DataState>);
  expect(screen.getByRole('status')).toHaveTextContent('Cargando datos');
  rerender(<DataState resource={{ error: new Error('Conexión perdida'), reload }}>{body}</DataState>);
  expect(screen.getByRole('alert')).toHaveTextContent('Conexión perdida');
  await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(reload).toHaveBeenCalledTimes(1);
  rerender(<DataState resource={{ data: event }}>{body}</DataState>);
  await waitFor(() => expect(screen.getByText(event.title)).toBeVisible());
});
