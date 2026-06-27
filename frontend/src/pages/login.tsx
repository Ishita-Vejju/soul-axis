import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { login, register } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [mode, setMode] = useState<'login'|'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setAuth } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async () => {
    setLoading(true); setError('')
    try {
      const fn = mode === 'login' ? login : register
      const res = await fn({ email, password, username })
      setAuth(res.data.user, res.data.access_token)
      navigate('/dashboard')
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-void glow-bg 
                    flex items-center justify-center px-4">
      {/* Background particles — pure CSS */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div key={i}
            className="absolute rounded-full bg-purple opacity-5"
            style={{
              width: `${80 + i * 40}px`,
              height: `${80 + i * 40}px`,
              top: `${10 + i * 15}%`,
              left: `${5 + i * 16}%`,
              filter: 'blur(40px)',
              animation: `pulse ${3 + i}s ease-in-out infinite alternate`
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="mb-10">
          <h1 className="font-display text-4xl font-bold 
                         text-white tracking-tight">
            Soul Axis
          </h1>
          <div className="mt-3 space-y-0.5">
            <p className="font-body text-xs tracking-widest 
                          uppercase text-glow">
              Meet your own Standard.
            </p>
            <p className="font-body text-xs tracking-widest 
                          uppercase text-fog">
              Track what drives you.
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border 
                        rounded-2xl p-8">
          {/* Tab Toggle */}
          <div className="flex bg-void rounded-xl p-1 mb-8">
            {(['login','register'] as const).map(m => (
              <button key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm 
                  font-body font-medium transition-all duration-200
                  ${mode === m 
                    ? 'bg-purple text-white' 
                    : 'text-fog hover:text-mist'}`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div className="space-y-4">
            {mode === 'register' && (
              <Field label="Username" value={username}
                onChange={setUsername} placeholder="yourname" />
            )}
            <Field label="Email" value={email}
              onChange={setEmail} 
              placeholder="you@email.com" type="email" />
            <Field label="Password" value={password}
              onChange={setPassword} 
              placeholder="••••••••" type="password" />
          </div>

          {error && (
            <p className="mt-4 text-red-400 text-sm font-body">
              {error}
            </p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="mt-6 w-full bg-purple hover:bg-glow 
                       text-white font-display font-semibold 
                       py-3 rounded-xl transition-all duration-200
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Loading...' : 
              mode === 'login' ? 'Enter Soul Axis' : 'Begin Journey'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// Reusable field component
function Field({ label, value, onChange, placeholder, type = 'text' }: any) {
  return (
    <div>
      <label className="block text-xs font-body font-medium 
                        text-fog uppercase tracking-wider mb-2">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-void border border-border 
                   rounded-xl px-4 py-3 text-mist font-body
                   placeholder:text-fog/40 outline-none
                   focus:border-purple transition-colors"
      />
    </div>
  )
}