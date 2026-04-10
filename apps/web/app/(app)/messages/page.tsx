import { createClient } from '../../lib/supabaseClient'
import { redirect } from 'next/navigation'
import { sendMessage } from '../../actions'

export default async function MessagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: role } = await supabase.rpc('get_my_role')
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'
  if (!isVerified) redirect('/dashboard')

  const { data: messages } = await supabase
    .from('messages')
    .select('*, sender:users!messages_sender_id_fkey(email), receiver:users!messages_receiver_id_fkey(email)')
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false })

  const { data: verifiedUsers } = await supabase
    .from('users')
    .select('id, email')
    .in('role', ['verified_bar', 'verified_frat', 'admin'])
    .neq('id', user.id)

  return (
    <div className="max-w-2xl mx-auto">
      <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
      <h1 className="text-4xl font-black tracking-tight text-outlined text-text mb-8">
        MESS<span className="text-accent">AGES</span>
      </h1>

      <form action={sendMessage} className="bg-surface border border-border rounded-xl p-5 mb-8 flex flex-col gap-4">
        <select
          name="receiver_id"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text focus:outline-none focus:border-accent transition-colors"
        >
          <option value="">Send to...</option>
          {verifiedUsers?.map(u => (
            <option key={u.id} value={u.id}>{u.email}</option>
          ))}
        </select>
        <div className="flex gap-3">
          <input
            name="content"
            type="text"
            required
            placeholder="Type a message..."
            className="flex-1 bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
          <button
            type="submit"
            className="bg-accent hover:bg-accent-hover text-white font-bold px-6 rounded-lg transition-colors"
          >
            Send
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        {messages?.map(msg => {
          const isMine = msg.sender_id === user.id
          const sender = (msg.sender as { email: string } | null)?.email ?? 'unknown'
          const receiver = (msg.receiver as { email: string } | null)?.email ?? 'unknown'
          return (
            <div
              key={msg.id}
              className={`p-4 rounded-xl border ${isMine ? 'bg-accent/10 border-accent/30 ml-8' : 'bg-surface border-border mr-8'}`}
            >
              <p className="text-xs text-text-muted mb-1">
                {isMine ? `You → ${receiver}` : `${sender} → You`}
              </p>
              <p className="text-text">{msg.content}</p>
            </div>
          )
        })}
        {(!messages || messages.length === 0) && (
          <p className="text-text-muted text-center py-8">No messages yet.</p>
        )}
      </div>
    </div>
  )
}
