import { jest } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Button, CategoryBadge, ConfirmDialog, EmptyState, ErrorState, Input, LoadingSpinner, Pagination, Select, Skeleton, StatCard, StatusBadge, Toast } from '../components/common.jsx';
import { EventCard } from '../components/event-card.jsx';

const event = {
  id: 17,
  title: 'Diseño centrado en las personas',
  description: 'Taller académico sobre diseño de interfaces inclusivas.',
  category: 'Taller',
  organizer: 'Facultad de Ingeniería',
  date: '2026-12-23',
  time: '09:00',
  location: 'Laboratorio A-301',
  modality: 'Presencial',
  registered_count: 12,
  available_slots: 8,
  capacity: 20,
  status: 'Programado',
  image: '/images/workshop.webp',
};

test('el botón admite activación accesible y respeta el estado deshabilitado', async () => {
  const onClick = jest.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Button onClick={onClick}>Guardar</Button>);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledTimes(1);
  rerender(<Button disabled onClick={onClick}>Guardar</Button>);
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('la tarjeta de evento informa la categoría, la ubicación y permite consultar el detalle', () => {
  const { container } = render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><EventCard event={event} /></MemoryRouter>);
  expect(screen.getByText(event.title)).toBeVisible();
  expect(screen.getByText(event.category)).toBeVisible();
  expect(screen.getByText(event.location, { exact: false })).toBeVisible();
  const links = within(container).getAllByRole('link');
  expect(links.some((link) => link.getAttribute('href') === '/eventos/17')).toBe(true);
  expect(container.querySelector('img')).toHaveAttribute('src', event.image);
});

test('las etiquetas expresan su significado con texto', () => {
  render(<><StatusBadge status="Programado" /><CategoryBadge category="Seminario" /></>);
  expect(screen.getByText('Programado')).toBeVisible();
  expect(screen.getByText('Seminario')).toBeVisible();
});

test('la carga y la ausencia de resultados tienen estados propios', () => {
  const { rerender } = render(<LoadingSpinner />);
  expect(screen.getByRole('status')).toBeInTheDocument();
  rerender(<EmptyState title="Sin eventos disponibles" />);
  expect(screen.getByText('Sin eventos disponibles')).toBeVisible();
});

test('comunica la causa de un error y llama al reintento', async () => {
  const retry = jest.fn();
  render(<ErrorState error={new Error('La conexión se interrumpió.')} onRetry={retry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('La conexión se interrumpió.');
  await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

test('la confirmación requiere activar explícitamente la acción destructiva', async () => {
  const confirm = jest.fn();
  const close = jest.fn();
  render(<ConfirmDialog description="Se eliminará el evento." onConfirm={confirm} onClose={close} />);
  const dialog = screen.getByRole('dialog', { name: 'Confirmar eliminación' });
  expect(within(dialog).getByText('Se eliminará el evento.')).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(close).toHaveBeenCalledTimes(1);
  expect(confirm).not.toHaveBeenCalled();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
  expect(confirm).toHaveBeenCalledTimes(1);
});

test('relaciona errores de campo, valores de selector y avisos con sus controles', async () => {
  const close = jest.fn();
  render(<>
    <Input id="correo" label="Correo" error="Escribe un correo válido." />
    <Select label="Categoría" options={['Seminario', 'Taller']} />
    <Toast message="Cambios guardados." onClose={close} />
  </>);
  expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription('Escribe un correo válido.');
  expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true');
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Taller');
  expect(screen.getByLabelText('Categoría')).toHaveValue('Taller');
  expect(screen.getByRole('status')).toHaveTextContent('Cambios guardados.');
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
  expect(close).toHaveBeenCalledTimes(1);
});

test('permite avanzar en la paginación y oculta controles para una página única', async () => {
  const change = jest.fn();
  const { rerender } = render(<Pagination page={1} totalPages={3} onChange={change} />);
  const pagination = screen.getByRole('navigation', { name: 'Paginación' });
  expect(within(pagination).getByRole('button', { name: 'Página anterior' })).toBeDisabled();
  await userEvent.click(within(pagination).getByRole('button', { name: 'Página siguiente' }));
  expect(change).toHaveBeenCalledWith(2);
  rerender(<Pagination page={1} totalPages={1} onChange={change} />);
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
});

test('representa un indicador estadístico y su estado de espera', () => {
  const { rerender } = render(<Skeleton label="Cargando indicadores" />);
  expect(screen.getByRole('status')).toHaveTextContent('Cargando indicadores');
  rerender(<StatCard label="Eventos activos" value={7} caption="Este ciclo" />);
  expect(screen.getByRole('article')).toHaveTextContent('Eventos activos');
  expect(screen.getByText('7')).toBeVisible();
  expect(screen.getByText('Este ciclo')).toBeVisible();
});
