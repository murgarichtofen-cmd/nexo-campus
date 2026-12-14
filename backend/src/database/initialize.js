import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './database.js';
import { seedDemo } from './seed.js';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const defaultPath = fileURLToPath(new URL('../../data/nexocampus.sqlite', import.meta.url));
const db = openDatabase(process.env.DB_PATH || defaultPath);
try {
  console.log('Esquema SQLite verificado.');
  if (process.argv.includes('--seed')) {
    console.log(seedDemo(db) ? 'Datos demostrativos cargados.' : 'La carga demostrativa ya fue aplicada.');
  }
} finally {
  db.close();
}
