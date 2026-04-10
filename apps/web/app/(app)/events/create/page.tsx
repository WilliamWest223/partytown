'use client'

import { createEvent } from '../../../actions'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function CreateEventForm() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text text-sm mb-6 inline-flex items-center gap-1 transition-colors">
        ← Back to Feed
      </Link>
      <div className="mt-4">
        <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
        <h1 className="text-4xl font-black tracking-tight text-outlined text-text mb-8">
          CREATE <span className="text-accent">EVENT</span>
        </h1>
        <form action={createEvent} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Event Name *</label>
            <input
              name="title"
              type="text"
              required
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
              placeholder="Sigma Spring Kickoff"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Date & Time *</label>
            <input
              name="event_date"
              type="datetime-local"
              required
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text focus:outline-none focus:border-accent transition-colors [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Location</label>
            <input
              name="location"
              type="text"
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
              placeholder="123 Greek Row"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Description</label>
            <textarea
              name="description"
              rows={4}
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
              placeholder="Tell everyone what to expect..."
            />
          </div>
          {message && (
            <p className="text-sm text-accent bg-accent/10 border border-accent/20 rounded-lg px-4 py-3">
              {message}
            </p>
          )}
          <button
            type="submit"
            className="w-full bg-accent hover:bg-accent-hover text-white font-bold py-3 rounded-lg transition-colors mt-2"
          >
            Post Event
          </button>
        </form>
      </div>
    </div>
  )
}

export default function CreateEventPage() {
  return <Suspense><CreateEventForm /></Suspense>
}
