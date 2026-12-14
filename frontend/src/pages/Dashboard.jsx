import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, CalendarRange, MapPin, Plus, TicketCheck, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, CategoryBadge, EmptyState, ErrorState, Skeleton, StatCard } from '../components/common.jsx'
import { useResource } from '../hooks.js'
import { dashboardService } from '../services/index.js'
import { eventImage, formatDate, useImageFallback } from '../utils.js'

function Featured({ event }) {
  return <section className="featured" aria-label="Evento destacado">
    <img src={eventImage(event)} alt="" className="featured-img" onError={useImageFallback} />
    <div className="featured-copy">
      <span className="featured-label"><span /> EVENTO DESTACADO</span>
      <h2>{event.title}</h2>
      <p className="featured-meta"><span><CalendarDays size={17} /> {formatDate(event.date, { day: 'numeric', month: 'long' })}</span><span><MapPin size={17} /> {event.location}</span></p>
      <Button to={`/eventos/${event.id}`} variant="lime">Ver evento <ArrowUpRight size={17} /></Button>
    </div>
    <span className="featured-category">{event.category}</span>
  </section>
}

function Schedule({ events }) {
  return <section className="dash-panel schedule">
    <header><div><h2>Próximas actividades</h2><p>Tu agenda académica en los próximos días.</p></div>
      <Link className="section-link" to="/calendario">Ver calendario <ArrowRight size={16} /></Link>
    </header>
    {events.length ? <ul className="schedule-list">
      {events.slice(0, 4).map(event => <li key={event.id}><Link to={`/eventos/${event.id}`}>
        <span className="date-tile"><b>{event.date.slice(-2)}</b><small>{formatDate(event.date, { month: 'short' }).replace('.', '')}</small></span>
        <span className="schedule-title"><strong>{event.title}</strong><small>{event.time} · {event.location}</small></span>
        <CategoryBadge category={event.category} /><ArrowUpRight className="schedule-arrow" size={17} aria-hidden="true" />
      </Link></li>)}
    </ul> : <EmptyState title="Sin actividades programadas" />}
  </section>
}

function Categories({ data }) {
  const max = Math.max(1, ...data.map(item => item.count))
  return <section className="dash-panel distribution">
    <header><div><h2>Eventos por categoría</h2><p>Distribución de la agenda académica.</p></div><ArrowDownRight size={19} aria-hidden="true" /></header>
    {data.length ? <ul>{data.map(({ category, count }, index) => <li key={category}>
      <div><span>{category}</span><b>{count}</b></div>
      <div className="bar-track" aria-hidden="true"><i className={`bar-${index % 5}`} style={{ width: `${100 * count / max}%` }} /></div>
    </li>)}</ul> : <EmptyState title="Sin categorías registradas" />}
  </section>
}

function RecentActivity({ items }) {
  return <section className="dash-panel recent">
    <header><div><h2>Actividad reciente</h2><p>Últimos movimientos en el campus.</p></div><Activity size={19} aria-hidden="true" /></header>
    {items.length ? <ul>{items.slice(0, 5).map(item => <li key={item.id}><span>{item.event_id ? <Link to={`/eventos/${item.event_id}`}>{item.title}</Link> : item.title}<small>{item.description}</small></span><time>{formatDate(item.date, { day: 'numeric', month: 'short' })}</time></li>)}</ul>
      : <EmptyState title="Sin actividad reciente" />}
  </section>
}

export default function Dashboard() {
  const { data, loading, error, reload } = useResource(dashboardService.stats)
  return <>
    <header className="page-heading"><div><h1>Panel académico</h1><p>Consulta y gestiona la actividad académica de tu campus.</p></div>
      <Button to="/gestion/eventos?new=1"><Plus size={19} /> Nuevo evento</Button>
    </header>
    {loading && <Skeleton label="Cargando panel académico…" />}
    {error && <ErrorState error={error} onRetry={reload} />}
    {data && <>
      {data.featured[0] ? <Featured event={data.featured[0]} /> : <EmptyState title="Aún no hay eventos destacados" action={<Button to="/gestion/eventos?new=1">Crear un evento</Button>} />}
      <section className="stats-grid" aria-label="Indicadores académicos">
        <StatCard icon={CalendarRange} label="Total de eventos" value={data.total_events} caption="En toda la agenda" />
        <StatCard icon={CalendarCheck} label="Próximos eventos" value={data.upcoming_events} caption="Por realizarse" tone="honey" />
        <StatCard icon={UsersRound} label="Participantes" value={data.total_participants} caption="Estudiantes y docentes" tone="sky" />
        <StatCard icon={TicketCheck} label="Inscripciones" value={data.total_registrations} caption="Inscripciones activas" tone="lilac" />
      </section>
      <div className="dashboard-grid"><Schedule events={data.upcoming} /><Categories data={data.categories} /></div>
      <RecentActivity items={data.activity} />
    </>}
  </>
}

