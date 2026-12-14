import express from 'express';
import { apiRoutes } from './routes/api.js';
import { ApiError, handleError } from './middleware/errors.js';

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

export function createApp({ db, origins = defaultOrigins }) {
  const app = express();
  const allowedOrigins = new Set(origins);
  app.disable('x-powered-by');

  // Permite clientes locales configurados y mantiene la API de mismo origen.
  app.use('/api', (req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.vary('Origin');
    const origin = req.get('Origin');
    if (origin && !allowedOrigins.has(origin)) {
      return next(new ApiError(403, 'El origen de la solicitud no está autorizado.'));
    }
    if (origin) {
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
    }
    return req.method === 'OPTIONS' ? res.sendStatus(204) : next();
  });

  app.use('/api', express.json({ limit: '32kb' }), apiRoutes(db));
  app.use((_req, _res, next) => next(new ApiError(404, 'No se encontró la ruta solicitada.')));
  app.use(handleError);
  return app;
}
