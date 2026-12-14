import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './database/database.js';
import { seedDemo } from './database/seed.js';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const defaultPath = fileURLToPath(new URL('../data/nexocampus.sqlite', import.meta.url));
const db = openDatabase(process.env.DB_PATH || defaultPath);
if (process.env.DEMO_DATA !== '0') seedDemo(db);

const origins = process.env.CORS_ORIGIN?.split(',').map((value) => value.trim()).filter(Boolean);
const port = Number(process.env.API_PORT || process.env.PORT || 3001);
const host = process.env.API_HOST || process.env.HOST || '127.0.0.1';
const app = createApp({ db, origins });
const server = app.listen(port, host, () => console.log(`API NEXO Campus disponible en http://${host}:${port}/api/health`));

// Cierra primero el servidor para evitar que una solicitud use la conexión cerrada.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => db.close()));
}
server.on('error', (error) => {
  console.error(`La API no pudo escuchar en ${host}:${port}. ${error.code || error.message}`);
  db.close();
  process.exitCode = 1;
});
