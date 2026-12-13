import type { UserRole } from '../../../supabase/types'
import { useAuth } from './AuthContext'

export function useRole(): { role: UserRole | null; isLoading: boolean } {
  const { role, loading } = useAuth()
  return { role, isLoading: loading }
}
