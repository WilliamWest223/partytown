import { createClient } from '../lib/supabaseClient'
import { logout } from '../actions'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: role } = await supabase.rpc('get_my_role')
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'

  return (
    <div className="min-h-screen bg-background text-text">
      <nav className="border-b border-border bg-surface sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/dashboard" className="text-2xl font-black tracking-tighter text-outlined text-text">
            PARTY<span className="text-accent">TOWN</span>
          </Link>
          <div className="flex items-center gap-6 text-sm font-medium">
            <Link href="/dashboard" className="text-text-muted hover:text-text transition-colors">
              Feed
            </Link>
            {isVerified && (
              <>
                <Link href="/messages" className="text-text-muted hover:text-text transition-colors">
                  Messages
                </Link>
                <Link
                  href="/events/create"
                  className="bg-accent hover:bg-accent-hover text-white px-4 py-1.5 rounded-full text-sm font-semibold transition-colors"
                >
                  + Event
                </Link>
              </>
            )}
            <form action={logout}>
              <button type="submit" className="text-text-muted hover:text-text transition-colors">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
