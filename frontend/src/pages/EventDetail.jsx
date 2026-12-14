import React, { useCallback, useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3, MapPin, Monitor, Pencil, UserPlus, UsersRound } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { eventService } from '../services/index.js';
import { CategoryBadge, StatusBadge } from '../components/common.jsx';
import { useResource } from '../hooks.js';
import { searchKey } from '../utils.js';
import { eventImage, formatDay, formatTime, fullName, imageFallback } from '../components/management/model.js';
import { EnrolledTable } from '../components/management/tables.jsx';
import { DataState, SearchField } from '../components/management/ui.jsx';
import '../styles/management.css';

function EventFacts({ event }) {
  const entries = [
    { label: 'Fecha', value: formatDay(event.date), icon: CalendarDays },
    { label: 'Hora', value: formatTime(event.time), icon: Clock3 },
    { label: 'Ubicación', value: event.location, icon: MapPin },
    { label: 'Modalidad', value: event.modality, icon: Monitor },
  ];
  return <dl className="mg-detail-facts">
    {entries.map(({ label, value, icon }) => {
      const Icon = icon;
      return <div key={label}>
        <span className="mg-panel-icon"><Icon size={19} aria-hidden="true" /></span>
        <div><dt>{label}</dt><dd>{value}</dd></div>
      </div>;
    })}
  </dl>;
}

function EventCapacity({ event }) {
  const canRegister = ['Programado', 'En curso'].includes(event.status) && event.available_slots > 0;
  return <aside className="mg-panel mg-detail-capacity" aria-label="Cupos e inscripción">
    <div className="mg-panel-head"><span className="mg-panel-icon"><UsersRound size={20} aria-hidden="true" /></span><h2>Cupos e inscripción</h2></div>
    <div className="mg-capacity-summary">
      <strong>{event.available_slots}</strong>
      <span>cupos disponibles</span>
    </div>
    <progress aria-label="Ocupación del evento" value={event.registered_count} max={event.capacity} />
    <dl className="mg-capacity-totals">
      <div><dt>Inscritos</dt><dd>{event.registered_count}</dd></div>
      <div><dt>Capacidad máxima</dt><dd>{event.capacity}</dd></div>
    </dl>
    {canRegister && <Link className="mg-btn mg-btn-primary" to={`/inscripciones?event_id=${event.id}&nuevo=1`}>
      <UserPlus size={18} aria-hidden="true" /> Inscribir participante
    </Link>}
    {!canRegister && <p className="mg-unavailable">{event.available_slots < 1 ? 'Evento sin cupos disponibles.' : 'El evento tiene las inscripciones cerradas.'}</p>}
  </aside>;
}

function EnrolledSection({ eventId }) {
  const [search, setSearch] = useState('');
  const load = useCallback((signal) => eventService.participants(eventId, signal), [eventId]);
  const people = useResource(load);
  const term = searchKey(search);

  return <section className="mg-panel" aria-labelledby="mg-enrolled-heading">
    <div className="mg-panel-head"><span className="mg-panel-icon"><UsersRound size={19} aria-hidden="true" /></span>
      <h2 id="mg-enrolled-heading">Participantes inscritos</h2>
    </div>
    <div className="mg-toolbar"><SearchField label="Buscar inscritos" value={search} onChange={setSearch} placeholder="Buscar por nombre o código…" /></div>
    <DataState resource={people}>{(items) => {
      const filtered = items.filter((person) => searchKey(`${fullName(person)} ${person.university_code}`).includes(term));
      return <EnrolledTable key={term} participants={filtered} />;
    }}</DataState>
  </section>;
}

function EventDetailContent({ id }) {
  const load = useCallback((signal) => eventService.get(id, signal), [id]);
  const event = useResource(load);

  return <div className="mg-page mg-detail">
    <div className="mg-detail-nav">
      <Link to="/eventos" className="mg-back-link"><ArrowLeft size={18} aria-hidden="true" /> Volver al explorador</Link>
      {event.data && <Link className="mg-btn mg-btn-secondary" to={`/gestion/eventos?edit=${id}`}>
        <Pencil size={17} aria-hidden="true" /> Editar evento
      </Link>}
    </div>
    <DataState resource={event}>{(record) => <>
      <article className="mg-panel mg-detail-hero">
        <img src={eventImage(record)} alt={`Imagen representativa de ${record.title}`} onError={imageFallback} />
        <div className="mg-detail-title">
          <div className="mg-detail-badges"><CategoryBadge category={record.category} /><StatusBadge status={record.status} /></div>
          <h1>{record.title}</h1>
          <p>Organiza <strong>{record.organizer}</strong></p>
        </div>
      </article>
      <div className="mg-detail-grid">
        <section className="mg-panel mg-detail-about">
          <h2>Sobre el evento</h2>
          <p>{record.description}</p>
          <EventFacts event={record} />
        </section>
        <EventCapacity event={record} />
      </div>
      <EnrolledSection eventId={id} />
    </>}</DataState>
  </div>;
}

export default function EventDetail() {
  const { id } = useParams();
  return <EventDetailContent key={id} id={id} />;
}
