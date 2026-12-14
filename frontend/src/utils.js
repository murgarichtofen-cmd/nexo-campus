export const categories = ['Conferencia', 'Taller', 'Seminario', 'Congreso', 'Feria']
export const modalities = ['Presencial', 'Virtual', 'Híbrida']
export const eventStatuses = ['Programado', 'En curso', 'Finalizado', 'Cancelado']

export function searchKey(value = '') {
  return String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function formatDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!value) return 'Fecha pendiente'
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? 'Fecha pendiente' : new Intl.DateTimeFormat('es-PE', options).format(date)
}

export function todayIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())
}

export function availableSlots(capacity, registered) {
  return Math.max(0, Number(capacity || 0) - Number(registered || 0))
}

export function isEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())
}

export function filterEvents(events, { q = '', category = '', modality = '', status = '' } = {}) {
  const query = searchKey(q)
  return events.filter(event =>
    (!category || event.category === category) &&
    (!modality || event.modality === modality) &&
    (!status || event.status === status) &&
    searchKey([event.title, event.organizer, event.location, event.description].filter(Boolean).join(' ')).includes(query)
  )
}

export const eventImage = event => event.image || '/images/innovation.webp'

export function useImageFallback(event) {
  const image = event.currentTarget
  if (image.dataset.fallback) return
  image.dataset.fallback = 'true'
  image.src = '/images/innovation.webp'
}

