import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../../../supabase/types'

type Event = Database['public']['Tables']['events']['Row']

function EventCard({ item, onPress }: { item: Event; onPress: () => void }) {
  const date = new Date(item.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardAccent} />
      <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
      {item.description && <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>}
      <Text style={styles.cardDate}>{formatted}</Text>
      {item.location && <Text style={styles.cardLocation}>📍 {item.location}</Text>}
    </TouchableOpacity>
  )
}

export default function FeedScreen() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true })
      .then(({ data }) => {
        setEvents(data ?? [])
        setLoading(false)
      })
  }, [])

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color="#DC2626" size="large" /></View>
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <EventCard
          item={item}
          onPress={() => router.push(`/(tabs)/events/${item.id}`)}
        />
      )}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>No events yet. Check back soon.</Text>}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 12, backgroundColor: '#000', flexGrow: 1 },
  card: { backgroundColor: '#111', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#2A2A2A' },
  cardAccent: { width: 32, height: 4, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 12 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.5, marginBottom: 6 },
  cardDesc: { color: '#9CA3AF', fontSize: 14, marginBottom: 10, lineHeight: 20 },
  cardDate: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  cardLocation: { color: '#9CA3AF', fontSize: 12, marginTop: 4 },
  empty: { color: '#9CA3AF', textAlign: 'center', marginTop: 48 },
})
