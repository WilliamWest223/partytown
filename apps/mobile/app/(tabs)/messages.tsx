import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'
import type { Database } from '../../../../supabase/types'

type Message = Database['public']['Tables']['messages']['Row']
type Org = { id: string; name: string }

// Messaging is org-to-org: only owners of a verified organization can take part (RLS).
export default function MessagesScreen() {
  const { session } = useAuth()
  const [myOrg, setMyOrg] = useState<Org | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [verifiedUsers, setVerifiedUsers] = useState<Org[]>([])
  const [selectedUser, setSelectedUser] = useState<Org | null>(null)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [content, setContent] = useState('')
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    if (!session?.user) return
    const userId = session.user.id
    void (async () => {
      const { data: own } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('owner_id', userId)
        .eq('is_verified', true)
        .maybeSingle()
      setMyOrg(own ?? null)
      if (!own) return
      const { data: others } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('is_verified', true)
        .neq('id', own.id)
      setVerifiedUsers(others ?? [])
    })()
  }, [session])

  useEffect(() => {
    setConversationId(null)
    setMessages([])
    if (!myOrg || !selectedUser) return
    void (async () => {
      const { data: convo } = await supabase
        .from('conversations')
        .select('id')
        .or(
          `and(participant_a.eq.${myOrg.id},participant_b.eq.${selectedUser.id}),` +
            `and(participant_a.eq.${selectedUser.id},participant_b.eq.${myOrg.id})`,
        )
        .maybeSingle()
      if (!convo) return
      setConversationId(convo.id)
      await loadMessages(convo.id)
    })()
  }, [myOrg, selectedUser])

  async function loadMessages(id: string) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
    setMessages(data ?? [])
  }

  async function handleSend() {
    if (!content.trim() || !selectedUser || !myOrg) return
    let id = conversationId
    if (!id) {
      const { data: created } = await supabase
        .from('conversations')
        .insert({ participant_a: myOrg.id, participant_b: selectedUser.id })
        .select('id')
        .single()
      if (!created) return
      id = created.id
      setConversationId(id)
    }
    await supabase.from('messages').insert({
      conversation_id: id,
      sender_org_id: myOrg.id,
      body: content.trim(),
    })
    setContent('')
    await loadMessages(id)
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.toRow}>
        <Text style={styles.toLabel}>To:</Text>
        <FlatList
          horizontal
          data={verifiedUsers}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.userPill, selectedUser?.id === item.id && styles.userPillActive]}
              onPress={() => setSelectedUser(item)}
            >
              <Text style={[styles.userPillText, selectedUser?.id === item.id && styles.userPillTextActive]}>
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
          const isMine = item.sender_org_id === myOrg?.id
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.body}</Text>
            </View>
          )
        }}
        contentContainerStyle={styles.messageList}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {myOrg ? 'No messages yet.' : 'Messaging is for verified venue owners.'}
          </Text>
        }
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
