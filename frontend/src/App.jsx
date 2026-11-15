import { BrowserRouter, Routes, Route } from 'react-router-dom'
import PacientesPage from './pages/PacientesPage.jsx'
import MedicosPage from './pages/MedicosPage.jsx'
import AgendarCitaPage from './pages/AgendarCitaPage.jsx'
import CitasPage from './pages/CitasPage.jsx'
import AppLayout from './components/layout/AppLayout.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/citas" element={<AppLayout><CitasPage /></AppLayout>} />
        <Route path="/citas/agendar" element={<AppLayout><AgendarCitaPage /></AppLayout>} />
        <Route path="/medicos" element={<AppLayout><MedicosPage /></AppLayout>} />
        <Route
          path="/pacientes"
          element={
            <AppLayout>
              <PacientesPage />
            </AppLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
