import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { login } from '../auth'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/feed'

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative h-full mnemo-hero-bg flex items-center justify-center p-6 overflow-y-auto">
      {/* Subtle ambient glow & particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/25 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#C2C9ED]/40 blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm px-7 py-8 rounded-3xl bg-white/88 backdrop-blur-md border border-white/70 shadow-lg animate-mnemo-fade-up">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-full rounded-2xl mnemo-hero-bg px-6 py-4 mb-5 flex justify-center shadow-xs">
            <img
              src="/mnemo-logo-full.png"
              alt="Mnemo"
              className="h-24 w-auto object-contain animate-mnemo-float"
            />
          </div>
          <h1 className="text-xl font-semibold text-[#34304F] tracking-tight">Owner access</h1>
          <p className="text-sm text-[#777093] mt-1">
            Enter your password to add or manage memories.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl px-3.5 py-2.5 text-sm border bg-red-50/90 border-red-200 text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            required
            autoFocus
            className="w-full px-4 py-2.5 rounded-xl text-sm mnemo-input"
          />
          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-2.5 rounded-xl text-sm font-semibold mnemo-btn-primary"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
