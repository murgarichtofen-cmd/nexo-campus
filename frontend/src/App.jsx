import { Route, Routes } from 'react-router-dom'
import { CampusLayout } from './components/layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Catalog from './pages/Catalog.jsx'
import Calendar from './pages/Calendar.jsx'
import EventDetail from './pages/EventDetail.jsx'
import { EventsAdmin, Participants, Registrations } from './pages/Management.jsx'
import { Button, EmptyState } from './components/common.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<CampusLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="eventos" element={<Catalog />} />
        <Route path="eventos/:id" element={<EventDetail />} />
        <Route path="calendario" element={<Calendar />} />
        <Route path="gestion/eventos" element={<EventsAdmin />} />
        <Route path="participantes" element={<Participants />} />
        <Route path="inscripciones" element={<Registrations />} />
        <Route path="*" element={<EmptyState title="Página no encontrada" description="La dirección solicitada no está disponible." action={<Button to="/">Volver al panel</Button>} />} />
      </Route>
    </Routes>
  )
}

