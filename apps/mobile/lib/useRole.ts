import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { useAuth } from './AuthContext'

type Role = 'admin' | 'student' | 'verified_bar' | 'verified_frat' | null

export function useRole(): { role: Role; isLoading: boolean } {
  const { session } = useAuth()
  const [role, setRole] = useState<Role>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!session) {
      setRole(null)
      setIsLoading(false)
      return
    }
    supabase.rpc('get_my_role').then(({ data }) => {
      setRole(data as Role)
      setIsLoading(false)
    })
  }, [session])

  return { role, isLoading }
}
