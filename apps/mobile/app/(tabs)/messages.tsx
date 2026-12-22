import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

// Messaging is org-to-org (conversations + messages), same model as the web app.
type Message = { id: string; body: string; sender_org_id: string; created_at: string }
type Org = { id: string; name: string }

// The pair is unique in either order, so look for both.
function findConversation(a: string, b: string) {
  return supabase
    .from('conversations')
    .select('id')
    .or(`and(participant_a.eq.${a},participant_b.eq.${b}),and(participant_a.eq.${b},participant_b.eq.${a})`)
    .maybeSingle()
}

function fetchMessages(conversationId: string) {
  return supabase
    .from('messages')
    .select('id, body, sender_org_id, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
}

export default function MessagesScreen() {
  const { session } = useAuth()
  const [orgId, setOrgId] = useState<string | null>(null)
  const [partners, setPartners] = useState<Org[]>([])
  const [selected, setSelected] = useState<Org | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)
  const flatListRef = useRef<FlatList>(null)
  // Lets async work drop results for a partner that is no longer selected.
  const selectedId = useRef<string | null>(null)
  selectedId.current = selected?.id ?? null

  useEffect(() => {
    if (!session?.user) return
    ;(async () => {
      const { data: org } = await supabase
        .from('organizations')
        .select('id')
        .eq('owner_id', session.user.id)
        .eq('is_verified', true)
        .maybeSingle()
      if (!org) return
      setOrgId(org.id)
      const { data: convs, error: convError } = await supabase
        .from('conversations')
        .select('participant_a, participant_b')
        .or(`participant_a.eq.${org.id},participant_b.eq.${org.id}`)
        .order('created_at', { ascending: false })
      const existingIds = (convs ?? []).map((c) => (c.participant_a === org.id ? c.participant_b : c.participant_a))
      const { data: verified, error: orgError } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('is_verified', true)
        .neq('id', org.id)
      const { data: existing, error: nameError } = existingIds.length
        ? await supabase.from('organizations').select('id, name').in('id', existingIds)
        : { data: [] as Org[], error: null }
      if (convError || orgError || nameError) setError('Could not load conversations.')
      const names = new Map((existing ?? []).map((o) => [o.id, o.name]))
      // Existing conversations first, then verified venues to start a new one with.
      setPartners([
        ...existingIds.map((id) => ({ id, name: names.get(id) ?? 'Venue' })),
        ...(verified ?? []).filter((o) => !existingIds.includes(o.id)),
      ])
    })()
  }, [session])

  useEffect(() => {
    setMessages([])
    setError(null)
    if (!orgId || !selected) return
    ;(async () => {
      const { data: convo, error: findError } = await findConversation(orgId, selected.id)
      const { data, error: loadError } = convo ? await fetchMessages(convo.id) : { data: [], error: findError }
      if (selectedId.current !== selected.id) return
      if (loadError) setError('Could not load messages.')
      setMessages(data ?? [])
    })()
  }, [orgId, selected])

  async function handleSend() {
    const body = content.trim()
    if (!body || !selected || !orgId) return
    setError(null)
    const found = await findConversation(orgId, selected.id)
    let convo = found.data
    if (!convo && !found.error) {
      const created = await supabase
        .from('conversations')
        .insert({ participant_a: orgId, participant_b: selected.id })
        .select('id')
        .single()
      convo = created.data
    }
    const sendError = convo
      ? (await supabase.from('messages').insert({ conversation_id: convo.id, sender_org_id: orgId, body })).error
      : true
    if (!convo || sendError) {
      setError('Message not sent. Please try again.')
      return
    }
    // Keep anything typed while the send was in flight.
    setContent((current) => (current.trim() === body ? '' : current))
    const { data, error: loadError } = await fetchMessages(convo.id)
    if (selectedId.current !== selected.id) return
    if (loadError) setError('Could not load messages.')
    else setMessages(data ?? [])
  }

  if (session?.user && !orgId) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Messaging is for verified venues.</Text>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.toRow}>
        <Text style={styles.toLabel}>To:</Text>
        <FlatList
          horizontal
          data={partners}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.userPill, selected?.id === item.id && styles.userPillActive]}
              onPress={() => setSelected(item)}
            >
              <Text style={[styles.userPillText, selected?.id === item.id && styles.userPillTextActive]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m) => m.id}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const isMine = item.sender_org_id === orgId
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.body}</Text>
            </View>
          )
        }}
        contentContainerStyle={styles.messageList}
        ListEmptyComponent={<Text style={styles.empty}>{selected ? 'No messages yet.' : partners.length ? 'Pick a conversation.' : 'No conversations yet.'}</Text>}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Message..."
          placeholderTextColor="#9CA3AF"
          value={content}
          onChangeText={setContent}
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  toRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A2A', gap: 8 },
  toLabel: { color: '#9CA3AF', fontWeight: '600', fontSize: 14 },
  userPill: { borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  userPillActive: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  userPillText: { color: '#9CA3AF', fontSize: 13 },
  userPillTextActive: { color: '#fff', fontWeight: '700' },
  messageList: { padding: 16, gap: 8, flexGrow: 1 },
  bubble: { maxWidth: '75%', borderRadius: 16, padding: 12 },
  bubbleMine: { backgroundColor: '#DC2626', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: '#111', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#2A2A2A' },
  bubbleText: { color: '#fff', fontSize: 15 },
  empty: { color: '#9CA3AF', textAlign: 'center', marginTop: 48 },
  error: { color: '#DC2626', textAlign: 'center', paddingHorizontal: 16, paddingVertical: 4 },
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#2A2A2A' },
  input: { flex: 1, backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, color: '#fff', fontSize: 15 },
  sendBtn: { width: 44, height: 44, backgroundColor: '#DC2626', borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
})
