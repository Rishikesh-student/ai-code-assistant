'use client';
// components/ChatInterface.tsx — Main chat UI (Client Component)
import { useState, useRef, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { ChatSession, ChatMessage } from '@/types';
import {
  LogOut, Plus, Trash2, Send, Code2, MessageSquare,
  ChevronLeft, ChevronRight, Loader2, Copy, Check, Menu, X
} from 'lucide-react';

interface Props {
  user: { id: string; email: string; name?: string };
  initialSessions: ChatSession[];
}

const STARTER_PROMPTS = [
  { icon: '🔍', label: 'Review my code', prompt: 'Please review this code for bugs, security issues, and best practices:\n\n```python\n# paste your code here\n```' },
  { icon: '🐛', label: 'Debug an error', prompt: 'I\'m getting this error and can\'t figure out why:\n\nError: \n\nMy code:\n```\n# paste your code here\n```' },
  { icon: '📖', label: 'Explain code', prompt: 'Can you explain what this code does, step by step?\n\n```\n# paste code here\n```' },
  { icon: '⚡', label: 'Optimize code', prompt: 'How can I optimize this code for better performance?\n\n```\n# paste your code here\n```' },
];

export default function ChatInterface({ user, initialSessions }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [sessions, setSessions] = useState<ChatSession[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const loadSession = useCallback(async (sessionId: string) => {
    setLoadingSession(true);
    setActiveSessionId(sessionId);
    setError('');

    try {
      const res = await fetch(`/api/sessions?sessionId=${sessionId}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setError('Failed to load chat history.');
    } finally {
      setLoadingSession(false);
    }
  }, []);

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setInput('');
    setError('');
  };

  const deleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/sessions?sessionId=${sessionId}`, { method: 'DELETE' });
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) startNewChat();
  };

  const sendMessage = async (messageText?: string) => {
    const text = (messageText || input).trim();
    if (!text || loading) return;

    setInput('');
    setError('');
    setLoading(true);

    // Optimistically add user message
    const tempUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      session_id: activeSessionId || '',
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const historyForAPI = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          sessionId: activeSessionId,
          history: historyForAPI,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      // If new session was created, add to sidebar
      if (!activeSessionId && data.sessionId) {
        setActiveSessionId(data.sessionId);
        const newSession: ChatSession = {
          id: data.sessionId,
          user_id: user.id,
          title: text.length > 50 ? text.substring(0, 47) + '...' : text,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setSessions((prev) => [newSession, ...prev]);
      }

      const assistantMsg: ChatMessage = {
        id: `assist-${Date.now()}`,
        session_id: data.sessionId || activeSessionId || '',
        role: 'assistant',
        content: data.response,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev.filter((m) => m.id !== tempUserMsg.id), tempUserMsg, assistantMsg]);

    } catch (err: unknown) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyMessage = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const displayName = user.name || user.email.split('@')[0];

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-64' : 'w-0'} flex-shrink-0 transition-all duration-300 overflow-hidden border-r border-border bg-surface flex flex-col`}
      >
        <div className="p-4 border-b border-border flex items-center gap-2">
          <Code2 size={18} className="text-accent-light" />
          <span className="font-bold text-sm">
            <span className="text-text">Code</span>
            <span className="text-accent-light">Mind</span>
          </span>
        </div>

        <div className="p-3">
          <button
            onClick={startNewChat}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-border hover:border-accent/50 hover:bg-accent/10 text-text-dim hover:text-text text-sm transition-all"
          >
            <Plus size={15} />
            New Chat
          </button>
        </div>

        {/* Session list */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {sessions.length === 0 && (
            <p className="text-text-dim text-xs text-center py-6 px-2">
              No chats yet. Start a conversation!
            </p>
          )}
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => loadSession(session.id)}
              className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-all ${
                activeSessionId === session.id
                  ? 'bg-accent/20 text-text border border-accent/30'
                  : 'text-text-dim hover:bg-surface hover:text-text border border-transparent'
              }`}
            >
              <MessageSquare size={13} className="flex-shrink-0" />
              <span className="flex-1 truncate text-xs">{session.title}</span>
              <button
                onClick={(e) => deleteSession(session.id, e)}
                className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all flex-shrink-0"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* User info */}
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg">
            <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-xs font-bold text-accent-light flex-shrink-0">
              {displayName[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-text truncate">{displayName}</div>
              <div className="text-xs text-text-dim truncate">{user.email}</div>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="text-text-dim hover:text-red-400 transition-colors flex-shrink-0"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-12 border-b border-border flex items-center gap-3 px-4 bg-surface/50 backdrop-blur-sm flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-text-dim hover:text-text transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex-1">
            <span className="text-sm text-text-dim font-mono">
              {activeSessionId
                ? sessions.find((s) => s.id === activeSessionId)?.title || 'Chat'
                : 'New Chat'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-dim font-mono">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse2" />
            Gemini 2.0 Flash
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          {loadingSession ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 size={24} className="animate-spin text-accent-light" />
            </div>
          ) : messages.length === 0 ? (
            /* Welcome / starter prompts */
            <div className="flex flex-col items-center justify-center h-full px-4 animate-fade-in">
              <div className="mb-2 w-12 h-12 rounded-2xl bg-accent/20 border border-accent/30 flex items-center justify-center">
                <Code2 size={24} className="text-accent-light" />
              </div>
              <h2 className="text-xl font-bold mb-1">
                Hey {displayName}! 👋
              </h2>
              <p className="text-text-dim text-sm mb-8 text-center max-w-sm">
                I'm your AI code assistant. Paste code for review, share errors to debug, or ask anything about programming.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => setInput(p.prompt)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-surface hover:border-accent/40 hover:bg-accent/5 text-left transition-all group"
                  >
                    <span className="text-xl">{p.icon}</span>
                    <span className="text-sm font-medium text-text-dim group-hover:text-text transition-colors">
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onCopy={copyMessage}
                  copied={copiedId === msg.id}
                />
              ))}
              {loading && (
                <div className="flex gap-3 animate-fade-in">
                  <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
                    <Code2 size={14} className="text-accent-light" />
                  </div>
                  <div className="bg-surface border border-border rounded-2xl rounded-tl-sm px-4 py-3">
                    <div className="dot-bounce">
                      <span /><span /><span />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <X size={14} />
            {error}
            <button onClick={() => setError('')} className="ml-auto"><X size={12} /></button>
          </div>
        )}

        {/* Input area */}
        <div className="p-4 border-t border-border bg-surface/30 backdrop-blur-sm flex-shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-3 items-end bg-surface border border-border rounded-2xl px-4 py-3 focus-within:border-accent/50 transition-colors">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about code, paste errors, request a review… (Shift+Enter for new line)"
                className="flex-1 bg-transparent text-text text-sm placeholder:text-muted resize-none focus:outline-none leading-relaxed"
                rows={1}
                style={{ minHeight: '24px', maxHeight: '160px' }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="flex-shrink-0 w-8 h-8 rounded-xl bg-accent hover:bg-purple-600 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all hover:-translate-y-0.5"
              >
                {loading ? (
                  <Loader2 size={14} className="animate-spin text-white" />
                ) : (
                  <Send size={14} className="text-white" />
                )}
              </button>
            </div>
            <p className="text-center text-muted text-xs mt-2 font-mono">
              AI can make mistakes. Always verify critical code changes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Message bubble component ──────────────────────────────────────────────────
function MessageBubble({
  message,
  onCopy,
  copied,
}: {
  message: ChatMessage;
  onCopy: (content: string, id: string) => void;
  copied: boolean;
}) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
          isUser
            ? 'bg-accent/30 border border-accent/40 text-accent-light'
            : 'bg-accent/20 border border-accent/30 text-accent-light'
        }`}
      >
        {isUser ? 'U' : <Code2 size={14} />}
      </div>

      {/* Bubble */}
      <div className={`group relative max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-accent/20 border border-accent/30 text-text rounded-tr-sm'
              : 'bg-surface border border-border text-text rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <pre className="whitespace-pre-wrap font-sans">{message.content}</pre>
          ) : (
            <div className="prose prose-sm max-w-none text-text">
              <ReactMarkdown
                components={{
                  // @ts-expect-error - react-markdown types
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <SyntaxHighlighter
                        style={oneDark as Record<string, React.CSSProperties>}
                        language={match[1]}
                        PreTag="div"
                        customStyle={{
                          margin: '8px 0',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          border: '1px solid #1e1e2e',
                        }}
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code
                        className="bg-bg px-1.5 py-0.5 rounded text-accent-light font-mono text-xs"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Copy button */}
        <button
          onClick={() => onCopy(message.content, message.id)}
          className="opacity-0 group-hover:opacity-100 mt-1 flex items-center gap-1 text-text-dim hover:text-text text-xs transition-all px-2 py-0.5 rounded-md hover:bg-surface"
        >
          {copied ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
