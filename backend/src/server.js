import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './database/database.js';
import { seedDemo } from './database/seed.js';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const frontendBuild = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
const hasBuild = existsSync(new URL('../../frontend/dist/index.html', import.meta.url));
if (process.env.SERVE_FRONTEND === '1' && !hasBuild) {
  throw new Error('Compila el frontend con npm run build antes de iniciar el modo integrado.');
}
const frontendDirectory = process.env.SERVE_FRONTEND !== '0' && hasBuild ? frontendBuild : undefined;

const defaultPath = fileURLToPath(new URL('../data/nexocampus.sqlite', import.meta.url));
const db = openDatabase(process.env.DB_PATH || defaultPath);
if (process.env.DEMO_DATA !== '0') seedDemo(db);

const origins = process.env.CORS_ORIGIN?.split(',').map((value) => value.trim()).filter(Boolean);
const port = Number(process.env.API_PORT || process.env.PORT || 3001);
const host = process.env.API_HOST || process.env.HOST || '127.0.0.1';
const displayHost = host.includes(':') ? `[${host}]` : host;
const baseUrl = new URL(`http://${displayHost}:${port}`).origin;
const frontendOrigins = frontendDirectory ? [baseUrl] : [];
if (frontendDirectory && ['127.0.0.1', '::1'].includes(host)) {
  frontendOrigins.push(new URL(`http://localhost:${port}`).origin);
}
const app = createApp({ db, origins, frontendDirectory, frontendOrigins });
const server = app.listen(port, host, () => {
  console.log(`API NEXO Campus disponible en ${baseUrl}/api/health`);
  if (frontendDirectory) console.log(`NEXO Campus disponible en ${baseUrl}`);
});

// Cierra primero el servidor para evitar que una solicitud use la conexión cerrada.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => db.close()));
}
server.on('error', (error) => {
  console.error(`La API no pudo escuchar en ${host}:${port}. ${error.code || error.message}`);
  db.close();
  process.exitCode = 1;
});
