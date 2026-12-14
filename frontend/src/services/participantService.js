import { api } from './api.js'

export const participantService = {
  list: (params, signal) => api.get('/participants', { params, signal }),
  get: (id, signal) => api.get(`/participants/${id}`, { signal }),
  create: payload => api.post('/participants', payload),
  update: (id, payload) => api.put(`/participants/${id}`, payload),
  remove: id => api.delete(`/participants/${id}`),
}

