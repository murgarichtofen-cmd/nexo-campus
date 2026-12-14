import { useEffect, useId, useRef } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Button({ children, variant = 'primary', className = '', to, type = 'button', ...props }) {
  const classes = `ui-button ui-button--${variant} ${className}`
  return to
    ? <Link to={to} className={classes} {...props}>{children}</Link>
    : <button type={type} className={classes} {...props}>{children}</button>
}

export function Input({ label, error, id, ...props }) {
  const identifier = useId()
  const field = id || identifier
  return (
    <div className="form-field">
      <label htmlFor={field}>{label}</label>
      <input id={field} className="ui-input" aria-invalid={Boolean(error)} aria-describedby={error ? `${field}-error` : undefined} {...props} />
      {error && <span className="field-error" id={`${field}-error`}>{error}</span>}
    </div>
  )
}

export function Select({ label, options = [], id, children, ...props }) {
  const identifier = useId()
  const field = id || identifier
  return (
    <div className="form-field">
      <label htmlFor={field}>{label}</label>
      <select id={field} className="ui-input" {...props}>
        {children}
        {options.map(option => <option key={option} value={option}>{option}</option>)}
      </select>
    </div>
  )
}

export function SearchBar({ value, onChange, placeholder = 'Buscar eventos…', label = 'Buscar eventos' }) {
  return (
    <div className="search-box">
      <Search size={18} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
    </div>
  )
}

const categoryClasses = { Conferencia: 'moss', Taller: 'honey', Seminario: 'lilac', Congreso: 'sky', Feria: 'rose' }

export function CategoryBadge({ category, children }) {
  const label = category || children
  return <span className={`category-badge tone-${categoryClasses[label] || 'moss'}`}>{label}</span>
}

export function StatusBadge({ status, children }) {
  const label = status || children
  const tone = ['Activa', 'Activo', 'Programado'].includes(label) ? 'moss'
    : ['Cancelado', 'Cancelada', 'Inactivo'].includes(label) ? 'rose'
      : label === 'En curso' ? 'honey' : 'sky'
  return <span className={`category-badge tone-${tone}`}>{label}</span>
}

export function StatCard({ icon: Icon, label, value, caption, tone = 'moss' }) {
  return (
    <article className="stat-card">
      {Icon && <div className={`stat-icon tone-${tone}`}><Icon size={19} aria-hidden="true" /></div>}
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{caption}</small>
    </article>
  )
}

export function LoadingSpinner({ label = 'Cargando…' }) {
  return <div className="loading-state" role="status"><span className="spinner-border spinner-border-sm" aria-hidden="true" /> {label}</div>
}

export function Skeleton({ label = 'Cargando…' }) {
  return <div className="skeleton-block" role="status"><span className="visually-hidden">{label}</span></div>
}

export function EmptyState({ title = 'Sin resultados', description, action }) {
  return <div className="feedback-state"><Inbox aria-hidden="true" /><h2>{title}</h2>{description && <p>{description}</p>}{action}</div>
}

export function ErrorState({ error, onRetry, title = 'No se pudieron cargar los datos' }) {
  return <div className="feedback-state" role="alert"><AlertCircle aria-hidden="true" /><h2>{title}</h2>
    {error && <p>{error.message || error}</p>}{onRetry && <Button variant="secondary" onClick={onRetry}>Reintentar</Button>}
  </div>
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages < 2) return null
  return <nav className="pagination-bar" aria-label="Paginación">
    <Button variant="secondary" aria-label="Página anterior" disabled={page === 1} onClick={() => onChange(page - 1)}><ChevronLeft size={17} /></Button>
    <span>Página {page} de {totalPages}</span>
    <Button variant="secondary" aria-label="Página siguiente" disabled={page === totalPages} onClick={() => onChange(page + 1)}><ChevronRight size={17} /></Button>
  </nav>
}

export function Modal({ open = true, title, onClose, children }) {
  const dialog = useRef(null)
  const label = useId()
  useEffect(() => {
    const element = dialog.current
    if (open) element.showModal()
    else if (element.open) element.close()
    return () => { if (element.open) element.close() }
  }, [open])
  return <dialog className="ui-modal" ref={dialog} aria-labelledby={label} onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="ui-modal-heading"><h2 id={label}>{title}</h2><Button variant="secondary" aria-label="Cerrar" onClick={onClose}><X size={18} /></Button></div>
    {children}
  </dialog>
}

export function ConfirmDialog({ title = 'Confirmar eliminación', description, onConfirm, onClose, busy }) {
  return <Modal title={title} onClose={onClose}><p>{description}</p><div className="ui-actions">
    <Button variant="secondary" onClick={onClose} disabled={busy}>Cancelar</Button>
    <Button variant="danger" onClick={onConfirm} disabled={busy}>Eliminar</Button>
  </div></Modal>
}

export function Toast({ message, onClose }) {
  return <div className="ui-toast" role="status">{message}
    <button type="button" aria-label="Cerrar aviso" onClick={onClose}><X size={18} /></button>
  </div>
}

