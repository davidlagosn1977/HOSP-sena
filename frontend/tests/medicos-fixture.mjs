// Manual UI smoke test: node tests/medicos-fixture.mjs (from frontend/).
// Open /medicos?prueba=vacio, sin-especialidades, error-catalogo or reintentar
// to inspect edge cases. This server intercepts /api requests; no real database.
import { createServer } from 'vite'
import { setTimeout as delay } from 'node:timers/promises'

const catalog = [{ idEspecialidad: 1, nombre: 'Cardiología', estado: 'Activo' }, { idEspecialidad: 2, nombre: 'Pediatría', estado: 'Activo' }]
const rows = Array.from({ length: 13 }, (_, i) => ({
  idMedico: i + 1, tipoDocumento: 'CC', numeroDocumento: 'QA' + (i + 1),
  nombres: 'Médico', apellidos: 'Ensayo ' + (i + 1), telefono: '', email: null,
  estado: i % 3 === 0 ? 'Inactivo' : 'Activo', idEspecialidad: i % 2 + 1,
}))
let failListOnce = true
async function mock(req, res, next) {
  const path = req.url.split('?')[0]
  if (!path.startsWith('/api/')) return next()
  const send = (status, data, message = 'Correcto') => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ success: status < 400, data, message }))
  }
  await delay(150)
  if (res.destroyed) return
  const scenario = new URL(req.headers.referer || '/', 'http://127.0.0.1').searchParams.get('prueba')
  if (req.method === 'GET' && path === '/api/especialidades' && scenario === 'error-catalogo') return send(503, null, 'Catálogo no disponible en esta prueba')
  if (req.method === 'GET' && path === '/api/especialidades' && scenario === 'sin-especialidades') return send(200, [])
  if (req.method === 'GET' && path === '/api/especialidades') return send(200, catalog)
  if (req.method === 'GET' && path === '/api/pacientes') return send(200, [{ idPaciente: 1, nombres: 'Paciente', apellidos: 'Ficticio', documento: 'QA1', tipoDocumento: 'CC', estado: 'Activo' }])
  if (!/^\/api\/medicos(?:\/\d+)?$/.test(path)) return send(404, null, 'Ruta no disponible en pruebas')
  const id = Number(path.split('/')[3])
  const row = rows.find(item => item.idMedico === id)
  if (req.method === 'GET' && !id && scenario === 'vacio') return send(200, [])
  if (req.method === 'GET' && !id && scenario === 'reintentar' && failListOnce) { failListOnce = false; return send(503, null, 'Error simulado de listado') }
  if (id && !row) return send(404, null, 'Médico no encontrado')
  if (req.method === 'GET') return send(200, id ? row : rows)
  if (req.method === 'DELETE') { row.estado = 'Inactivo'; return send(200, null) }
  let raw = ''
  for await (const chunk of req) raw += chunk
  const body = JSON.parse(raw)
  if (rows.some(m => m.idMedico !== id && m.numeroDocumento === body.numeroDocumento && m.tipoDocumento === body.tipoDocumento)) return send(409, null, 'Ya existe un médico con ese tipo y número de documento')
  if (!catalog.some(e => e.idEspecialidad === body.idEspecialidad)) return send(400, null, 'La especialidad debe existir y estar activa')
  if (req.method === 'PUT') { Object.assign(row, body); return send(200, null) }
  if (req.method === 'POST') { const nextId = rows.length + 1; rows.push({ ...body, idMedico: nextId }); return send(201, nextId) }
  return send(405, null)
}
const server = await createServer({
  cacheDir: 'node_modules/.vite-medicos-qa',
  server: { host: '127.0.0.1', port: 5186, strictPort: true, open: false },
  plugins: [{ name: 'medicos-test-only', configureServer(vite) { vite.middlewares.use(mock) } }],
})
await server.listen()
server.printUrls()
