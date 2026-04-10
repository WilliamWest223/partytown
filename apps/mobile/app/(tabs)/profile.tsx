import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useAuth } from '../../lib/AuthContext'
import { useRole } from '../../lib/useRole'
import { supabase } from '../../lib/supabaseClient'

const ROLE_LABELS: Record<string, string> = {
  student: 'Student',
  verified_bar: 'Verified Bar',
  verified_frat: 'Verified Frat',
  admin: 'Admin',
}

export default function ProfileScreen() {
  const { session } = useAuth()
  const { role } = useRole()

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <View style={styles.container}>
      <View style={styles.accent} />
      <Text style={styles.heading}>PRO<Text style={styles.headingAccent}>FILE</Text></Text>

      <View style={styles.card}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {session?.user.email?.charAt(0).toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={styles.email}>{session?.user.email}</Text>
        {role && (
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{ROLE_LABELS[role] ?? role}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 24 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  heading: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1, marginBottom: 32 },
  headingAccent: { color: '#DC2626' },
  card: { backgroundColor: '#111', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#2A2A2A', alignItems: 'center', gap: 12 },
  avatarCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  email: { color: '#fff', fontSize: 16, fontWeight: '600' },
  rolePill: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 },
  roleText: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', letterSpacing: 1 },
  logoutBtn: { marginTop: 'auto', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logoutText: { color: '#9CA3AF', fontWeight: '600', fontSize: 16 },
})
