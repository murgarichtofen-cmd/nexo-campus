import { formatDate } from '../../utils.js';

export { categories, eventStatuses, eventImage, modalities, useImageFallback as imageFallback } from '../../utils.js';

// Valores compartidos por formularios y filtros administrativos.
export const participantTypes = ['Estudiante', 'Docente'];
export const participantStatuses = ['Activo', 'Inactivo'];
export const registrationStatuses = ['Activa', 'Cancelada'];

export function formatDay(value) {
  return formatDate(value, value?.length === 10 ? undefined : {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima',
  });
}

export function formatTime(value) {
  return value ? `${value.slice(0, 5)} h` : 'Hora no disponible';
}

export function fullName(person) {
  return [person.first_name, person.last_name].filter(Boolean).join(' ');
}

export function requestMessage(error) {
  return error?.response?.data?.message || error?.message || 'No se pudo completar la operación.';
}

export function validateRecord(record, fields) {
  const errors = {};
  for (const field of fields) {
    const value = String(record[field.name] ?? '').trim();
    if (!value) {
      if (field.required) errors[field.name] = `Completa el campo ${field.label.toLowerCase()}.`;
      continue;
    }
    const message = field.validate?.(value);
    if (message) errors[field.name] = message;
  }
  return errors;
}
