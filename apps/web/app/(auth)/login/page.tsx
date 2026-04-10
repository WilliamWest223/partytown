'use client'

import { login } from '../../actions'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function LoginForm() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  return (
    <form action={login} className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Email</label>
        <input
          name="email"
          type="email"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="you@university.edu"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Password</label>
        <input
          name="password"
          type="password"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="••••••••"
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
        Sign In
      </button>
      <p className="text-center text-text-muted text-sm">
        No account?{' '}
        <Link href="/signup" className="text-accent hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
