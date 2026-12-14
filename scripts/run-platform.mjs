import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createConnection } from 'node:net'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
if (existsSync('.env')) process.loadEnvFile('.env')
const e2e = process.argv.includes('--e2e')
const stop = process.argv.includes('--stop')
const lock = '.platform.pid'
const children = []
let control
let shutdownStarted = false
let token

function finish(code) {
  if (shutdownStarted) return
  shutdownStarted = true
  for (const child of children) child.kill()
  control?.close()
  if (token && existsSync(lock) && JSON.parse(readFileSync(lock, 'utf8')).token === token) rmSync(lock)
  process.exitCode = code
}

function launch(entry, args, overrides) {
  const child = spawn(process.execPath, [entry, ...args], { stdio: 'inherit', env: { ...process.env, ...overrides } })
  children.push(child)
  child.on('error', error => { console.error(error.message); finish(1) })
  return child
}

function usesPort(port) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('error', error => { if (error.code === 'ECONNREFUSED') resolve(false); else reject(error) })
  })
}

async function ready(url, child) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null || shutdownStarted) break
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(500) })).ok) return
    } catch (error) {
      if (!['TypeError', 'TimeoutError'].includes(error.name)) throw error
    }
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  throw new Error(`El servicio no respondió en ${url}.`)
}

async function requestStop() {
  if (!existsSync(lock)) { console.log('No hay una plataforma iniciada por el lanzador.'); return }
  const { token: savedToken, port } = JSON.parse(readFileSync(lock, 'utf8'))
  const response = await fetch(`http://127.0.0.1:${port}/detener`, {
    method: 'POST', headers: { Authorization: `Bearer ${savedToken}` }, signal: AbortSignal.timeout(1200),
  })
  if (!response.ok) throw new Error('No se pudo verificar el proceso de NEXO Campus.')
  console.log('Plataforma detenida.')
}

async function prepareControl() {
  if (existsSync(lock)) {
    const prior = JSON.parse(readFileSync(lock, 'utf8'))
    if (await usesPort(prior.port)) throw new Error('NEXO Campus ya está en ejecución.')
    rmSync(lock)
  }
  token = randomBytes(24).toString('hex')
  control = createServer((request, response) => {
    if (request.method !== 'POST' || request.url !== '/detener' || request.headers.authorization !== `Bearer ${token}`) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, { Connection: 'close' }).end('OK', () => finish(0))
  })
  await new Promise((resolve, reject) => {
    control.once('error', reject)
    control.listen(0, '127.0.0.1', resolve)
  })
  writeFileSync(lock, JSON.stringify({ token, port: control.address().port }), { flag: 'wx' })
}

async function start() {
  if (!existsSync('node_modules/vite/bin/vite.js')) throw new Error('Instala las dependencias con 01_Instalar_Dependencias.bat o npm ci.')
  const webPort = Number(e2e ? process.env.E2E_WEB_PORT || 4273 : process.env.WEB_PORT || 5173)
  const apiPort = Number(e2e ? process.env.E2E_API_PORT || 3101 : process.env.API_PORT || 3001)
  if (webPort === apiPort) throw new Error('La interfaz y la API requieren puertos distintos.')
  for (const port of [apiPort, webPort]) {
    if (await usesPort(port)) throw new Error(`El puerto ${port} está ocupado. Configura otro puerto o detén el proceso que lo usa.`)
  }
  if (!e2e) await prepareControl()

  const url = `http://127.0.0.1:${webPort}`
  const api = `http://127.0.0.1:${apiPort}`
  const overrides = { API_HOST: '127.0.0.1', API_PORT: String(apiPort), WEB_PORT: String(webPort),
    CORS_ORIGIN: e2e ? url : process.env.CORS_ORIGIN || url }
  if (e2e) Object.assign(overrides, { DB_PATH: ':memory:', DEMO_DATA: '1' })
  const server = launch('backend/src/server.js', [], overrides)
  const web = launch('node_modules/vite/bin/vite.js', ['--config', 'frontend/vite.config.js'], overrides)
  for (const child of [server, web]) child.once('exit', code => finish(code || 1))
  await ready(`${api}/api/health`, server)
  await ready(url, web)
  console.log(`NEXO Campus está disponible en ${url}`)
  if (e2e) {
    const localCache = fileURLToPath(new URL('../../../../work/cypress-cache/', import.meta.url))
    const cypressEnv = { ...overrides, CYPRESS_BASE_URL: url, CYPRESS_API_URL: api + '/api' }
    if (!process.env.CYPRESS_CACHE_FOLDER && existsSync(localCache)) cypressEnv.CYPRESS_CACHE_FOLDER = localCache
    const spec = process.env.CYPRESS_SPEC
    const args = ['run', ...(spec ? ['--spec', spec] : [])]
    const test = launch('node_modules/cypress/bin/cypress', args, cypressEnv)
    test.once('exit', code => finish(code ?? 1))
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => finish(0))
try {
  if (stop) await requestStop()
  else await start()
} catch (error) {
  console.error(error.message)
  finish(1)
}

