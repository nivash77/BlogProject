'use client';

import { useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { getCurrentUser } from '@/utils/auth';
import { toast } from 'react-toastify';
import { Send, UserPlus, Check, X, MessageCircle } from 'lucide-react';

export default function ChatPage() {
  const [me, setMe] = useState(null);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadAll = async (keepActive = true) => {
    try {
      const [r, c] = await Promise.all([apiFetch('/chat/requests'), apiFetch('/chat/conversations')]);
      setRequests(r.requests || []);
      setConversations(c.conversations || []);
      if (!keepActive && (c.conversations || []).length) setActiveId(c.conversations[0]._id);
    } catch (e) {
      toast.error(e.message || 'Failed to load chat');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (id) => {
    if (!id) return setMessages([]);
    try {
      const d = await apiFetch(`/chat/conversations/${id}/messages`);
      setMessages(d.messages || []);
    } catch (e) {
      toast.error(e.message || 'Failed to load messages');
    }
  };

  useEffect(() => { setMe(getCurrentUser()); loadAll(false); }, []);
  useEffect(() => { if (activeId) loadMessages(activeId); }, [activeId]);
  useEffect(() => {
    if (!activeId) return;
    const t = setInterval(() => loadMessages(activeId), 5000);
    return () => clearInterval(t);
  }, [activeId]);

  const searchUsers = async (e) => {
    e?.preventDefault?.();
    try {
      const d = await apiFetch(`/chat/users?q=${encodeURIComponent(query)}`);
      setUsers(d.users || []);
    } catch (e) { toast.error(e.message || 'Search failed'); }
  };

  const sendRequest = async (username) => {
    try {
      await apiFetch('/chat/requests', { method: 'POST', body: JSON.stringify({ toUsername: username }) });
      toast.success(`Chat request sent to ${username}`);
      await loadAll();
    } catch (e) { toast.error(e.message || 'Failed to send request'); }
  };

  const actOnRequest = async (id, action) => {
    try {
      const d = await apiFetch(`/chat/requests/${id}/${action}`, { method: 'PATCH' });
      toast.success(action === 'accept' ? 'Request accepted' : 'Request declined');
      await loadAll();
      if (d.conversationId) { setActiveId(d.conversationId); await loadMessages(d.conversationId); }
    } catch (e) { toast.error(e.message || 'Failed'); }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    setSending(true);
    try {
      await apiFetch(`/chat/conversations/${activeId}/messages`, { method: 'POST', body: JSON.stringify({ text }) });
      setText('');
      await loadMessages(activeId);
      await loadAll();
    } catch (e) { toast.error(e.message || 'Failed to send message'); }
    finally { setSending(false); }
  };

  const incoming = requests.filter((r) => r.toUsername === me?.username && r.status === 'pending');
  const outgoing = requests.filter((r) => r.fromUsername === me?.username).slice(0, 8);
  const active = conversations.find((c) => c._id === activeId);

  return (
    <DashboardShell title="Messages" subtitle="Send a chat request. Once accepted, you can chat privately.">
      {loading ? <p className="text-stone-500">Loading chat...</p> : (
        <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="font-bold text-ink">Start a chat</p>
              <p className="mt-1 text-xs text-stone-500 mb-3">Search a user and send a request.</p>
              <form onSubmit={searchUsers} className="flex gap-2">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search username..." className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-orange-500" />
                <button type="submit" className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold hover:bg-stone-50">Search</button>
              </form>
              <div className="mt-3 space-y-2">
                {users.map((u) => (
                  <div key={u._id} className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">{u.username}</p>
                      <p className="text-xs text-stone-500">{u.role || 'user'}</p>
                    </div>
                    <button onClick={() => sendRequest(u.username)} className="inline-flex items-center gap-1 rounded-lg bg-orange-50 text-accent border border-orange-100 px-2.5 py-1.5 text-xs font-semibold hover:bg-orange-100"><UserPlus className="w-3.5 h-3.5" />Request</button>
                  </div>
                ))}
                {users.length === 0 && <p className="text-xs text-stone-500">Search for a user to send a chat request.</p>}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="font-bold text-ink">Requests</p>
              <div className="mt-3 space-y-2">
                {incoming.length === 0 && <p className="text-xs text-stone-500">No incoming requests.</p>}
                {incoming.map((r) => (
                  <div key={r._id} className="rounded-xl border border-orange-100 bg-orange-50/40 p-3">
                    <p className="text-sm font-semibold text-ink">{r.fromUsername}</p>
                    <p className="text-xs text-stone-500">wants to chat with you</p>
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => actOnRequest(r._id, 'accept')} className="inline-flex items-center gap-1 rounded-lg bg-green-600 text-white px-2.5 py-1.5 text-xs font-semibold"><Check className="w-3.5 h-3.5" />Accept</button>
                      <button onClick={() => actOnRequest(r._id, 'reject')} className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-700"><X className="w-3.5 h-3.5" />Reject</button>
                    </div>
                  </div>
                ))}
                {outgoing.length > 0 && <div className="pt-2 border-t border-stone-100">
                  <p className="text-xs font-semibold text-stone-500 mb-2">Your requests</p>
                  {outgoing.map((r) => (
                    <div key={r._id} className="flex items-center justify-between py-1.5 text-xs">
                      <span className="text-stone-700">To {r.toUsername}</span>
                      <span className={`rounded-full px-2 py-0.5 font-semibold capitalize ${r.status==='accepted'?'bg-green-50 text-green-700':r.status==='rejected'?'bg-red-50 text-red-700':'bg-amber-50 text-amber-700'}`}>{r.status}</span>
                    </div>
                  ))}
                </div>}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="font-bold text-ink">Conversations</p>
              <div className="mt-3 space-y-2">
                {conversations.length === 0 && <p className="text-xs text-stone-500">No conversations yet.</p>}
                {conversations.map((c) => {
                  const other = (c.participantUsernames || []).find((n) => n !== me?.username) || 'User';
                  return (
                    <button key={c._id} onClick={() => setActiveId(c._id)} className={`w-full text-left rounded-xl px-3 py-2.5 border ${activeId===c._id ? 'border-orange-200 bg-orange-50' : 'border-stone-200 bg-white hover:bg-stone-50'}`}>
                      <p className="text-sm font-semibold text-ink">{other}</p>
                      <p className="text-xs text-stone-500 truncate">{c.lastMessage || 'No messages yet'}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white min-h-[520px] flex flex-col">
            {!active ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <MessageCircle className="h-10 w-10 text-stone-300" />
                <p className="mt-3 font-semibold text-ink">Select a conversation</p>
                <p className="mt-1 text-sm text-stone-500">Accept a request or choose a conversation to start chatting.</p>
              </div>
            ) : (
              <>
                <div className="border-b border-stone-200 px-5 py-4">
                  <p className="font-bold text-ink">{(active.participantUsernames || []).find((n) => n !== me?.username) || 'Chat'}</p>
                  <p className="text-xs text-stone-500">Private chat (permission accepted)</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/40">
                  {messages.map((m) => {
                    const mine = m.senderUsername === me?.username;
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? 'bg-orange-600 text-white' : 'bg-white border border-stone-200 text-stone-800'}`}>
                          {!mine && <p className="text-[11px] font-semibold mb-1 opacity-70">{m.senderUsername}</p>}
                          <p className="text-sm whitespace-pre-wrap break-words">{m.text}</p>
                          <p className={`mt-1 text-[10px] ${mine ? 'text-orange-100' : 'text-stone-400'}`}>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : ''}</p>
                        </div>
                      </div>
                    );
                  })}
                  {messages.length === 0 && <p className="text-sm text-stone-500 text-center py-8">No messages yet. Say hello.</p>}
                </div>
                <form onSubmit={sendMessage} className="border-t border-stone-200 p-3 flex gap-2">
                  <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..." className="flex-1 rounded-xl border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500" />
                  <button type="submit" disabled={sending || !text.trim()} className="btn-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    {sending ? <span className="spinner" /> : <Send className="w-4 h-4" />} Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
