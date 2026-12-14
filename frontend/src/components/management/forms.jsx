import React, { useId, useRef, useState } from 'react';
import { CalendarDays, UserPlus } from 'lucide-react';
import { isEmail } from '../../utils.js';
import {
  categories, eventStatuses, fullName, modalities, participantStatuses,
  participantTypes, requestMessage, validateRecord,
} from './model.js';
import { Feedback, ManagementDialog } from './ui.jsx';

// Límites equivalentes a la validación de la API.
const length = (min, max) => (value) => value.length < min || value.length > max
  ? `Escribe entre ${min} y ${max} caracteres.` : '';

function imageError(value) {
  if (/^\/images\/[a-z0-9_-]+\.(webp|jpe?g|png|avif)$/i.test(value)) return '';
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return '';
  } catch {
    return 'Escribe una URL completa o una ruta en /images/.';
  }
  return 'Usa una dirección HTTP o HTTPS.';
}

export const eventFields = [
  { name: 'title', label: 'Nombre del evento', required: true, wide: true, maxLength: 120, validate: length(3, 120) },
  { name: 'category', label: 'Categoría', required: true, options: categories },
  { name: 'organizer', label: 'Organizador', required: true, maxLength: 120, validate: length(2, 120) },
  { name: 'description', label: 'Descripción', required: true, multiline: true, wide: true, maxLength: 3000, validate: length(10, 3000) },
  { name: 'date', label: 'Fecha', required: true, type: 'date' },
  { name: 'time', label: 'Hora', required: true, type: 'time' },
  { name: 'location', label: 'Ubicación', required: true, maxLength: 120, validate: length(2, 120) },
  { name: 'modality', label: 'Modalidad', required: true, options: modalities, defaultValue: 'Presencial' },
  { name: 'capacity', label: 'Capacidad máxima', required: true, type: 'number', min: 1, max: 10000,
    validate: (value) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10000
      ? '' : 'Indica un número entero entre 1 y 10 000.' },
  { name: 'status', label: 'Estado', required: true, options: eventStatuses, defaultValue: 'Programado' },
  { name: 'image', label: 'Imagen', wide: true, maxLength: 2048, help: 'Opcional. Ingresa una URL o una ruta local en /images/.', validate: imageError },
];

export const participantFields = [
  { name: 'university_code', label: 'Código universitario', required: true, maxLength: 24,
    validate: (value) => /^[A-Za-z0-9_-]{3,24}$/.test(value) ? '' : 'Usa entre 3 y 24 letras, números, guiones o guiones bajos.' },
  { name: 'participant_type', label: 'Tipo de participante', required: true, options: participantTypes, defaultValue: 'Estudiante' },
  { name: 'first_name', label: 'Nombres', required: true, maxLength: 80, autoComplete: 'given-name', validate: length(2, 80) },
  { name: 'last_name', label: 'Apellidos', required: true, maxLength: 80, autoComplete: 'family-name', validate: length(2, 80) },
  { name: 'email', label: 'Correo electrónico', required: true, type: 'email', autoComplete: 'email', maxLength: 254, wide: true,
    validate: (value) => isEmail(value) ? '' : 'Escribe un correo electrónico válido.' },
  { name: 'faculty', label: 'Facultad o carrera', required: true, maxLength: 120, validate: length(2, 120) },
  { name: 'status', label: 'Estado', required: true, options: participantStatuses, defaultValue: 'Activo' },
];

function Field({ field, value, onChange, error, formId }) {
  const id = `${formId}-${field.name}`;
  const control = {
    id, name: field.name, value, onChange: (event) => onChange(event.target.value), required: field.required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [field.help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
  };

  return <div className={`mg-field${field.wide ? ' mg-field-wide' : ''}`}>
    <label htmlFor={id}>{field.label}</label>
    {field.options && <select {...control}>
      <option value="">{field.placeholder || 'Selecciona una opción'}</option>
      {field.options.map((item) => {
        const option = typeof item === 'string' ? { value: item, label: item } : item;
        return <option key={option.value} value={option.value}>{option.label}</option>;
      })}
    </select>}
    {field.multiline && <textarea {...control} maxLength={field.maxLength} rows={3} />}
    {!field.options && !field.multiline && <input {...control} type={field.type || 'text'}
      min={field.min} max={field.max} maxLength={field.maxLength} autoComplete={field.autoComplete} />}
    {field.help && <small id={`${id}-help`}>{field.help}</small>}
    {error && <small id={`${id}-error`} className="mg-field-error">{error}</small>}
  </div>;
}

function RecordForm({ fields, initial, onSave, onClose, submit, transform, footer, dialog }) {
  const formId = useId();
  const formRef = useRef(null);
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [
    field.name, String(initial?.[field.name] ?? field.defaultValue ?? ''),
  ])));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setFailure('');
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const record = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()]));
    const invalid = validateRecord(record, fields);
    setErrors(invalid);
    setFailure('');
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      formRef.current.elements.namedItem(firstInvalid)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSave(transform ? transform(record) : record);
    } catch (error) {
      const remoteErrors = error.response?.data?.errors;
      if (remoteErrors && !Array.isArray(remoteErrors)) setErrors(remoteErrors);
      setFailure(requestMessage(error));
      setBusy(false);
    }
  }

  return <ManagementDialog {...dialog} onClose={onClose} busy={busy}>
    <form ref={formRef} className="mg-form" noValidate onSubmit={save}>
      <Feedback message={failure} />
      {!failure && Object.values(errors).some(Boolean) && <span role="alert" className="visually-hidden">{Object.values(errors).find(Boolean)}</span>}
      <div className="mg-form-grid">
        {fields.map((field) => <Field key={field.name} field={field} formId={formId}
          value={values[field.name]} onChange={(value) => setValue(field.name, value)} error={errors[field.name]} />)}
      </div>
      {footer?.(values)}
      <div className="mg-form-actions">
        <button type="button" className="mg-btn mg-btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
        <button className="mg-btn mg-btn-primary" disabled={busy}>{busy ? 'Guardando…' : submit}</button>
      </div>
    </form>
  </ManagementDialog>;
}

export function EventForm({ initial, onSave, onClose }) {
  const editing = Boolean(initial);
  return <RecordForm fields={eventFields} initial={initial} onSave={onSave} onClose={onClose}
    transform={(record) => ({ ...record, capacity: Number(record.capacity) })}
    submit={editing ? 'Guardar cambios' : 'Guardar evento'}
    dialog={{ title: editing ? 'Editar evento' : 'Nuevo evento', description: 'Completa la información que se publicará en el catálogo.' }} />;
}

export function ParticipantForm({ initial, onSave, onClose }) {
  const editing = Boolean(initial);
  return <RecordForm fields={participantFields} initial={initial} onSave={onSave} onClose={onClose}
    submit={editing ? 'Guardar cambios' : 'Guardar participante'}
    dialog={{ title: editing ? 'Editar participante' : 'Nuevo participante', description: 'Completa la ficha de un estudiante o docente.' }} />;
}

export function RegistrationForm({ events, participants, eventId, onSave, onClose }) {
  const fields = [
    { name: 'event_id', label: 'Evento', required: true, wide: true, placeholder: 'Selecciona un evento',
      options: events.map((event) => ({ value: event.id, label: event.title })) },
    { name: 'participant_id', label: 'Participante', required: true, wide: true, placeholder: 'Selecciona un participante',
      options: participants.map((person) => ({ value: person.id, label: `${fullName(person)} · ${person.university_code}` })) },
  ];

  function registrationHint({ event_id: selectedId }) {
    const event = events.find((item) => String(item.id) === selectedId);
    return <div className="mg-inline-note">
      {participants.length ? <CalendarDays size={18} aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
      {participants.length && event && <span>{event.available_slots} de {event.capacity} cupos disponibles.</span>}
      {participants.length && !event && <span>Selecciona un evento para consultar sus cupos.</span>}
      {!participants.length && <span>Registra un participante activo antes de inscribirlo.</span>}
    </div>;
  }

  return <RecordForm fields={fields} onSave={onSave} onClose={onClose} initial={{ event_id: eventId }}
    transform={(record) => ({ event_id: Number(record.event_id), participant_id: Number(record.participant_id) })}
    footer={registrationHint} submit="Registrar inscripción"
    dialog={{ title: 'Nueva inscripción', description: 'Asigna un participante registrado a un evento.', compact: true }} />;
}
