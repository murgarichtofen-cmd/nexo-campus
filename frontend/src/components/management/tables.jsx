import React from 'react';
import { Ban, Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryBadge, StatusBadge } from '../common.jsx';
import { eventImage, formatDay, formatTime, fullName, imageFallback } from './model.js';
import { DataTable } from './ui.jsx';

function IconButton({ icon, label, onClick, danger = false }) {
  const Icon = icon;
  return <button type="button" className={`mg-icon-btn${danger ? ' mg-icon-danger' : ''}`} onClick={onClick} aria-label={label} title={label}>
    <Icon size={17} aria-hidden="true" />
  </button>;
}

function PersonIdentity({ person }) {
  return <span className="mg-name-cell">
    <span className="mg-initials" aria-hidden="true">{person.first_name?.[0]}{person.last_name?.[0]}</span>
    <span><strong>{fullName(person)}</strong><small>{person.university_code}</small></span>
  </span>;
}

export function EventTable({ events, onEdit, onRemove }) {
  const columns = [
    { label: 'Evento', cell: (event) => <Link className="mg-name-cell" to={`/eventos/${event.id}`}>
      <img src={eventImage(event)} alt="" loading="lazy" onError={imageFallback} />
      <span><strong>{event.title}</strong><small>{event.organizer}</small></span>
    </Link> },
    { label: 'Categoría', cell: (event) => <CategoryBadge category={event.category} /> },
    { label: 'Fecha', cell: (event) => <><strong>{formatDay(event.date)}</strong><small>{formatTime(event.time)}</small></> },
    { label: 'Cupos', cell: (event) => `${event.registered_count} / ${event.capacity}` },
    { label: 'Estado', cell: (event) => <StatusBadge status={event.status} /> },
    { label: 'Acciones', cell: (event) => <span className="mg-table-actions">
      <Link to={`/eventos/${event.id}`} className="mg-icon-btn" aria-label={`Ver ${event.title}`} title={`Ver ${event.title}`}><Eye size={17} aria-hidden="true" /></Link>
      <IconButton icon={Pencil} label={`Editar ${event.title}`} onClick={() => onEdit(event.id)} />
      <IconButton icon={Trash2} label={`Eliminar ${event.title}`} onClick={() => onRemove(event)} danger />
    </span> },
  ];
  return <DataTable label="Tabla de eventos" rows={events} columns={columns} emptyTitle="Sin eventos para mostrar"
    emptyDescription="Prueba con otra búsqueda o registra un nuevo evento." />;
}

export function ParticipantTable({ participants, onView, onEdit, onRemove }) {
  const columns = [
    { label: 'Participante', cell: (person) => <PersonIdentity person={person} /> },
    { label: 'Correo electrónico', cell: (person) => <span className="mg-email-cell">{person.email}</span> },
    { label: 'Tipo', cell: (person) => person.participant_type },
    { label: 'Facultad o carrera', cell: (person) => person.faculty },
    { label: 'Estado', cell: (person) => <StatusBadge status={person.status} /> },
    { label: 'Acciones', cell: (person) => <span className="mg-table-actions">
      <IconButton icon={Eye} label={`Ver ${fullName(person)}`} onClick={() => onView(person.id)} />
      <IconButton icon={Pencil} label={`Editar ${fullName(person)}`} onClick={() => onEdit(person.id)} />
      <IconButton icon={Trash2} label={`Eliminar ${fullName(person)}`} onClick={() => onRemove(person)} danger />
    </span> },
  ];
  return <DataTable label="Tabla de participantes" rows={participants} columns={columns}
    emptyTitle="Sin participantes para mostrar" emptyDescription="Prueba con otra búsqueda o registra un participante." />;
}

export function RegistrationTable({ registrations, onCancel }) {
  const columns = [
    { label: 'Participante', cell: (item) => <PersonIdentity person={item} /> },
    { label: 'Evento', cell: (item) => <Link className="mg-table-link" to={`/eventos/${item.event_id}`}>{item.event_title}</Link> },
    { label: 'Fecha de registro', cell: (item) => formatDay(item.registration_date) },
    { label: 'Estado', cell: (item) => <StatusBadge status={item.status} /> },
    { label: 'Acciones', cell: (item) => item.status === 'Activa'
      ? <IconButton icon={Ban} label={`Cancelar inscripción de ${fullName(item)}`} onClick={() => onCancel(item)} danger />
      : <span className="mg-no-action" aria-label="Sin acciones disponibles">—</span> },
  ];
  return <DataTable label="Tabla de inscripciones" rows={registrations} columns={columns}
    emptyTitle="Sin inscripciones para mostrar" emptyDescription="Ajusta los filtros o inscribe a un participante." />;
}

export function EnrolledTable({ participants }) {
  const columns = [
    { label: 'Participante', cell: (person) => <PersonIdentity person={person} /> },
    { label: 'Tipo', cell: (person) => person.participant_type },
    { label: 'Facultad o carrera', cell: (person) => person.faculty },
    { label: 'Fecha de inscripción', cell: (person) => formatDay(person.registration_date) },
  ];
  return <DataTable label="Tabla de inscritos" rows={participants} columns={columns}
    emptyTitle="Sin participantes inscritos para mostrar" />;
}
