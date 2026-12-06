import { useNavigate } from 'react-router-dom'
import SelectorVistas from '../common/SelectorVistas.jsx'

const rutas = { Médicos: '/medicos', Especialidades: '/medicos/especialidades' }

export default function VistasMedicos({ activa }) {
  const navegar = useNavigate()
  return <SelectorVistas etiqueta="Vistas de médicos" opciones={Object.keys(rutas)} activa={activa}
    seleccionar={opcion => { if (opcion !== activa) navegar(rutas[opcion]) }} />
}
