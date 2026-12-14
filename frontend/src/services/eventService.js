import { api } from './api.js'

export const eventService = {
  list: (params, signal) => api.get('/events', { params, signal }),
  get: (id, signal) => api.get(`/events/${id}`, { signal }),
  create: payload => api.post('/events', payload),
  update: (id, payload) => api.put(`/events/${id}`, payload),
  remove: id => api.delete(`/events/${id}`),
  participants: (id, signal) => api.get(`/events/${id}/participants`, { signal }),
}

