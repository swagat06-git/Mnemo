import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

const API = import.meta.env.VITE_API_URL

export default function ChatPage({ conversation, onNewConversation, onUpdateConversation }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [now, setNow] = useState(Date.now())
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  const messages = conversation?.messages || []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!loading) return
    const interval = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(interval)
  }, [loading])

  async function handleSend() {
    const question = input.trim()
    if (!question || loading) return

    let convId = conversation?.id
    if (!convId) {
      convId = onNewConversation()
    }

    // Capture history BEFORE appending the new user message,
    // so it only contains prior turns (not the question we're about to send).
    // Only the last 6 messages are kept to control context size and cost.
    const chatHistory = messages
      .slice(-6)
      .map(m => ({ role: m.role, content: m.content }))

    const userMessage = { role: 'user', content: question }
    onUpdateConversation(convId, conv => ({
      ...conv,
      title: conv.messages.length === 0 ? question.slice(0, 42) : conv.title,
      messages: [
        ...conv.messages,
        userMessage,
        { role: 'assistant', content: '', streaming: true, sources: [], startedAt: Date.now() },
      ],
    }))

    setInput('')
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${API}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, chat_history: chatHistory }),
      })
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error ${res.status}`)
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop()

        for (const part of parts) {
          if (!part.startsWith('data: ')) continue
          const json = JSON.parse(part.slice(6))

          if (json.type === 'token') {
            onUpdateConversation(convId, conv => {
              const msgs = [...conv.messages]
              const last = msgs[msgs.length - 1]
              msgs[msgs.length - 1] = { ...last, content: last.content + json.content }
              return { ...conv, messages: msgs }
            })
          } else if (json.type === 'done') {
            onUpdateConversation(convId, conv => {
              const msgs = [...conv.messages]
              const last = msgs[msgs.length - 1]
              msgs[msgs.length - 1] = {
                ...last,
                streaming: false,
                sources: json.sources || [],
                elapsedMs: Date.now() - (last.startedAt || Date.now()),
              }
              return { ...conv, messages: msgs }
            })
          } else if (json.type === 'error') {
            throw new Error(json.detail || 'Stream error')
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      onUpdateConversation(convId, conv => {
        const msgs = [...conv.messages]
        const last = msgs[msgs.length - 1]
        if (last?.streaming) msgs[msgs.length - 1] = { ...last, streaming: false }
        return { ...conv, messages: msgs }
      })
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleSelectPrompt(promptText) {
    setInput(promptText)
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col h-full mnemo-ambient-bg">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-[#E8E1EF] bg-white/75 backdrop-blur-md px-6 py-4">
        <h1 className="text-sm font-semibold text-[#34304F]">
          {conversation?.title || 'Chat with Mnemo'}
        </h1>
        <p className="text-xs text-[#777093] mt-0.5">Ask anything from your saved memories</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
        {messages.length === 0 && !loading && (
          <EmptyState onSelectPrompt={handleSelectPrompt} />
        )}

        {messages.map((msg, i) =>
          msg.role === 'user' ? (
            <UserMessage key={i} content={msg.content} />
          ) : (
            <AssistantMessage
              key={i}
              content={msg.content}
              sources={msg.sources}
              streaming={msg.streaming}
              elapsedMs={msg.streaming ? now - msg.startedAt : msg.elapsedMs}
            />
          )
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-50/90 border border-red-200 text-red-600 text-sm rounded-2xl px-4 py-3 max-w-md shadow-xs">
              {error}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 border-t border-[#E8E1EF] bg-white/75 backdrop-blur-md px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3 mnemo-input rounded-2xl px-4 py-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Mnemo something..."
              rows={1}
              className="flex-1 bg-transparent resize-none outline-none text-sm text-[#34304F] placeholder-[#9A93B2]"
              style={{ maxHeight: '8rem', overflowY: 'auto' }}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex-shrink-0 w-9 h-9 rounded-xl mnemo-btn-primary flex items-center justify-center"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <p className="text-[11px] text-[#777093]/75 text-center mt-2">
            Enter to send &middot; Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}

const SAMPLE_PROMPTS = [
  'Summarize my recent lecture notes',
  'What key concepts should I review today?',
  'Connect ideas across my saved articles',
]

function EmptyState({ onSelectPrompt }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[24rem] py-8 px-4 animate-mnemo-fade-up">
      <div className="relative w-full max-w-xl rounded-3xl mnemo-hero-bg px-6 sm:px-10 py-10 text-center overflow-hidden border border-white/60 shadow-md">
        {/* Ambient decorative lighting & subtle particles */}
        <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-[#C2C9ED]/35 blur-2xl" />
        <span className="pointer-events-none absolute top-7 left-10 w-1.5 h-1.5 rounded-full bg-white/70" />
        <span className="pointer-events-none absolute top-14 right-14 w-2 h-2 rounded-full bg-white/55" />
        <span className="pointer-events-none absolute bottom-10 left-16 w-1.5 h-1.5 rounded-full bg-white/60" />

        <div className="relative flex flex-col items-center">
          <img
            src="/mnemo-logo-full.png"
            alt="Mnemo"
            className="h-28 sm:h-32 w-auto object-contain mb-4 animate-mnemo-float"
          />
          <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight mb-2">
            What&apos;s on your mind?
          </h2>
          <p className="text-sm text-white/90 max-w-md leading-relaxed mb-6">
            Ask Mnemo anything from your saved memories — lecture notes, articles, PDFs, or videos you&apos;ve ingested.
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            {SAMPLE_PROMPTS.map(prompt => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSelectPrompt(prompt)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/85 hover:bg-white text-[#34304F] border border-white/70 shadow-xs transition-all hover:-translate-y-0.5"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function UserMessage({ content }) {
  return (
    <div className="flex justify-end max-w-3xl mx-auto w-full">
      <div className="max-w-xl bg-gradient-to-br from-[#9880BE] to-[#7E8FD8] text-white rounded-2xl rounded-tr-md px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-sm">
        {content}
      </div>
    </div>
  )
}

function AssistantMessage({ content, sources, streaming, elapsedMs }) {
  return (
    <div className="flex justify-start max-w-3xl mx-auto w-full">
      <div className="max-w-2xl space-y-2.5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-white/90 border border-[#E8E1EF] flex items-center justify-center flex-shrink-0 mt-0.5 overflow-hidden shadow-xs">
            <img src="/mnemo-symbol.png" alt="Mnemo" className="w-6 h-6 object-contain" />
          </div>
          <div className="mnemo-card rounded-2xl rounded-tl-md px-4 py-3 text-sm text-[#34304F] leading-relaxed markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
              {content}
            </ReactMarkdown>
            {streaming && (
              <span className="inline-flex gap-1 items-center ml-1 align-middle">
                <span className="w-1.5 h-1.5 bg-[#BBAACD] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-[#C5B0CF] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-[#AEB9E5] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
            )}
          </div>
        </div>

        {typeof elapsedMs === 'number' && (
          <p className="ml-11 text-xs text-[#777093]">
            {streaming ? 'Thinking' : 'Responded in'} {(elapsedMs / 1000).toFixed(1)}s
          </p>
        )}

        {sources && sources.length > 0 && (
          <div className="ml-11 flex flex-wrap gap-2">
            {sources.map((source, i) => (
              <SourceChip key={i} source={source} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SourceChip({ source, index }) {
  const title = source.metadata?.title || `Source ${index + 1}`
  const score = (source.score * 100).toFixed(0)
  const contentType = source.metadata?.content_type || 'note'
  const emoji = { note: '📝', article: '📄', youtube: '▶️', pdf: '📋', leetcode: '💻' }[contentType] || '📝'

  return (
    <div
      title={source.text}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/85 border border-[#E8E1EF] text-[#34304F] rounded-full text-xs font-medium cursor-default hover:bg-[#F3F1F7] transition-colors shadow-2xs"
    >
      <span>{emoji}</span>
      <span className="truncate max-w-28">{title}</span>
      <span className="text-[#777093] font-normal">{score}%</span>
    </div>
  )
}
