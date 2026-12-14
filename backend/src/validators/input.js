import { ApiError } from '../middleware/errors.js';

export const categories = ['Conferencia', 'Taller', 'Seminario', 'Congreso', 'Feria'];
export const modalities = ['Presencial', 'Virtual', 'Híbrida'];
export const eventStatuses = ['Programado', 'En curso', 'Finalizado', 'Cancelado'];
export const participantTypes = ['Estudiante', 'Docente'];
export const participantStatuses = ['Activo', 'Inactivo'];
export const registrationStatuses = ['Activa', 'Cancelada'];

// Convierte solamente números enteros no ambiguos procedentes de JSON o URL.
function integer(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  return typeof value === 'number' ? value : NaN;
}

export function requireId(value, field = 'id') {
  const id = integer(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(400, 'El identificador indicado es inválido.', {
      [field]: 'Usa un identificador entero positivo.',
    });
  }
  return id;
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function text(value, minimum, maximum) {
  return value.length >= minimum && value.length <= maximum && !/\p{Cc}/u.test(value.replace(/[\t\r\n]/g, ''));
}

function isLocalImage(value) {
  return /^\/images\/[a-z0-9_-]+\.(webp|jpe?g|png|avif)$/i.test(value);
}

function isRemoteImage(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function lengthMessage(minimum, maximum) {
  return `Escribe entre ${minimum} y ${maximum} caracteres.`;
}

function validateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Envía un objeto JSON con los datos del formulario.');
  }
}

function validateFields(fields) {
  const errors = Object.fromEntries(fields.filter(([, valid]) => !valid).map(([name, , message]) => [name, message]));
  if (Object.keys(errors).length) throw new ApiError(400, 'Revisa los campos indicados.', errors);
}

// Campos compartidos con los formularios de gestión de eventos y participantes.
export function validateEvent(body) {
  validateBody(body);
  const title = clean(body.title);
  const description = clean(body.description);
  const category = clean(body.category);
  const organizer = clean(body.organizer);
  const date = clean(body.date);
  const time = clean(body.time);
  const location = clean(body.location);
  const modality = clean(body.modality);
  const capacity = integer(body.capacity);
  const image = clean(body.image);
  const status = clean(body.status);

  validateFields([
    ['title', text(title, 3, 120), lengthMessage(3, 120)],
    ['description', text(description, 10, 3000), lengthMessage(10, 3000)],
    ['category', categories.includes(category), 'Selecciona una categoría válida.'],
    ['organizer', text(organizer, 2, 120), lengthMessage(2, 120)],
    ['date', isDate(date), 'Indica una fecha válida.'],
    ['time', /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time), 'Indica una hora válida.'],
    ['location', text(location, 2, 120), lengthMessage(2, 120)],
    ['modality', modalities.includes(modality), 'Selecciona una modalidad válida.'],
    ['capacity', Number.isSafeInteger(capacity) && capacity >= 1 && capacity <= 10000, 'Usa un cupo entero entre 1 y 10 000.'],
    ['image', (body.image == null || typeof body.image === 'string') && (image === '' || (image.length <= 2048 && (isLocalImage(image) || isRemoteImage(image)))),
      'Usa una imagen del catálogo local o una URL HTTP o HTTPS.'],
    ['status', eventStatuses.includes(status), 'Selecciona un estado válido.'],
  ]);
  return { title, description, category, organizer, date, time, location, modality, capacity, image, status };
}

export function validateParticipant(body) {
  validateBody(body);
  const university_code = clean(body.university_code).toUpperCase();
  const first_name = clean(body.first_name);
  const last_name = clean(body.last_name);
  const email = clean(body.email).toLowerCase();
  const participant_type = clean(body.participant_type);
  const faculty = clean(body.faculty);
  const status = clean(body.status);
  validateFields([
    ['university_code', /^[A-Z0-9_-]{3,24}$/.test(university_code), 'Usa 3 a 24 letras, números, guiones o guiones bajos.'],
    ['first_name', text(first_name, 2, 80), lengthMessage(2, 80)],
    ['last_name', text(last_name, 2, 80), lengthMessage(2, 80)],
    ['email', email.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email), 'Escribe un correo electrónico válido.'],
    ['participant_type', participantTypes.includes(participant_type), 'Selecciona un tipo de participante válido.'],
    ['faculty', text(faculty, 2, 120), lengthMessage(2, 120)],
    ['status', participantStatuses.includes(status), 'Selecciona un estado válido.'],
  ]);
  return { university_code, first_name, last_name, email, participant_type, faculty, status };
}

export function validateRegistration(body) {
  validateBody(body);
  return {
    event_id: requireId(body.event_id, 'event_id'),
    participant_id: requireId(body.participant_id, 'participant_id'),
  };
}

export function readQuery(query, enums = {}, { event = false } = {}) {
  const filters = {};
  for (const [name, values] of Object.entries(enums)) {
    const value = query[name];
    if (value == null || value === '') continue;
    if (!values.includes(value)) {
      throw new ApiError(400, 'Hay un filtro inválido.', { [name]: 'Selecciona un valor válido.' });
    }
    filters[name] = value;
  }
  if (query.q != null) {
    if (typeof query.q !== 'string' || query.q.length > 160) {
      throw new ApiError(400, 'El texto de búsqueda debe tener hasta 160 caracteres.');
    }
    filters.q = query.q.trim();
  }
  if (event && query.event_id != null && query.event_id !== '') {
    filters.event_id = requireId(query.event_id, 'event_id');
  }
  return filters;
}
