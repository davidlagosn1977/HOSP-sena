import test from 'node:test'
import assert from 'node:assert/strict'
import { verificarMedico, registrarMedico } from '../src/services/medicoService.js'

const records = [
  { idMedico: 1, tipoDocumento: 'CC', numeroDocumento: '001', estado: 'Activo' },
  { idMedico: 2, tipoDocumento: 'CE', numeroDocumento: '001', estado: 'Inactivo' },
]
function response(data, status = 200, message = '') {
  return new Response(JSON.stringify({ success: status < 400, data, message }), { status })
}
test('coincidencia por tipo y número, incluidos inactivos, sin perder ceros', async t => {
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/api/medicos')
    assert.equal(options.method, 'GET')
    return response(records)
  })
  assert.equal((await verificarMedico('CC', '001')).idMedico, 1)
  assert.equal((await verificarMedico(' ce ', '001 ')).idMedico, 2)
  assert.equal(await verificarMedico('TI', '001'), null)
  assert.equal(await verificarMedico('CC', '1'), null)
})
test('error HTTP y respuesta inválida no equivalen a ausencia de coincidencia', async t => {
  t.mock.method(globalThis, 'fetch', async () => response(null, 503, 'Servicio no disponible'))
  await assert.rejects(verificarMedico('CC', '001'), /Servicio no disponible/)
  globalThis.fetch = async () => response({})
  await assert.rejects(verificarMedico('CC', '001'), /respuesta.*no válida/)
})
test('cancelación llega a fetch y no se convierte en coincidencia vacía', async t => {
  const controller = new AbortController()
  t.mock.method(globalThis, 'fetch', (path, { signal }) => new Promise((resolve, reject) => {
    assert.equal(signal, controller.signal)
    signal.addEventListener('abort', () => reject(signal.reason))
  }))
  const pending = verificarMedico('CC', '001', controller.signal)
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})
test('se mantiene el mensaje de conflicto 409 en el registro', async t => {
  t.mock.method(globalThis, 'fetch', async () => response(null, 409, 'Documento duplicado'))
  await assert.rejects(registrarMedico({}), /Documento duplicado/)
})
