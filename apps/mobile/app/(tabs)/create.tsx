import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

export default function CreateScreen() {
  const { session } = useAuth()
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!title || !eventDate) return Alert.alert('Missing fields', 'Title and date are required.')
    if (!session?.user) return

    setLoading(true)
    const { data, error } = await supabase
      .from('events')
      .insert({
        creator_id: session.user.id,
        title,
        description,
        location,
        event_date: new Date(eventDate).toISOString(),
      })
      .select('id')
      .single()

    setLoading(false)
    if (error) return Alert.alert('Error', error.message)
    router.push(`/(tabs)/events/${data.id}`)
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.accent} />
      <Text style={styles.heading}>CREATE{'\n'}<Text style={styles.headingAccent}>EVENT</Text></Text>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="Event Name *" placeholderTextColor="#9CA3AF" value={title} onChangeText={setTitle} />
        <TextInput
          style={styles.input}
          placeholder="Date & Time * (e.g. 4/20/2026 9:00 PM)"
          placeholderTextColor="#9CA3AF"
          value={eventDate}
          onChangeText={setEventDate}
        />
        <TextInput style={styles.input} placeholder="Location" placeholderTextColor="#9CA3AF" value={location} onChangeText={setLocation} />
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Description"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Posting...' : 'Post Event'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 24 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  heading: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1, marginBottom: 28, lineHeight: 44 },
  headingAccent: { color: '#DC2626' },
  form: { gap: 12 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, color: '#fff', fontSize: 15 },
  textarea: { height: 100, textAlignVertical: 'top' },
  button: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
})
