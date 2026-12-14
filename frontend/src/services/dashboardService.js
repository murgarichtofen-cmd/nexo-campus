import { api } from './api.js'

export const dashboardService = {
  stats: signal => api.get('/dashboard/stats', { signal }),
}

