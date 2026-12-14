import React, { useCallback, useState } from 'react';
import { CalendarPlus, CalendarRange, ClipboardList, Plus, UserRoundPlus, UsersRound } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { eventService, participantService, registrationService } from '../services/index.js';
import { StatusBadge, Toast } from '../components/common.jsx';
import { useResource } from '../hooks.js';
import { EventForm, ParticipantForm, RegistrationForm } from '../components/management/forms.jsx';
import {
  categories, eventStatuses, fullName, participantTypes, registrationStatuses,
} from '../components/management/model.js';
import { EventTable, ParticipantTable, RegistrationTable } from '../components/management/tables.jsx';
import {
  ConfirmAction, DataState, ManagementDialog, PageHeading, SearchField, SelectFilter, useSearch,
} from '../components/management/ui.jsx';
import '../styles/management.css';

function PanelHeading({ icon, title }) {
  const Icon = icon;
  return <div className="mg-panel-head"><span className="mg-panel-icon"><Icon size={19} aria-hidden="true" /></span><h2>{title}</h2></div>;
}

function ActionButton({ children, onClick, icon = Plus }) {
  const Icon = icon;
  return <button type="button" className="mg-btn mg-btn-primary" onClick={onClick}>
    <Icon size={18} aria-hidden="true" />{children}
  </button>;
}

function EventEditor({ id, onClose, onSave }) {
  const load = useCallback((signal) => eventService.get(id, signal), [id]);
  const resource = useResource(load);
  if (resource.data) return <EventForm initial={resource.data} onClose={onClose} onSave={onSave} />;
  return <ManagementDialog title="Editar evento" onClose={onClose} compact>
    <DataState resource={resource}>{() => null}</DataState>
  </ManagementDialog>;
}

// La consulta seleccionada en la URL también se abre desde el detalle del evento.
export function EventsAdmin() {
  const [params, setParams] = useSearchParams();
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [remove, setRemove] = useState(null);
  const [message, setMessage] = useState('');
  const search = useSearch();
  const load = useCallback((signal) => eventService.list({ q: search.query, category, status }, signal), [search.query, category, status]);
  const events = useResource(load);
  const editId = params.get('edit');
  const creating = params.get('nuevo') === '1' || params.get('new') === '1';
  const close = () => setParams({}, { replace: true });

  async function saveEvent(payload) {
    if (editId) {
      await eventService.update(editId, payload);
      setMessage('Evento actualizado.');
    } else {
      await eventService.create(payload);
      setMessage('Evento registrado.');
    }
    close();
    events.reload();
  }

  async function deleteEvent() {
    await eventService.remove(remove.id);
    setRemove(null);
    setMessage('Evento eliminado.');
    events.reload();
  }

  return <div className="mg-page">
    <PageHeading title="Gestión de eventos" description="Registra, actualiza y consulta la programación académica.">
      <ActionButton icon={CalendarPlus} onClick={() => setParams({ nuevo: '1' })}>Nuevo evento</ActionButton>
    </PageHeading>
    {message && <Toast message={message} onClose={() => setMessage('')} />}
    <section className="mg-panel" aria-label="Gestión de eventos">
      <PanelHeading icon={CalendarRange} title="Eventos registrados" />
      <div className="mg-toolbar">
        <SearchField label="Buscar eventos" value={search.input} onChange={search.setInput} placeholder="Buscar por nombre u organizador…" />
        <SelectFilter label="Filtrar por categoría" value={category} onChange={setCategory} options={categories} defaultText="Todas las categorías" />
        <SelectFilter label="Filtrar por estado" value={status} onChange={setStatus} options={eventStatuses} defaultText="Todos los estados" />
      </div>
      <DataState resource={events}>{(rows) => <EventTable key={`${search.query}/${category}/${status}`} events={rows}
        onEdit={(id) => setParams({ edit: id })} onRemove={setRemove} />}</DataState>
    </section>
    {editId && <EventEditor key={editId} id={editId} onClose={close} onSave={saveEvent} />}
    {!editId && creating && <EventForm onClose={close} onSave={saveEvent} />}
    {remove && <ConfirmAction title="Eliminar evento" action="Eliminar evento" onClose={() => setRemove(null)} onConfirm={deleteEvent}
      description={`¿Deseas eliminar «${remove.title}»? Podrás hacerlo si el evento no tiene historial de inscripciones.`} />}
  </div>;
}

function ParticipantRecord({ mode, id, onClose, onSave }) {
  const load = useCallback((signal) => participantService.get(id, signal), [id]);
  const participant = useResource(load);
  const editing = mode === 'edit';
  if (editing && participant.data) return <ParticipantForm initial={participant.data} onClose={onClose} onSave={onSave} />;

  return <ManagementDialog title={editing ? 'Editar participante' : 'Ficha del participante'} onClose={onClose} compact>
    <DataState resource={participant}>{(person) => <div className="mg-form">
      <h3>{fullName(person)}</h3>
      <dl className="mg-profile">
        <div><dt>Código universitario</dt><dd>{person.university_code}</dd></div>
        <div><dt>Tipo</dt><dd>{person.participant_type}</dd></div>
        <div><dt>Correo electrónico</dt><dd>{person.email}</dd></div>
        <div><dt>Facultad o carrera</dt><dd>{person.faculty}</dd></div>
        <div><dt>Estado</dt><dd><StatusBadge status={person.status} /></dd></div>
      </dl>
    </div>}</DataState>
  </ManagementDialog>;
}

export function Participants() {
  const [type, setType] = useState('');
  const [record, setRecord] = useState(null);
  const [remove, setRemove] = useState(null);
  const [message, setMessage] = useState('');
  const search = useSearch();
  const load = useCallback((signal) => participantService.list({ q: search.query, participant_type: type }, signal), [search.query, type]);
  const participants = useResource(load);
  const close = () => setRecord(null);

  async function saveParticipant(payload) {
    if (record.id) {
      await participantService.update(record.id, payload);
      setMessage('Participante actualizado.');
    } else {
      await participantService.create(payload);
      setMessage('Participante registrado.');
    }
    close();
    participants.reload();
  }

  async function deleteParticipant() {
    await participantService.remove(remove.id);
    setRemove(null);
    setMessage('Participante eliminado.');
    participants.reload();
  }

  return <div className="mg-page">
    <PageHeading title="Participantes" description="Administra el directorio de estudiantes y docentes.">
      <ActionButton icon={UserRoundPlus} onClick={() => setRecord({ mode: 'new' })}>Nuevo participante</ActionButton>
    </PageHeading>
    {message && <Toast message={message} onClose={() => setMessage('')} />}
    <section className="mg-panel" aria-label="Directorio de participantes">
      <PanelHeading icon={UsersRound} title="Directorio de participantes" />
      <div className="mg-toolbar">
        <SearchField label="Buscar participantes" value={search.input} onChange={search.setInput} placeholder="Buscar por nombre, código o correo…" />
        <SelectFilter label="Filtrar por tipo" value={type} onChange={setType} options={participantTypes} defaultText="Todos los tipos" />
      </div>
      <DataState resource={participants}>{(rows) => <ParticipantTable key={`${search.query}/${type}`} participants={rows}
        onView={(id) => setRecord({ id, mode: 'view' })} onEdit={(id) => setRecord({ id, mode: 'edit' })} onRemove={setRemove} />}</DataState>
    </section>
    {record?.mode === 'new' && <ParticipantForm onClose={close} onSave={saveParticipant} />}
    {record?.id && <ParticipantRecord key={`${record.id}/${record.mode}`} {...record} onClose={close} onSave={saveParticipant} />}
    {remove && <ConfirmAction title="Eliminar participante" action="Eliminar participante" onClose={() => setRemove(null)} onConfirm={deleteParticipant}
      description={`¿Deseas eliminar a ${fullName(remove)}? Se conservarán las fichas que tengan historial de inscripciones.`} />}
  </div>;
}

function RegistrationEditor({ events, eventId, onSave, onClose }) {
  const load = useCallback((signal) => participantService.list({ status: 'Activo' }, signal), []);
  const participants = useResource(load);
  if (events.data && participants.data) return <RegistrationForm events={events.data}
    participants={participants.data} eventId={eventId} onSave={onSave} onClose={onClose} />;
  return <ManagementDialog title="Nueva inscripción" onClose={onClose} compact>
    <DataState resource={events}>{() => <DataState resource={participants}>{() => null}</DataState>}</DataState>
  </ManagementDialog>;
}

export function Registrations() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('');
  const [cancel, setCancel] = useState(null);
  const [message, setMessage] = useState('');
  const eventId = params.get('event_id') || '';
  const creating = params.get('nuevo') === '1';
  const search = useSearch();
  const loadEvents = useCallback((signal) => eventService.list(undefined, signal), []);
  const loadRegistrations = useCallback((signal) => registrationService.list({ q: search.query, event_id: eventId, status }, signal), [search.query, eventId, status]);
  const events = useResource(loadEvents);
  const registrations = useResource(loadRegistrations);
  const options = (events.data || []).map((event) => ({ value: event.id, label: event.title }));
  const selected = events.data?.find((event) => String(event.id) === eventId);

  function setQuery(id, form = false) {
    const next = {};
    if (id) next.event_id = id;
    if (form) next.nuevo = '1';
    setParams(next, { replace: true });
  }

  async function saveRegistration(payload) {
    await registrationService.create(payload);
    setMessage('Inscripción registrada.');
    setQuery(payload.event_id);
    events.reload();
    registrations.reload();
  }

  async function cancelRegistration() {
    await registrationService.remove(cancel.id);
    setMessage('Inscripción cancelada.');
    setCancel(null);
    events.reload();
    registrations.reload();
  }

  return <div className="mg-page">
    <PageHeading title="Inscripciones" description="Gestiona los registros y consulta los cupos de cada evento.">
      <ActionButton onClick={() => setQuery(eventId, true)}>Nueva inscripción</ActionButton>
    </PageHeading>
    {message && <Toast message={message} onClose={() => setMessage('')} />}
    {events.error && <DataState resource={events}>{() => null}</DataState>}
    <section className="mg-panel" aria-label="Registro de inscripciones">
      <PanelHeading icon={ClipboardList} title="Registro de inscripciones" />
      <div className="mg-toolbar">
        <SearchField label="Buscar inscritos" value={search.input} onChange={search.setInput} placeholder="Buscar por nombre, código o correo…" />
        <SelectFilter label="Filtrar por evento" value={eventId} onChange={setQuery} options={options} defaultText="Todos los eventos" />
        <SelectFilter label="Filtrar por estado" value={status} onChange={setStatus} options={registrationStatuses} defaultText="Todos los estados" />
      </div>
      {selected && <div className="mg-capacity-strip"><CalendarRange size={18} aria-hidden="true" />
        <strong>{selected.title}</strong><span>{selected.available_slots} de {selected.capacity} cupos disponibles</span>
      </div>}
      <DataState resource={registrations}>{(rows) => <RegistrationTable key={`${search.query}/${eventId}/${status}`}
        registrations={rows} onCancel={setCancel} />}</DataState>
    </section>
    {creating && <RegistrationEditor events={events} eventId={eventId} onSave={saveRegistration} onClose={() => setQuery(eventId)} />}
    {cancel && <ConfirmAction title="Cancelar inscripción" action="Cancelar inscripción" onClose={() => setCancel(null)} onConfirm={cancelRegistration}
      description={`Se liberará el cupo de ${fullName(cancel)} en «${cancel.event_title}» y se conservará el registro en el historial.`} />}
  </div>;
}
