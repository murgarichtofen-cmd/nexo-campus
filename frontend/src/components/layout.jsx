import { useEffect, useState } from 'react'
import { BookOpen, CalendarDays, CalendarRange, ChevronRight, Compass, LayoutDashboard, Menu, PanelTop, TicketCheck, UsersRound, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { formatDate, todayIso } from '../utils.js'

const groups = [
  { title: 'ESPACIO ACADÉMICO', links: [
    { to: '/', label: 'Resumen', icon: LayoutDashboard },
    { to: '/eventos', label: 'Explorar eventos', icon: Compass },
    { to: '/calendario', label: 'Calendario', icon: CalendarDays },
  ] },
  { title: 'ADMINISTRACIÓN', links: [
    { to: '/gestion/eventos', label: 'Gestión de eventos', icon: PanelTop },
    { to: '/participantes', label: 'Participantes', icon: UsersRound },
    { to: '/inscripciones', label: 'Inscripciones', icon: TicketCheck },
  ] },
]

function Brand() {
  return <Link className="brand" to="/" aria-label="NEXO Campus, inicio">
    <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
    <span>NEXO<span> Campus</span><small>AGENDA ACADÉMICA</small></span>
  </Link>
}

function Navigation({ onNavigate }) {
  return <nav className="sidebar-links" aria-label="Navegación principal">
    {groups.map(group => <div className="sidebar-group" key={group.title}>
      <p>{group.title}</p>
      {group.links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}>
        <Icon size={19} strokeWidth={1.85} aria-hidden="true" /><span>{label}</span>
      </NavLink>)}
    </div>)}
  </nav>
}

export function Sidebar() {
  return <aside className="sidebar">
    <Brand />
    <Navigation />
    <div className="sidebar-footer"><BookOpen size={17} aria-hidden="true" /><span>Entorno académico<small>Datos de demostración</small></span></div>
  </aside>
}

export function MobileNavigation() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    function closeOnEscape(event) { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])
  return <div className="mobile-header">
    <Brand />
    <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
      {open ? <X size={22} /> : <Menu size={22} />}
    </button>
    {open && <div id="mobile-menu" className="mobile-menu"><Navigation onNavigate={() => setOpen(false)} /></div>}
  </div>
}

export function Breadcrumb({ pathname }) {
  const link = groups.flatMap(group => group.links).find(({ to }) => to === pathname)
  return <nav className="crumb" aria-label="Ruta de navegación"><Link to="/">Campus</Link><ChevronRight size={14} aria-hidden="true" />
    {pathname.startsWith('/eventos/') ? <><Link to="/eventos">Explorar eventos</Link><ChevronRight size={14} aria-hidden="true" /><span>Detalle</span></> : <span>{link?.label || 'Página'}</span>}
  </nav>
}

export function Header({ pathname }) {
  const date = formatDate(todayIso(), { weekday: 'long', day: 'numeric', month: 'long' })
  return <header className="topbar">
    <Breadcrumb pathname={pathname} />
    <span className="topbar-date"><CalendarRange size={17} aria-hidden="true" /> {date}</span>
  </header>
}

export function CampusLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <Sidebar />
      <div className="workspace">
        <MobileNavigation key={pathname} />
        <Header pathname={pathname} />
        <main className="content-shell" id="main-content"><Outlet /></main>
        <footer className="workspace-footer"><span>NEXO Campus</span><span>Proyecto académico · Datos de demostración</span></footer>
      </div>
    </>
  )
}

