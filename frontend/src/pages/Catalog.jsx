import { useCallback, useState } from 'react'
import { CalendarDays, LayoutGrid, List } from 'lucide-react'
import { Button, EmptyState, ErrorState, Pagination, SearchBar, Select, Skeleton } from '../components/common.jsx'
import { EventCard } from '../components/event-card.jsx'
import { useDebounced, useResource } from '../hooks.js'
import { eventService } from '../services/index.js'
import { categories, eventStatuses, filterEvents, modalities } from '../utils.js'

const initialFilters = { q: '', category: '', modality: '', status: '', sort: 'soonest' }

export default function Catalog() {
  const [filters, setFilters] = useState(initialFilters)
  const [view, setView] = useState('grid')
  const [page, setPage] = useState(1)
  const query = useDebounced(filters.q)
  const { category, modality, status, sort } = filters
  const request = useCallback(signal => eventService.list({ category, modality, status }, signal), [category, modality, status])
  const { data = [], loading, error, reload } = useResource(request)
  const matches = filterEvents(data, { q: query, category, modality, status }).sort((first, second) => {
    if (sort === 'name') return first.title.localeCompare(second.title, 'es')
    const ordered = `${first.date}${first.time}`.localeCompare(`${second.date}${second.time}`)
    return sort === 'latest' ? -ordered : ordered
  })
  const pageSize = 9
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize))
  const actualPage = Math.min(page, totalPages)
  const filtered = Object.keys(initialFilters).some(key => filters[key] !== initialFilters[key])

  function change(key, value) {
    setFilters(previous => ({ ...previous, [key]: value }))
    setPage(1)
  }

  function reset() { setFilters(initialFilters); setPage(1) }

  return <>
    <header className="page-heading"><div><h1>Explorar eventos</h1><p>Encuentra conferencias, talleres y actividades de tu campus.</p></div>
      <Button to="/calendario" variant="secondary"><CalendarDays size={18} /> Ver calendario</Button>
    </header>
    <section className="catalog-toolbar" aria-label="Filtros del catálogo">
      <SearchBar value={filters.q} onChange={value => change('q', value)} />
      <Select label="Categoría" options={categories} value={category} onChange={event => change('category', event.target.value)}><option value="">Todas</option></Select>
      <Select label="Modalidad" options={modalities} value={modality} onChange={event => change('modality', event.target.value)}><option value="">Todas</option></Select>
      <Select label="Estado" options={eventStatuses} value={status} onChange={event => change('status', event.target.value)}><option value="">Todos</option></Select>
      <Select label="Orden" value={sort} onChange={event => change('sort', event.target.value)}><option value="soonest">Fecha ascendente</option><option value="latest">Fecha descendente</option><option value="name">Nombre A–Z</option></Select>
    </section>
    <div className="catalog-result"><span aria-live="polite">{loading ? 'Cargando eventos…' : error ? '' : `${matches.length} ${matches.length === 1 ? 'evento' : 'eventos'}`}</span>
      <div className="catalog-actions">{filtered && <button className="text-button" onClick={reset}>Limpiar filtros</button>}
        <div className="view-switch" role="group" aria-label="Vista">
          <button aria-label="Cuadrícula" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={18} /></button>
          <button aria-label="Lista" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={20} /></button>
        </div>
      </div>
    </div>
    {loading ? <Skeleton /> : error ? <ErrorState error={error} onRetry={reload} /> : matches.length ? <>
      <div className={`event-grid event-grid--${view}`}>{matches.slice((actualPage - 1) * pageSize, actualPage * pageSize).map(event => <EventCard key={event.id} event={event} />)}</div>
      <Pagination page={actualPage} totalPages={totalPages} onChange={setPage} />
    </> : <EmptyState title="No se encontraron eventos" description="Prueba otra búsqueda o cambia los filtros." action={filtered && <Button onClick={reset}>Limpiar filtros</Button>} />}
  </>
}

