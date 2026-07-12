import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { login, register, getPublicStats } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [isRegister, setIsRegister] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<any>({
    active_users: null,
    habits_tracked: null,
    page_views: null,
    insights_generated: null,
  })

  const { setAuth } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    getPublicStats()
      .then((res) => {
        setStats(res.data)
      })
      .catch((err) => console.error('Failed to load public stats', err))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.')
      return
    }

    setLoading(true)
    try {
      if (isRegister) {
        const res = await register({ username, password })
        setAuth(res.data.user, res.data.access_token)
      } else {
        const res = await login({ username, password })
        setAuth(res.data.user, res.data.access_token)
      }
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const scrollToAuth = () => {
    const el = document.getElementById('auth-section')
    el?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-void text-mist overflow-x-hidden relative font-body selection:bg-purple/30 selection:text-white">
      {/* Decorative ambient blur elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-glow/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[40%] right-[15%] w-[30%] h-[30%] bg-amber/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Navigation Header */}
      <header className="max-w-6xl mx-auto px-6 pt-2 pb-0 flex justify-between items-end relative z-20">
        <div className="flex items-center -ml-4 sm:-ml-8 -mb-2 sm:-mb-4"> 
          {/* -ml-8 pulls the emblem flush left; -mb-4 tucks the bottom canvas away */}
          <img 
            src="/Main logo1.png" 
            alt="Soul Axis Logo" 
            className="h-20 sm:h-36 w-auto object-contain" 
          />
        </div>
        <button
          onClick={scrollToAuth}
          className="border border-border hover:border-purple/80 hover:bg-purple/5 text-white text-xs font-semibold uppercase tracking-wider font-mono px-5 py-2.5 rounded-xl transition-all duration-300 shadow-sm mb-4 sm:mb-6"
        >
          Sign In
        </button>
      </header>

      {/* HERO SECTION */}
      <main className="max-w-6xl mx-auto px-6 pt-4 pb-24 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start pt-4 min-h-[70vh]">
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-8 pt-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="space-y-4"
            >
              <span className="inline-block mb-6 text-xs uppercase tracking-[0.24em] font-mono text-glow font-bold bg-purple/10 px-4 py-2 rounded-full border border-purple/20">
                ✧ Meet your own standards Track your progress
              </span>
              <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white font-display tracking-tight leading-[1.05]">
                Align Your Day, <br />
                <span className="bg-gradient-to-r from-purple via-glow to-amber bg-clip-text text-transparent">
                  Vibrate in Harmony.
                </span>
              </h1>
              <p className="text-fog text-base sm:text-lg max-w-xl leading-relaxed pt-2 font-body">
                Welcome to Soul Axis. A high-end emotional space built to map how your daily habits shape your mood, unlock relational analysis, and vent your thoughts.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="flex flex-wrap gap-4"
            >
              <button
                onClick={scrollToAuth}
                className="bg-purple hover:bg-glow hover:scale-[1.02] text-white font-semibold px-8 py-4 rounded-2xl transition-all shadow-lg shadow-purple/20 font-display text-sm tracking-wide cursor-pointer"
              >
                Get Started Free
              </button>
              <a
                href="#what-is-it"
                className="bg-surface/50 border border-border hover:border-purple/40 hover:text-white px-8 py-4 rounded-2xl transition-all font-display text-sm tracking-wide flex items-center justify-center"
              >
                Learn More
              </a>
            </motion.div>

            {/* Real-time stats display */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="pt-8 border-t border-border/50 max-w-lg grid grid-cols-2 sm:grid-cols-4 gap-6"
            >
              {[
                { label: 'Page Views', key: 'page_views' },
                { label: 'Active Users', key: 'active_users' },
                { label: 'Habits Tracked', key: 'habits_tracked' },
                { label: 'Insights Generated', key: 'insights_generated' },
              ].map((item) => {
                const val = stats[item.key]
                return (
                  <div key={item.label} className="space-y-1">
                    <p className="font-mono text-2xl font-bold text-white tracking-tight h-8">
                      {val !== null && val !== undefined ? val.toLocaleString() : '-'}
                    </p>
                    <p className="text-[10px] text-fog uppercase tracking-wider font-semibold">
                      {item.label}
                    </p>
                  </div>
                )
              })}
            </motion.div>
          </div>

          {/* Hero Right Auth Container */}
          <div id="auth-section" className="lg:col-span-5 relative">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple/30 to-glow/30 rounded-[2.5rem] blur-xl opacity-30 group-hover:opacity-100 transition duration-1000" />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="relative bg-surface/70 border border-border backdrop-blur-xl rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-6"
            >
              <div className="text-center space-y-1">
                <h3 className="font-display text-2xl font-bold text-white">
                  {isRegister ? 'Begin the Alignment' : 'Welcome Back'}
                </h3>
                <p className="text-xs text-fog font-body">
                  {isRegister ? (
                    <>
                      Already have an account?{' '}
                      <button
                        onClick={() => {
                          setIsRegister(false)
                          setError('')
                        }}
                        className="text-glow hover:underline cursor-pointer bg-transparent border-0 p-0 font-semibold"
                      >
                        Login here
                      </button>
                    </>
                  ) : (
                    <>
                      Don't have an account?{' '}
                      <button
                        onClick={() => {
                          setIsRegister(true)
                          setError('')
                        }}
                        className="text-glow hover:underline cursor-pointer bg-transparent border-0 p-0 font-semibold"
                      >
                        Sign up here
                      </button>
                    </>
                  )}
                </p>
              </div>

              {/* Toggle switch inside auth card */}
              <div className="flex bg-void p-1 rounded-xl relative border border-border">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false)
                    setError('')
                  }}
                  className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider font-mono rounded-lg transition-all relative z-10 ${
                    !isRegister ? 'text-white font-bold' : 'text-fog hover:text-mist'
                  } bg-transparent border-0 cursor-pointer`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true)
                    setError('')
                  }}
                  className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider font-mono rounded-lg transition-all relative z-10 ${
                    isRegister ? 'text-white font-bold' : 'text-fog hover:text-mist'
                  } bg-transparent border-0 cursor-pointer`}
                >
                  Create Account
                </button>
                {/* Sliding background */}
                <motion.div
                  className="absolute top-1 bottom-1 left-1 bg-purple rounded-lg shadow-md"
                  animate={{
                    x: isRegister ? '100%' : '0%',
                  }}
                  style={{
                    width: 'calc(50% - 8px)',
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-fog uppercase tracking-widest font-mono font-semibold">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-void/80 border border-border rounded-xl px-4 py-3 text-mist outline-none focus:border-purple/80 transition-all font-body text-sm"
                    placeholder="ZenMaster"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-fog uppercase tracking-widest font-mono font-semibold">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-void/80 border border-border rounded-xl px-4 py-3 text-mist outline-none focus:border-purple/80 transition-all font-body text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>

                {error && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-red-400 text-xs text-center font-semibold pt-1 font-body"
                  >
                    {error}
                  </motion.p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-purple hover:bg-glow disabled:bg-purple/40 text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-purple/20 font-display text-sm tracking-wide mt-4 flex items-center justify-center cursor-pointer border-0"
                >
                  {loading ? (
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : isRegister ? (
                    'Register Account'
                  ) : (
                    'Align Focus & Login'
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </main>

      {/* WHAT IS SOUL AXIS SECTION */}
      <section id="what-is-it" className="py-24 border-t border-border bg-surface/20 relative z-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs uppercase tracking-widest font-mono text-purple font-bold">
              Utilities & Mechanics
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-white">
              What is Soul Axis for?
            </h2>
            <p className="text-fog text-sm leading-relaxed font-body">
              We have many goals to achieve and many emotions to vent. Soul Axis provides structured tools to record, track, and correlate your behavioral patterns.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Features */}
            <div className="bg-surface/50 border border-border rounded-3xl p-8 space-y-4 hover:border-purple/30 transition-all duration-300 group">
              <div className="w-12 h-12 bg-purple/10 border border-purple/20 text-purple rounded-2xl flex items-center justify-center text-2xl group-hover:bg-purple group-hover:text-white transition-colors duration-300">
                ▣
              </div>
              <h3 className="font-display font-bold text-white text-lg">Grouped Habits</h3>
              <p className="text-fog text-sm leading-relaxed font-body">
                Organize habits by time of day (Morning, Afternoon, Evening). Set visual priorities with customizable regular and pastel colors mapped across entire cards.
              </p>
            </div>

            <div className="bg-surface/50 border border-border rounded-3xl p-8 space-y-4 hover:border-glow/30 transition-all duration-300 group">
              <div className="w-12 h-12 bg-glow/10 border border-glow/20 text-glow rounded-2xl flex items-center justify-center text-2xl group-hover:bg-glow group-hover:text-white transition-colors duration-300">
                ◉
              </div>
              <h3 className="font-display font-bold text-white text-lg">Interactive Book Journal</h3>
              <p className="text-fog text-sm leading-relaxed font-body">
                Flip open a customized virtual book with page turning animations, editable grids, and drag-and-drop emotional stickers to decorate your daily reflections.
              </p>
            </div>

            <div className="bg-surface/50 border border-border rounded-3xl p-8 space-y-4 hover:border-amber/30 transition-all duration-300 group">
              <div className="w-12 h-12 bg-amber/10 border border-amber/20 text-amber rounded-2xl flex items-center justify-center text-2xl group-hover:bg-amber group-hover:text-white transition-colors duration-300">
                ◈
              </div>
              <h3 className="font-display font-bold text-white text-lg">Deep Data Analytics</h3>
              <p className="text-fog text-sm leading-relaxed font-body">
                Unlock relational charts measuring how daily completed goals boost your mood averages, view streak calendars, and export full reports in a professional layout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border text-center text-xs text-fog relative z-10">
        <p className="font-body">© 2026 Soul Axis. Dedicated to high-end self optimization.</p>
      </footer>
    </div>
  )
}