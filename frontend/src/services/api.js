import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || '/api',
  timeout: 12000,
})

api.interceptors.response.use(
  response => response.data?.data,
  error => {
    const body = error.response?.data
    const message = body?.message || (error.response
      ? 'Ocurrió un error al procesar la solicitud.'
      : 'No se pudo conectar con el servidor. Revisa la conexión e inténtalo de nuevo.')
    return Promise.reject(Object.assign(new Error(message), {
      status: error.response?.status,
      errors: body?.errors,
      response: error.response,
      code: error.code,
      cause: error,
    }))
  },
)

