import { useState } from 'react'
import { Routes, Route, NavLink, useNavigate } from 'react-router-dom'
import ChatPage from './pages/ChatPage.jsx'
import FeedPage from './pages/FeedPage.jsx'
import LibraryPage from './pages/LibraryPage.jsx'
import FlashcardsPage from './pages/FlashcardsPage.jsx'
import KeyConceptsPage from './pages/KeyConceptsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'

const NAV_ITEMS = [
  { to: '/', label: 'Chat', icon: <ChatIcon /> },
  { to: '/feed', label: 'Feed', icon: <FeedIcon /> },
  { to: '/library', label: 'Library', icon: <LibraryIcon /> },
  { to: '/flashcards', label: 'Flashcards', icon: <FlashcardsIcon /> },
  { to: '/concepts', label: 'Key Concepts', icon: <ConceptsIcon /> },
]

export default function App() {
  const [conversations, setConversations] = useState([])
  const [activeConvId, setActiveConvId] = useState(null)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  function createNewConversation() {
    const id = Date.now().toString()
    const conv = { id, title: 'New Chat', messages: [] }
    setConversations(prev => [conv, ...prev])
    setActiveConvId(id)
    setMobileOpen(false)
    navigate('/')
    return id
  }

  function updateConversation(id, updater) {
    setConversations(prev => prev.map(c => (c.id === id ? updater(c) : c)))
  }

  const activeConv = conversations.find(c => c.id === activeConvId) || null

  return (
    <div className="flex flex-col md:flex-row h-full mnemo-ambient-bg text-[#34304F]">
      {/* Mobile compact header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-[#E8E1EF] flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/mnemo-symbol.png"
            alt="Mnemo"
            className="w-8 h-8 object-contain flex-shrink-0"
          />
          <span className="font-semibold text-[#34304F] text-base tracking-tight">Mnemo</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Toggle navigation"
          className="p-2 rounded-xl border border-[#E8E1EF] bg-white/80 text-[#34304F] hover:bg-[#F3F1F7] transition-colors"
        >
          <MenuIcon />
        </button>
      </header>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#34304F]/20 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex-shrink-0 bg-white/82 backdrop-blur-md border-r border-[#E8E1EF] flex flex-col transition-all duration-200 ${
          collapsed ? 'md:w-20' : 'md:w-64'
        } w-64 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Brand */}
        <div className={`px-4 py-5 border-b border-[#E8E1EF] flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/mnemo-symbol.png"
              alt="Mnemo"
              className="w-9 h-9 object-contain flex-shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-semibold text-[#34304F] text-base tracking-tight block leading-tight">
                  Mnemo
                </span>
                <p className="text-[11px] text-[#777093] truncate">Personal Memory Engine</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-[#777093] hover:text-[#34304F] hover:bg-[#F3F1F7] transition-colors flex-shrink-0"
          >
            <CollapseIcon collapsed={collapsed} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="px-3 pt-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={collapsed ? label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#D0B6CC]/30 via-[#C5B0CF]/25 to-[#AEB9E5]/30 text-[#34304F] border border-[#E8E1EF] shadow-xs'
                    : 'text-[#777093] hover:bg-[#F3F1F7] hover:text-[#34304F] border border-transparent'
                }`
              }
            >
              {icon}
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* New Chat + history */}
        <div className="px-3 pt-4 pb-4 flex-1 overflow-hidden flex flex-col gap-3">
          <button
            type="button"
            onClick={createNewConversation}
            title={collapsed ? 'New Chat' : undefined}
            className={`w-full flex items-center justify-center ${collapsed ? 'px-2' : 'gap-2 px-3'} py-2.5 rounded-xl text-sm font-medium mnemo-btn-primary`}
          >
            <PlusIcon />
            {!collapsed && <span>New Chat</span>}
          </button>

          {!collapsed && conversations.length > 0 && (
            <div className="overflow-y-auto flex-1 pt-1">
              <p className="text-[11px] font-semibold text-[#777093] uppercase tracking-wider px-2 mb-2">
                Recent
              </p>
              <div className="space-y-1">
                {conversations.map(conv => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id)
                      setMobileOpen(false)
                      navigate('/')
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm truncate transition-colors ${
                      conv.id === activeConvId
                        ? 'bg-[#E8E1EF]/70 text-[#34304F] font-medium'
                        : 'text-[#777093] hover:bg-[#F3F1F7] hover:text-[#34304F]'
                    }`}
                  >
                    {conv.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
        <Routes>
          <Route
            path="/"
            element={
              <ChatPage
                conversation={activeConv}
                onNewConversation={createNewConversation}
                onUpdateConversation={updateConversation}
              />
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/concepts" element={<KeyConceptsPage />} />
        </Routes>
      </main>
    </div>
  )
}

function ChatIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
  )
}

function FeedIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  )
}

function LibraryIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
    </svg>
  )
}

function FlashcardsIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  )
}

function ConceptsIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function CollapseIcon({ collapsed }) {
  return (
    <svg className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  )
}
