import { useEffect } from 'react'
import { seguirReloj } from './services/relojAgenda.js'
import RelojCitas from './components/citas/RelojCitas.jsx'
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import InicioPage from './pages/InicioPage.jsx'
import ReportesPage from './pages/ReportesPage.jsx'
import PacientesPage from './pages/PacientesPage.jsx'
import EspecialidadesPage from './pages/EspecialidadesPage.jsx'
import MedicosPage from './pages/MedicosPage.jsx'
import AgendarCitaPage from './pages/AgendarCitaPage.jsx'
import RegistrarAtencionPage from './pages/RegistrarAtencionPage.jsx'
import CitasPage from './pages/CitasPage.jsx'
import HistoriaClinicaPage from './pages/HistoriaClinicaPage.jsx'
import RegistrarCorreccionPage from './pages/RegistrarCorreccionPage.jsx'
import AppLayout from './components/layout/AppLayout.jsx'

const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path="/" element={<AppLayout><RelojCitas><InicioPage /></RelojCitas></AppLayout>} />
    <Route path="/historias-clinicas/:idHistoria/registrar-correccion" element={<AppLayout><RegistrarCorreccionPage /></AppLayout>} />
    <Route path="/historias-clinicas" element={<AppLayout><HistoriaClinicaPage /></AppLayout>} />
    <Route path="/citas" element={<AppLayout><RelojCitas><CitasPage /></RelojCitas></AppLayout>} />
    <Route path="/citas/:idCita/registrar-atencion" element={<AppLayout><RelojCitas><RegistrarAtencionPage /></RelojCitas></AppLayout>} />
    <Route path="/citas/agendar" element={<AppLayout><RelojCitas><AgendarCitaPage /></RelojCitas></AppLayout>} />
    <Route path="/reportes" element={<AppLayout><ReportesPage /></AppLayout>} />
    <Route path="/medicos/especialidades" element={<AppLayout><EspecialidadesPage /></AppLayout>} />
    <Route path="/medicos" element={<AppLayout><MedicosPage /></AppLayout>} />
    <Route
      path="/pacientes"
      element={
        <AppLayout>
          <PacientesPage />
        </AppLayout>
      }
    />
  </>
))

export default function App() {
  useEffect(seguirReloj, [])
  return <RouterProvider router={router} />
}
