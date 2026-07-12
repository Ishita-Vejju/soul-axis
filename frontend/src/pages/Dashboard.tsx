import { useEffect, useState } from 'react'
import { getDashboard, logMood } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

// Curated daily quotes
const QUOTES = [
  { text: "The secret of your future is hidden in your daily routine.", author: "Mike Murdock" },
  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Aristotle" },
  { text: "Your focus determines your reality.", author: "Qui-Gon Jinn" },
  { text: "The soul is dyed the color of its thoughts.", author: "Marcus Aurelius" },
  { text: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
  { text: "Well begun is half done.", author: "Aristotle" },
  { text: "Do not look back; you are not going that way.", author: "Zen proverb" }
]

const GAME_WORDS = ["RED", "BLUE", "GREEN", "YELLOW"]
const GAME_COLORS = [
  { name: "RED", value: "#EF4444" },
  { name: "BLUE", value: "#3B82F6" },
  { name: "GREEN", value: "#10B981" },
  { name: "YELLOW", value: "#F59E0B" }
]

export default function Dashboard() {
  const [data, setData] = useState<any>(null)
  const { user } = useAuth()
  
  // Quote State
  const [quote, setQuote] = useState({ text: '', author: '' })

  // Mood Board State
  const [selectedEmoji, setSelectedEmoji] = useState('🧘')
  const [moodScore, setMoodScore] = useState(7)
  const [moodLogged, setMoodLogged] = useState(false)
  const [loggingMood, setLoggingMood] = useState(false)

  // Brain Game State
  const [gameActive, setGameActive] = useState(false)
  const [gameScore, setGameScore] = useState(0)
  const [gameTimeLeft, setGameTimeLeft] = useState(15)
  const [gameWord, setGameWord] = useState('')
  const [gameColor, setGameColor] = useState<any>(null)
  const [gameHighScore, setGameHighScore] = useState(() => {
    const hs = localStorage.getItem('sa_stroop_hs')
    return hs ? parseInt(hs) : 0
  })
  const [gameMode, setGameMode] = useState<'select' | 'stroop' | 'memory' | 'math'>('select')

// Memory Match state
const MEMORY_EMOJIS = ['🔥', '💧', '🌙', '⭐', '🎯', '🌿']
const [memoryCards, setMemoryCards] = useState<any[]>([])
const [flippedCards, setFlippedCards] = useState<number[]>([])
const [matchedCards, setMatchedCards] = useState<number[]>([])
const [memoryMoves, setMemoryMoves] = useState(0)
const [memoryWon, setMemoryWon] = useState(false)
const [memoryBestMoves, setMemoryBestMoves] = useState<number | null>(() => {
  const hs = localStorage.getItem('sa_memory_hs')
  return hs ? parseInt(hs) : null
})

// Math Quiz state
const MATH_TOTAL_QUESTIONS = 10
const [mathQuestion, setMathQuestion] = useState<any>(null)
const [mathOptions, setMathOptions] = useState<number[]>([])
const [mathScore, setMathScore] = useState(0)
const [mathQuestionNum, setMathQuestionNum] = useState(0)
const [mathFeedback, setMathFeedback] = useState<{ idx: number, correct: boolean } | null>(null)
const [mathHighScore, setMathHighScore] = useState(() => {
  const hs = localStorage.getItem('sa_math_hs')
  return hs ? parseInt(hs) : 0
})

  useEffect(() => {
    loadDashboard()
    // Select daily quote based on the day of the month
    const day = new Date().getDate()
    setQuote(QUOTES[day % QUOTES.length])
  }, [])

  const loadDashboard = async () => {
    try {
      const res = await getDashboard()
      setData(res.data)
    } catch (err) {
      console.error('Failed to load dashboard data', err)
    }
  }

  // Handle Daily Mood Logging
  const handleMoodSubmit = async () => {
    setLoggingMood(true)
    const todayStr = new Date().toISOString().split('T')[0]
    try {
      await logMood({
        date: todayStr,
        mood_score: moodScore,
        mood_emoji: selectedEmoji
      })
      setMoodLogged(true)
      setTimeout(() => setMoodLogged(false), 3000)
    } catch (err) {
      console.error('Failed to log mood', err)
    } finally {
      setLoggingMood(false)
    }
  }

  // Brain Game Logic
  const startBrainGame = () => {
    setGameMode('stroop')
    setGameActive(true)
    setGameScore(0)
    setGameTimeLeft(15)
    generateGameRound()
  }

  const generateGameRound = () => {
    const randomWord = GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)]
    const randomColor = GAME_COLORS[Math.floor(Math.random() * GAME_COLORS.length)]
    setGameWord(randomWord)
    setGameColor(randomColor)
  }

  const handleGameAnswer = (colorName: string) => {
    if (colorName === gameColor.name) {
      setGameScore(prev => prev + 1)
    } else {
      // Small penalty or flash screen red (can omit for simplicity)
    }
    generateGameRound()
  }
  // Memory Match Logic
const startMemoryGame = () => {
  const deck = [...MEMORY_EMOJIS, ...MEMORY_EMOJIS]
    .map((emoji, i) => ({ id: i, emoji }))
    .sort(() => Math.random() - 0.5)
  setMemoryCards(deck)
  setFlippedCards([])
  setMatchedCards([])
  setMemoryMoves(0)
  setMemoryWon(false)
  setGameMode('memory')
}

const handleCardClick = (idx: number) => {
  if (flippedCards.length === 2) return
  if (flippedCards.includes(idx) || matchedCards.includes(idx)) return

  const newFlipped = [...flippedCards, idx]
  setFlippedCards(newFlipped)

  if (newFlipped.length === 2) {
    const movesCount = memoryMoves + 1
    setMemoryMoves(movesCount)
    const [first, second] = newFlipped

    if (memoryCards[first].emoji === memoryCards[second].emoji) {
      const newMatched = [...matchedCards, first, second]
      setMatchedCards(newMatched)
      setFlippedCards([])

      if (newMatched.length === memoryCards.length) {
        setMemoryWon(true)
        if (!memoryBestMoves || movesCount < memoryBestMoves) {
          setMemoryBestMoves(movesCount)
          localStorage.setItem('sa_memory_hs', movesCount.toString())
        }
      }
    } else {
      setTimeout(() => setFlippedCards([]), 800)
    }
  }
}

// Math Quiz Logic
const generateMathQuestion = () => {
  const ops = ['+', '-', '×']
  const op = ops[Math.floor(Math.random() * ops.length)]
  let a = 0, b = 0, answer = 0

  if (op === '+') {
    a = Math.floor(Math.random() * 50) + 1
    b = Math.floor(Math.random() * 50) + 1
    answer = a + b
  } else if (op === '-') {
    a = Math.floor(Math.random() * 50) + 25
    b = Math.floor(Math.random() * 25) + 1
    answer = a - b
  } else {
    a = Math.floor(Math.random() * 12) + 1
    b = Math.floor(Math.random() * 12) + 1
    answer = a * b
  }

  const options = new Set<number>([answer])
  while (options.size < 4) {
    const offset = Math.floor(Math.random() * 10) - 5
    const fake = answer + offset
    if (fake !== answer) options.add(fake)
  }

  setMathQuestion({ a, b, op, answer })
  setMathOptions(Array.from(options).sort(() => Math.random() - 0.5))
  setMathFeedback(null)
}

const startMathGame = () => {
  setMathScore(0)
  setMathQuestionNum(0)
  generateMathQuestion()
  setGameMode('math')
}

const handleMathAnswer = (option: number, idx: number) => {
  if (mathFeedback) return
  const correct = option === mathQuestion.answer
  setMathFeedback({ idx, correct })

  const updatedScore = correct ? mathScore + 1 : mathScore
  if (correct) setMathScore(updatedScore)

  setTimeout(() => {
    const nextNum = mathQuestionNum + 1
    setMathQuestionNum(nextNum)

    if (nextNum >= MATH_TOTAL_QUESTIONS) {
      if (updatedScore > mathHighScore) {
        setMathHighScore(updatedScore)
        localStorage.setItem('sa_math_hs', updatedScore.toString())
      }
      setGameMode('select')
    } else {
      generateMathQuestion()
    }
  }, 700)
}
   

  // Replace the Stroop timer useEffect with:
  useEffect(() => {
    let timer: any
    if (gameActive && gameTimeLeft > 0) {
      timer = setTimeout(() => {
        setGameTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (gameActive && gameTimeLeft === 0) {
      setGameActive(false)
      setGameMode('select')
      if (gameScore > gameHighScore) {
        setGameHighScore(gameScore)
        localStorage.setItem('sa_stroop_hs', gameScore.toString())
      }
    }
    return () => clearTimeout(timer)
  }, [gameActive, gameTimeLeft])

  return (
    <Layout>
      <div className="max-w-5xl space-y-8 pb-12 font-body selection:bg-purple/20">
        
        {/* Header Greeting */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gradient-to-r from-surface/50 to-void border border-border rounded-[2rem] p-6 sm:p-8 relative overflow-hidden gap-4 shadow-xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-purple/10 border border-purple/20 flex items-center justify-center text-4xl shadow-inner select-none animate-pulse">
              {user?.avatar_emoji || '🧘'}
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-mono text-glow">
                Good {getTimeOfDay()},
              </p>
              <h1 className="text-3xl font-bold text-white font-display mt-0.5">
                {user?.username || 'Explorer'}
              </h1>
            </div>
          </div>
          {data && (
            <div className="flex gap-4 border-l-0 sm:border-l border-border/80 pl-0 sm:pl-6">
              <div className="text-left">
                <p className="text-[10px] text-fog uppercase tracking-wider font-semibold">Today's Alignment</p>
                <p className="font-mono text-lg font-bold text-purple">{data.completed_today} / {data.total_habits}</p>
              </div>
              <div className="text-left border-l border-border/50 pl-4">
                <p className="text-[10px] text-fog uppercase tracking-wider font-semibold">Current Best Streak</p>
                <p className="font-mono text-lg font-bold text-amber">{data.best_streak} days</p>
              </div>
            </div>
          )}
        </div>

        {/* Dashboard Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* LEFT AREA: Stats, Quote, Mood Board (8 Columns) */}
          <div className="md:col-span-8 space-y-6">
            
            {/* Stat Cards Row */}
            {data && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Completion Today', value: `${data.completed_today}/${data.total_habits}`, color: '#7C3AED', desc: 'goals hit' },
                  { label: 'Week Rate', value: `${data.week_completion_rate}%`, color: '#F59E0B', desc: 'weekly average' },
                  { label: 'Tracking Habits', value: data.total_habits, color: '#10B981', desc: 'active routes' },
                ].map((s) => (
                  <div key={s.label} className="bg-surface/50 border border-border rounded-2xl p-5 hover:-translate-y-1 transition-all duration-300 shadow-md">
                    <p className="text-[10px] text-fog uppercase tracking-wider font-semibold mb-2">{s.label}</p>
                    <p className="font-mono text-3xl font-bold" style={{ color: s.color }}>{s.value}</p>
                    <p className="text-[10px] text-fog font-medium mt-1 uppercase tracking-wider">{s.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Daily Quote Card */}
            <div className="bg-surface/40 border border-border/60 rounded-3xl p-6 relative overflow-hidden shadow-inner">
              <span className="text-4xl absolute -top-2 -left-2 text-purple/10 font-display select-none">“</span>
              <p className="text-mist font-medium italic text-base leading-relaxed pl-4 font-body">
                "{quote.text}"
              </p>
              <p className="text-xs text-glow font-mono text-right mt-2 uppercase tracking-wider">
                — {quote.author}
              </p>
            </div>

            {/* Mood Board Selector */}
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xl space-y-4 relative">
              <div className="flex justify-between items-center pb-2 border-b border-border/50">
                <h3 className="font-display font-bold text-white text-base">Mood Board</h3>
                <span className="text-[10px] text-glow font-mono uppercase tracking-wider">Today's Balance</span>
              </div>
              <p className="text-xs text-fog">Log your general state of mind to build correlations in your Analytics:</p>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { emoji: '☀️', label: 'Radiating' },
                  { emoji: '🧘', label: 'Calm' },
                  { emoji: '⚡', label: 'Productive' },
                  { emoji: '🎯', label: 'Focused' },
                  { emoji: '🌒', label: 'Reflective' },
                  { emoji: '🌧️', label: 'Venting' },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setSelectedEmoji(item.emoji)}
                    className={`flex flex-col items-center p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      selectedEmoji === item.emoji
                        ? 'border-purple bg-purple/10 text-white scale-[1.03]'
                        : 'border-border bg-void/50 hover:bg-border text-fog'
                    }`}
                  >
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="text-[9px] mt-1 font-semibold uppercase tracking-wider truncate w-full text-center">{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between pt-2">
                <div className="flex-1 w-full space-y-1">
                  <div className="flex justify-between text-xs font-mono text-fog">
                    <span>Melancholy (1)</span>
                    <span className="text-glow font-bold">Score: {moodScore}/10</span>
                    <span>Radiating (10)</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={moodScore}
                    onChange={e => setMoodScore(Number(e.target.value))}
                    className="w-full accent-purple mt-1.5"
                  />
                </div>
                <button
                  onClick={handleMoodSubmit}
                  disabled={loggingMood}
                  className="bg-purple hover:bg-glow disabled:bg-purple/40 text-white text-xs font-semibold uppercase tracking-wider font-mono px-6 py-3.5 rounded-xl transition-all w-full sm:w-auto flex items-center justify-center cursor-pointer border-0 shadow-md shadow-purple/10"
                >
                  {loggingMood ? 'Logging...' : moodLogged ? '✓ Mood Logged!' : 'Commit Mood'}
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT AREA: Missed Habits & Stroop Brain Game (4 Columns) */}
          <div className="md:col-span-4 space-y-6">

            {/* Yesterday's Missed Habits */}
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xl space-y-4">
              <div className="pb-2 border-b border-border/50">
                <h3 className="font-display font-bold text-white text-base">Forgotten Paths</h3>
                <p className="text-[10px] text-fog uppercase tracking-wider font-mono mt-0.5">Missed yesterday</p>
              </div>

              {data?.missed_yesterday && data.missed_yesterday.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {data.missed_yesterday.map((h: any) => (
                    <div key={h.id} className="flex items-center gap-3 p-3 bg-void/40 border border-border/60 rounded-xl">
                      <span className="text-lg w-8 h-8 rounded-lg bg-surface flex items-center justify-center border border-border shadow-inner" style={{ color: h.color }}>
                        {h.icon}
                      </span>
                      <span className="text-xs font-semibold text-mist truncate">{h.name}</span>
                    </div>
                  ))}
                  <p className="text-[10px] text-amber italic font-medium pt-1">
                    "Yesterday was a lesson. Make today the correction."
                  </p>
                </div>
              ) : (
                <div className="text-center py-4 bg-void/20 rounded-2xl border border-dashed border-border">
                  <span className="text-2xl block mb-1">🛡️</span>
                  <p className="text-xs text-glow font-semibold font-display">Zero missed yesterday!</p>
                  <p className="text-[10px] text-fog mt-0.5">Your axis was perfectly aligned.</p>
                </div>
              )}
            </div>

            {/* Stroop Cognitive Focus Game */}
            {/* Brain Games */}
              <div className="bg-surface border border-border rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden">
                <div className="pb-2 border-b border-border/50">
                  <h3 className="font-display font-bold text-white text-base">Axis Alignment</h3>
                  <p className="text-[10px] text-fog uppercase tracking-wider font-mono mt-0.5">Brain training games</p>
                </div>

                {gameMode === 'select' && (
                  <div className="space-y-3">
                    {/* Stroop */}
                    <button
                      onClick={startBrainGame}
                      className="w-full text-left p-3 bg-void/40 hover:bg-void/70 border border-border/60 hover:border-purple/40 rounded-xl transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-mist">🧠 Stroop Focus</p>
                        <p className="text-[10px] text-fog mt-0.5">Match the font color, not the word</p>
                      </div>
                      {gameHighScore > 0 && (
                        <span className="text-[10px] text-glow font-mono font-bold bg-purple/10 px-2 py-0.5 rounded">
                          HS: {gameHighScore}
                        </span>
                      )}
                    </button>

                    {/* Memory Match */}
                    <button
                      onClick={startMemoryGame}
                      className="w-full text-left p-3 bg-void/40 hover:bg-void/70 border border-border/60 hover:border-purple/40 rounded-xl transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-mist">🎴 Memory Match</p>
                        <p className="text-[10px] text-fog mt-0.5">Find all matching pairs</p>
                      </div>
                      {memoryBestMoves && (
                        <span className="text-[10px] text-glow font-mono font-bold bg-purple/10 px-2 py-0.5 rounded">
                          Best: {memoryBestMoves}
                        </span>
                      )}
                    </button>

                    {/* Math Quiz */}
                    <button
                      onClick={startMathGame}
                      className="w-full text-left p-3 bg-void/40 hover:bg-void/70 border border-border/60 hover:border-purple/40 rounded-xl transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-mist">🔢 Math Quiz</p>
                        <p className="text-[10px] text-fog mt-0.5">10 quick arithmetic questions</p>
                      </div>
                      {mathHighScore > 0 && (
                        <span className="text-[10px] text-glow font-mono font-bold bg-purple/10 px-2 py-0.5 rounded">
                          HS: {mathHighScore}/10
                        </span>
                      )}
                    </button>
                  </div>
                )}

                {gameMode === 'stroop' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs font-mono text-fog">
                      <span>Time: <strong className="text-amber">{gameTimeLeft}s</strong></span>
                      <span>Score: <strong className="text-purple">{gameScore}</strong></span>
                    </div>
                    <div className="h-20 bg-void/80 border border-border rounded-2xl flex items-center justify-center shadow-inner">
                      <p className="text-3xl font-display font-bold tracking-widest uppercase select-none" style={{ color: gameColor?.value }}>
                        {gameWord}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {GAME_COLORS.map(c => (
                        <button
                          key={c.name}
                          onClick={() => handleGameAnswer(c.name)}
                          className="bg-surface hover:bg-border/80 text-mist text-[10px] font-semibold tracking-wider font-mono py-3 rounded-xl border border-border/80 cursor-pointer hover:border-purple/40 transition-colors"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {gameMode === 'memory' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs font-mono text-fog">
                      <span>Moves: <strong className="text-purple">{memoryMoves}</strong></span>
                      {memoryWon && <span className="text-glow font-bold">✓ Solved!</span>}
                    </div>
                    <div className="grid grid-cols-4 gap-2 justify-center">
                      {memoryCards.map((card, idx) => {
                        const isFlipped = flippedCards.includes(idx) || matchedCards.includes(idx)
                        const isMatched = matchedCards.includes(idx)
                        return (
                          <div
                            key={card.id}
                            onClick={() => handleCardClick(idx)}
                            className={`game-card ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''}`}
                          >
                            <div className="card-face card-front">❓</div>
                            <div className="card-face card-back">{card.emoji}</div>
                          </div>
                        )
                      })}
                    </div>
                    {memoryWon && (
                      <button
                        onClick={() => setGameMode('select')}
                        className="w-full bg-purple hover:bg-glow text-white text-xs font-semibold uppercase tracking-wider font-mono py-2.5 rounded-xl transition-all cursor-pointer border-0"
                      >
                        Back to Games
                      </button>
                    )}
                  </div>
                )}

                {gameMode === 'math' && mathQuestion && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs font-mono text-fog">
                      <span>Q: <strong className="text-amber">{mathQuestionNum + 1}/{MATH_TOTAL_QUESTIONS}</strong></span>
                      <span>Score: <strong className="text-purple">{mathScore}</strong></span>
                    </div>
                    <div className="math-display">
                      {mathQuestion.a} {mathQuestion.op} {mathQuestion.b}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {mathOptions.map((opt, idx) => {
                        let cls = 'math-option'
                        if (mathFeedback?.idx === idx) {
                          cls += mathFeedback.correct ? ' correct' : ' wrong'
                        }
                        return (
                          <button key={idx} className={cls} onClick={() => handleMathAnswer(opt, idx)}>
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

          </div>

        </div>

      </div>
    </Layout>
  )
}

function getTimeOfDay() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}