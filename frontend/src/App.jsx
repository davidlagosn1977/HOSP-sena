import { BrowserRouter, Routes, Route } from 'react-router-dom'
import PacientesPage from './pages/PacientesPage.jsx'
import AppLayout from './components/layout/AppLayout.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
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