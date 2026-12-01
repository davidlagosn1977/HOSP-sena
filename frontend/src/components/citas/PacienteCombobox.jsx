import { useEffect, useId, useRef, useState } from 'react'
import './PacienteCombobox.css'

const normalizar = valor => String(valor ?? '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const nombreCompleto = paciente => `${paciente.nombres} ${paciente.apellidos}`
const etiqueta = paciente => `${nombreCompleto(paciente)} · ${paciente.tipoDocumento} ${paciente.documento}`

export default function PacienteCombobox({ pacientes, value, onChange, etiquetaCampo = 'Paciente', vacio = 'Sin pacientes activos' }) {
  const id = useId()
  const lista = useRef(null)
  const [consulta, setConsulta] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [indice, setIndice] = useState(-1)
  const seleccionado = pacientes.find(p => String(p.idPaciente) === value)
  const texto = consulta ?? (seleccionado ? etiqueta(seleccionado) : '')
  const terminos = normalizar(consulta).split(/\s+/).filter(Boolean)
  const resultados = pacientes.filter(paciente => {
    const campos = [nombreCompleto(paciente), paciente.documento, paciente.email, paciente.telefono].map(normalizar)
    return terminos.every(termino => campos.some(campo => campo.includes(termino)))
  })
  const activo = abierto ? resultados[indice] : null

  useEffect(() => {
    if (activo) lista.current?.children[indice]?.scrollIntoView({ block: 'nearest' })
  }, [activo, indice])

  function abrir() {
    if (!abierto) {
      setAbierto(true)
      setIndice(-1)
    }
  }

  function elegir(paciente) {
    const nuevoId = String(paciente.idPaciente)
    if (nuevoId !== value) onChange(nuevoId)
    setConsulta(null)
    setAbierto(false)
    setIndice(-1)
  }

  function teclado(event) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setAbierto(true)
      const ultimo = resultados.length - 1
      if (!abierto || indice < 0) setIndice(event.key === 'ArrowDown' ? Math.min(0, ultimo) : ultimo)
      else setIndice(event.key === 'ArrowDown' ? Math.min(indice + 1, ultimo) : Math.max(indice - 1, 0))
    } else if (event.key === 'Enter' && abierto) {
      event.preventDefault()
      if (activo) elegir(activo)
    } else if (event.key === 'Escape' && abierto) {
      event.preventDefault()
      event.stopPropagation()
      setAbierto(false)
      setIndice(-1)
    }
  }

  return <div className="field cita-paciente-combo" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setAbierto(false)
      setIndice(-1)
    }
  }}>
    <label htmlFor={id}>{etiquetaCampo}</label>
    <input id={id} type="text" role="combobox" required autoComplete="off" spellCheck={false}
      value={texto} placeholder={pacientes.length ? 'Buscar paciente…' : vacio}
      aria-autocomplete="list" aria-expanded={abierto} aria-controls={abierto ? `${id}-lista` : undefined}
      aria-activedescendant={activo ? `${id}-paciente-${activo.idPaciente}` : undefined}
      aria-describedby={`${id}-ayuda`} onFocus={abrir} onClick={abrir} onKeyDown={teclado}
      onChange={event => {
        setConsulta(event.target.value)
        setIndice(-1)
        setAbierto(true)
        // Editar el texto invalida el ID y su horario hasta elegir una opción válida.
        if (value) onChange('')
      }} />
    <span id={`${id}-ayuda`} className="sr-only">Busca por nombre, documento, correo o celular. Selecciona un paciente de la lista.</span>
    {abierto && <div className="cita-paciente-desplegable">
      <ul id={`${id}-lista`} ref={lista} role="listbox" aria-label="Pacientes disponibles">
        {resultados.map((paciente, posicion) => <li key={paciente.idPaciente}
          id={`${id}-paciente-${paciente.idPaciente}`} role="option"
          aria-selected={String(paciente.idPaciente) === value} data-activo={posicion === indice}
          onMouseDown={event => { if (event.button === 0) event.preventDefault() }}
          onClick={() => elegir(paciente)}>
          <span>{nombreCompleto(paciente)}</span>
          <small>{paciente.tipoDocumento} {paciente.documento}</small>
        </li>)}
      </ul>
      {!resultados.length && <p>{pacientes.length ? 'No se encontraron pacientes.' : vacio}</p>}
    </div>}
    <span role="status" className="sr-only">{abierto && (resultados.length
      ? `${resultados.length} ${resultados.length === 1 ? 'paciente encontrado' : 'pacientes encontrados'}.`
      : 'No se encontraron pacientes.')}</span>
  </div>
}
