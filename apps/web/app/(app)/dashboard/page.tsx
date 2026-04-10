import { createClient } from '../../lib/supabaseClient'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: events } = await supabase
    .from('events')
    .select('id, title, description, location, event_date, creator_id')
    .order('event_date', { ascending: true })

  const now = new Date().toISOString()
  const upcoming = events?.filter(e => e.event_date >= now) ?? []
  const past = events?.filter(e => e.event_date < now) ?? []

  return (
    <div>
      <h2 className="text-4xl font-black tracking-tight text-outlined text-text mb-8">
        UPCOMING <span className="text-accent">EVENTS</span>
      </h2>

      {upcoming.length === 0 && (
        <p className="text-text-muted">No upcoming events. Check back soon.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {upcoming.map(event => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>

      {past.length > 0 && (
        <>
          <h3 className="text-2xl font-bold text-text-muted mt-12 mb-4">Past Events</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-60">
            {past.map(event => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function EventCard({ event }: {
  event: {
    id: string
    title: string
    description: string | null
    location: string | null
    event_date: string
  }
}) {
  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <Link href={`/events/${event.id}`}>
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent transition-colors group cursor-pointer h-full flex flex-col">
        <div className="w-8 h-1 bg-accent rounded-full mb-4" />
        <h3 className="text-lg font-bold text-text group-hover:text-accent transition-colors line-clamp-2 mb-2">
          {event.title}
        </h3>
        {event.description && (
          <p className="text-text-muted text-sm line-clamp-2 mb-4 flex-1">
            {event.description}
          </p>
        )}
        <div className="mt-auto space-y-1">
          <p className="text-xs text-accent font-medium">{formatted}</p>
          {event.location && (
            <p className="text-xs text-text-muted">📍 {event.location}</p>
          )}
        </div>
      </div>
    </Link>
  )
}
