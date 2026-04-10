import { createClient } from '../../../lib/supabaseClient'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('*, users(email)')
    .eq('id', id)
    .single()

  if (!event) notFound()

  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text text-sm mb-6 inline-flex items-center gap-1 transition-colors">
        ← Back to Feed
      </Link>

      <div className="mt-4">
        <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
        <h1 className="text-5xl font-black tracking-tight text-outlined text-text leading-tight mb-4">
          {event.title}
        </h1>

        <div className="flex flex-wrap gap-3 mb-8">
          <span className="bg-surface border border-border rounded-full px-4 py-1.5 text-sm text-accent font-medium">
            {formatted}
          </span>
          {event.location && (
            <span className="bg-surface border border-border rounded-full px-4 py-1.5 text-sm text-text-muted">
              📍 {event.location}
            </span>
          )}
        </div>

        {event.description && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <p className="text-text leading-relaxed whitespace-pre-wrap">{event.description}</p>
          </div>
        )}

        <p className="text-text-muted text-xs mt-6">
          Posted by {(event.users as { email: string } | null)?.email ?? 'unknown'}
        </p>
      </div>
    </div>
  )
}
