import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import logoHosp from '../../assets/branding/logo-hosp.png'
import Notification from '../common/Notification.jsx'
import { cerrarSesion, consultarConfiguracion, consultarSesion, crearCuenta, iniciarSesion } from '../../services/authService.js'
import { eventosSesion } from '../../services/peticionApi.js'
import { seguirReloj } from '../../services/relojAgenda.js'
import { SesionContext } from './SesionContext.js'
import './Acceso.css'

function FormularioAcceso({ inicial, aviso, confirmar }) {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const ocupado = useRef(false)

  async function enviar(evento) {
    evento.preventDefault()
    if (ocupado.current) return
    const datos = Object.fromEntries(new FormData(evento.currentTarget))
    datos.usuario = datos.usuario.trim()
    if (!datos.usuario) {
      setError('Introduce un nombre de usuario.')
      return
    }
    if (inicial && datos.contrasena !== datos.confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }

    ocupado.current = true
    setEnviando(true)
    setError('')
    try {
      await confirmar(datos)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      ocupado.current = false
      setEnviando(false)
    }
  }

  return <form className="acceso-formulario" onSubmit={enviar}>
    <Notification type="success" message={aviso} />
    <Notification message={error} />
    {inicial && <label className="field">Clave de configuración
      <input type="password" name="claveConfiguracion" autoComplete="off" required disabled={enviando} />
    </label>}
    <label className="field">Usuario
      <input name="usuario" autoComplete="username" maxLength={80} required disabled={enviando} />
    </label>
    <label className="field">Contraseña
      <input type="password" name="contrasena" autoComplete={inicial ? 'new-password' : 'current-password'}
        minLength={inicial ? 15 : undefined} maxLength={inicial ? 256 : undefined}
        aria-describedby={inicial ? 'acceso-requisitos' : undefined} required disabled={enviando} />
      {inicial && <small id="acceso-requisitos">Usa entre 15 y 256 caracteres.</small>}
    </label>
    {inicial && <label className="field">Confirmar contraseña
      <input type="password" name="confirmacion" autoComplete="new-password" required disabled={enviando} />
    </label>}
    <button className="button button--primary" disabled={enviando} type="submit">
      {enviando ? 'Procesando…' : inicial ? 'Crear cuenta' : 'Iniciar sesión'}
    </button>
  </form>
}

export default function Acceso() {
  const [acceso, setAcceso] = useState(null)
  const [revision, setRevision] = useState(0)
  const sesion = acceso?.sesion

  useEffect(() => {
    const solicitud = new AbortController()
    async function cargar() {
      try {
        const sesion = await consultarSesion(solicitud.signal)
        if (!solicitud.signal.aborted) setAcceso({ sesion })
      } catch (fallo) {
        if (solicitud.signal.aborted) return
        try {
          if (fallo.status !== 401) throw fallo
          const configuracion = await consultarConfiguracion(solicitud.signal)
          if (!solicitud.signal.aborted) setAcceso({ configuracion })
        } catch (error) {
          if (!solicitud.signal.aborted) setAcceso({ error: error.message })
        }
      }
    }
    cargar()
    return () => solicitud.abort()
  }, [revision])

  useEffect(() => {
    if (!sesion) return
    function vencer() {
      setAcceso(null)
      setRevision(n => n + 1)
    }
    eventosSesion.addEventListener('sesion-vencida', vencer, { once: true })
    const detenerReloj = seguirReloj()
    return () => {
      eventosSesion.removeEventListener('sesion-vencida', vencer)
      detenerReloj()
    }
  }, [sesion])

  async function salir() {
    await cerrarSesion()
    setAcceso({ configuracion: { cuentaCreada: true } })
  }

  if (sesion) {
    return <SesionContext.Provider value={{ sesion, salir }}><Outlet /></SesionContext.Provider>
  }

  const inicial = acceso?.configuracion?.habilitada === true
  const sinClave = acceso?.configuracion?.cuentaCreada === false && !inicial
  const titulo = inicial ? 'Crear cuenta de Gerente' : sinClave ? 'Configuración inicial' : 'Iniciar sesión'

  function reintentar() {
    setAcceso(null)
    setRevision(n => n + 1)
  }

  async function confirmar({ usuario, contrasena, claveConfiguracion }) {
    if (inicial) {
      try {
        await crearCuenta({ usuario, contrasena, claveConfiguracion })
      } catch (error) {
        if (error.status !== 409) throw error
        setAcceso({ configuracion: { cuentaCreada: true } })
        return
      }
      setAcceso({ configuracion: { cuentaCreada: true }, aviso: 'Cuenta creada. Ya puedes iniciar sesión.' })
    } else {
      await iniciarSesion(usuario, contrasena)
      setAcceso({ sesion: await consultarSesion() })
    }
  }

  return <main className="hosp-ui acceso-pagina">
    <section className="acceso-tarjeta" aria-labelledby="acceso-titulo">
      <img src={logoHosp} alt="HOSP — Sistema hospitalario" />
      <h1 id="acceso-titulo">{titulo}</h1>
      {!acceso ? <p role="status">Comprobando acceso…</p> :
        acceso.error || sinClave ? <div className="acceso-estado">
          <Notification message={acceso.error || 'Habilita la clave de configuración en el servidor para crear la primera cuenta.'} />
          <button className="button button--secondary" onClick={reintentar}>Volver a comprobar</button>
        </div> :
          <FormularioAcceso key={titulo} inicial={inicial} aviso={acceso.aviso} confirmar={confirmar} />}
    </section>
  </main>
}
