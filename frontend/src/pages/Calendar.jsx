import { useState } from 'react'
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, ErrorState, LoadingSpinner } from '../components/common.jsx'
import { useResource } from '../hooks.js'
import { eventService } from '../services/index.js'
import { formatDate, todayIso } from '../utils.js'

const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const request = signal => eventService.list({}, signal)

export default function Calendar() {
  const today = todayIso()
  const [month, setMonth] = useState(() => new Date(`${today.slice(0, 7)}-01T12:00:00`))
  const [selected, setSelected] = useState(null)
  const { data = [], loading, error, reload } = useResource(request)
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
  const cellsBefore = (month.getDay() + 6) % 7
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((cellsBefore + days) / 7) * 7
  const monthEvents = data.filter(event => event.date.startsWith(prefix))
  const byDay = Map.groupBy(monthEvents, event => event.date)
  const shownEvents = selected ? (byDay.get(selected) || []) : monthEvents

  function move(delta) { setMonth(new Date(year, monthIndex + delta, 1, 12)); setSelected(null) }
  function reset() { setMonth(new Date(`${today.slice(0, 7)}-01T12:00:00`)); setSelected(null) }

  return <>
    <header className="page-heading"><div><h1>Calendario académico</h1><p>Consulta las actividades por mes y abre el detalle de cada evento.</p></div>
      <Button to="/eventos" variant="secondary"><Compass size={18} /> Explorar eventos</Button>
    </header>
    {loading ? <LoadingSpinner /> : error ? <ErrorState error={error} onRetry={reload} /> : <>
      <section className="calendar-panel" aria-label="Calendario mensual">
        <header className="calendar-header"><h2 aria-live="polite">{formatDate(`${prefix}-01`, { month: 'long', year: 'numeric' })}</h2>
          <div className="ui-actions"><Button variant="secondary" onClick={reset}>Hoy</Button>
            <Button variant="secondary" aria-label="Mes anterior" onClick={() => move(-1)}><ChevronLeft size={19} /></Button>
            <Button variant="secondary" aria-label="Mes siguiente" onClick={() => move(1)}><ChevronRight size={19} /></Button>
          </div>
        </header>
        <div className="calendar-grid">
          {weekdays.map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
          {Array.from({ length: cellCount }, (_, index) => {
            const day = index - cellsBefore + 1
            if (day < 1 || day > days) return <div className="calendar-cell calendar-cell--blank" key={index} />
            const iso = `${prefix}-${String(day).padStart(2, '0')}`
            const events = byDay.get(iso) || []
            return <div className={`calendar-cell ${iso === selected ? 'is-selected' : ''}`} key={index}>
              <button onClick={() => setSelected(iso === selected ? null : iso)} aria-pressed={iso === selected}
                aria-label={`${formatDate(iso)}${events.length ? `, ${events.length} actividades` : ''}`} aria-current={iso === today ? 'date' : undefined}>{day}</button>
              {events.slice(0, 2).map(event => <Link to={`/eventos/${event.id}`} title={event.title} key={event.id}>{event.title}</Link>)}
              {events.length > 2 && <small>+{events.length - 2}</small>}
            </div>
          })}
        </div>
      </section>
      <section className="dash-panel calendar-agenda"><header><div><h2>{selected ? formatDate(selected) : 'Actividades del mes'}</h2></div></header>
        {shownEvents.length ? <ul className="schedule-list">{shownEvents.map(event => <li key={event.id}><Link to={`/eventos/${event.id}`}>
          <span className="date-tile"><b>{event.date.slice(-2)}</b><small>{event.time}</small></span><span className="schedule-title"><strong>{event.title}</strong><small>{event.location}</small></span>
        </Link></li>)}</ul> : <EmptyState title="No hay actividades en este periodo" />}
      </section>
    </>}
  </>
}

