// Errores esperados de validación, consulta y reglas de negocio.
export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function handleError(error, _request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof ApiError) {
    const { status, message, errors } = error;
    return response.status(status).json(errors ? { message, errors } : { message });
  }

  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: 'El cuerpo de la solicitud debe ser JSON válido.' });
  }

  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'La solicitud excede el tamaño permitido.' });
  }

  if (error instanceof URIError) {
    return response.status(400).json({ message: 'La ruta contiene un parámetro inválido.' });
  }

  if (error.errcode === 5) {
    response.set('Retry-After', '1');
    return response.status(503).json({ message: 'La base de datos está ocupada. Vuelve a intentarlo.' });
  }

  console.error('Error de API:', error.code ?? error.name);
  return response.status(500).json({ message: 'Ocurrió un error inesperado. Vuelve a intentarlo.' });
}
