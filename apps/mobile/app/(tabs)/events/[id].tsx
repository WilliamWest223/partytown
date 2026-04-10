import { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../../lib/supabaseClient'
import type { Database } from '../../../../../supabase/types'

type Event = Database['public']['Tables']['events']['Row']

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setEvent(data)
        setLoading(false)
      })
  }, [id])

  if (loading) return <View style={styles.center}><ActivityIndicator color="#DC2626" size="large" /></View>
  if (!event) return <View style={styles.center}><Text style={styles.error}>Event not found.</Text></View>

  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <View style={styles.accent} />
      <Text style={styles.title}>{event.title}</Text>
      <View style={styles.pills}>
        <View style={styles.pill}><Text style={styles.pillDate}>{formatted}</Text></View>
        {event.location && <View style={styles.pillMuted}><Text style={styles.pillMutedText}>📍 {event.location}</Text></View>}
      </View>
      {event.description && (
        <View style={styles.descCard}>
          <Text style={styles.desc}>{event.description}</Text>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 24 },
  center: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  error: { color: '#9CA3AF' },
  back: { marginBottom: 20 },
  backText: { color: '#9CA3AF', fontSize: 14 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  title: { color: '#fff', fontSize: 36, fontWeight: '900', letterSpacing: -1, marginBottom: 20, lineHeight: 40 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  pill: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#DC2626', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  pillDate: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  pillMuted: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  pillMutedText: { color: '#9CA3AF', fontSize: 12 },
  descCard: { backgroundColor: '#111', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#2A2A2A' },
  desc: { color: '#fff', fontSize: 15, lineHeight: 24 },
})
