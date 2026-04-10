import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

type Message = {
  id: string
  content: string
  sender_id: string
  receiver_id: string
  created_at: string
  sender: { email: string } | null
  receiver: { email: string } | null
}

type VerifiedUser = { id: string; email: string }

export default function MessagesScreen() {
  const { session } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [verifiedUsers, setVerifiedUsers] = useState<VerifiedUser[]>([])
  const [selectedUser, setSelectedUser] = useState<VerifiedUser | null>(null)
  const [content, setContent] = useState('')
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    if (!session?.user) return
    supabase
      .from('users')
      .select('id, email')
      .in('role', ['verified_bar', 'verified_frat', 'admin'])
      .neq('id', session.user.id)
      .then(({ data }) => setVerifiedUsers(data ?? []))
    loadMessages()
  }, [session])

  async function loadMessages() {
    if (!session?.user) return
    const { data } = await supabase
      .from('messages')
      .select('*, sender:users!messages_sender_id_fkey(email), receiver:users!messages_receiver_id_fkey(email)')
      .or(`sender_id.eq.${session.user.id},receiver_id.eq.${session.user.id}`)
      .order('created_at', { ascending: true })
    setMessages((data as unknown as Message[]) ?? [])
  }

  async function handleSend() {
    if (!content.trim() || !selectedUser || !session?.user) return
    await supabase.from('messages').insert({
      sender_id: session.user.id,
      receiver_id: selectedUser.id,
      content: content.trim(),
    })
    setContent('')
    loadMessages()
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
                {item.email.split('@')[0]}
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
          const isMine = item.sender_id === session?.user.id
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.content}</Text>
            </View>
          )
        }}
        contentContainerStyle={styles.messageList}
        ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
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
