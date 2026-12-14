import { api } from './api.js'

export const registrationService = {
  list: (params, signal) => api.get('/registrations', { params, signal }),
  create: payload => api.post('/registrations', payload),
  remove: id => api.delete(`/registrations/${id}`),
}

