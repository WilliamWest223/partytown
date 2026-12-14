import { useEffect, useState, useRef, useCallback } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

// Messaging is org-to-org (conversations + messages), same model as the web app.
type Message = { id: string; body: string; sender_org_id: string; created_at: string }
type Conversation = { id: string; otherOrgId: string; otherName: string }

export default function MessagesScreen() {
  const { session } = useAuth()
  const [orgId, setOrgId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [content, setContent] = useState('')
  const flatListRef = useRef<FlatList>(null)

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
      const { data: convs } = await supabase
        .from('conversations')
        .select('id, participant_a, participant_b')
        .or(`participant_a.eq.${org.id},participant_b.eq.${org.id}`)
        .order('created_at', { ascending: false })
      const others = (convs ?? []).map((c) => ({
        id: c.id,
        otherOrgId: c.participant_a === org.id ? c.participant_b : c.participant_a,
      }))
      const { data: orgs } = others.length
        ? await supabase.from('organizations').select('id, name').in('id', others.map((o) => o.otherOrgId))
        : { data: [] as { id: string; name: string }[] }
      const names = new Map((orgs ?? []).map((o) => [o.id, o.name]))
      setConversations(others.map((o) => ({ ...o, otherName: names.get(o.otherOrgId) ?? 'Venue' })))
    })()
  }, [session])

  const loadMessages = useCallback(async () => {
    if (!selected) return
    const { data } = await supabase
      .from('messages')
      .select('id, body, sender_org_id, created_at')
      .eq('conversation_id', selected.id)
      .order('created_at', { ascending: true })
    setMessages(data ?? [])
  }, [selected])

  useEffect(() => {
    loadMessages()
  }, [loadMessages])

  async function handleSend() {
    if (!content.trim() || !selected || !orgId) return
    await supabase.from('messages').insert({
      conversation_id: selected.id,
      sender_org_id: orgId,
      body: content.trim(),
    })
    setContent('')
    loadMessages()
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
          data={conversations}
          keyExtractor={(c) => c.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.userPill, selected?.id === item.id && styles.userPillActive]}
              onPress={() => setSelected(item)}
            >
              <Text style={[styles.userPillText, selected?.id === item.id && styles.userPillTextActive]}>
                {item.otherName}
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
        ListEmptyComponent={<Text style={styles.empty}>{selected ? 'No messages yet.' : conversations.length ? 'Pick a conversation.' : 'No conversations yet.'}</Text>}
      />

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
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#2A2A2A' },
  input: { flex: 1, backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, color: '#fff', fontSize: 15 },
  sendBtn: { width: 44, height: 44, backgroundColor: '#DC2626', borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
})
