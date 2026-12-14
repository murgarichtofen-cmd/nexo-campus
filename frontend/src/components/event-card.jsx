import { ArrowUpRight, CalendarDays, MapPin, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { eventImage, formatDate, useImageFallback } from '../utils.js'
import { CategoryBadge, StatusBadge } from './common.jsx'

export function EventCard({ event }) {
  return (
    <article className="event-card">
      <Link to={`/eventos/${event.id}`} className="event-card-media" tabIndex={-1} aria-hidden="true">
        <img src={eventImage(event)} alt="" loading="lazy" onError={useImageFallback} />
        <CategoryBadge category={event.category} />
      </Link>
      <div className="event-card-content">
        <div className="event-card-date"><CalendarDays size={16} /> {formatDate(event.date, { day: 'numeric', month: 'long' })} · {event.time}</div>
        <h2><Link to={`/eventos/${event.id}`}>{event.title}<ArrowUpRight size={18} aria-hidden="true" /></Link></h2>
        <p className="event-card-organizer">{event.organizer}</p>
        <div className="event-card-place"><MapPin size={16} aria-hidden="true" /> {event.location} · {event.modality}</div>
        <div className="event-card-footer"><StatusBadge status={event.status} /><span><UsersRound size={16} aria-hidden="true" /> {event.available_slots} cupos</span></div>
      </div>
    </article>
  )
}

