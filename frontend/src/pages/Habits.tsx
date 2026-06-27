import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Layout from '../components/Layout'
import { getHabits, createHabit, logHabit, 
         deleteHabit } from '../lib/api'
import { format } from 'date-fns'

const EMOJIS = ['⚡','🧘','📚','💧','🏃','🎯',
                '🌙','☀️','💪','✍️','🎨','🎵']
const COLORS = ['#7C3AED','#2563EB','#059669',
                '#DC2626','#D97706','#DB2777']

export default function Habits() {
  const [habits, setHabits]       = useState<any[]>([])
  const [showAdd, setShowAdd]     = useState(false)
  const [name, setName]           = useState('')
  const [icon, setIcon]           = useState('⚡')
  const [color, setColor]         = useState('#7C3AED')
  const [targetDays, setTargetDays] = useState(21)
  const today = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => { loadHabits() }, [])

  const loadHabits = async () => {
    const res = await getHabits()
    setHabits(res.data)
  }

  const handleAdd = async () => {
    if (!name.trim()) return
    await createHabit({ name, icon, color, target_days: targetDays })
    setShowAdd(false); setName('')
    loadHabits()
  }

  const handleLog = async (habitId: number, completed: boolean) => {
    await logHabit({ habit_id: habitId, completed, date: today })
    loadHabits()
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this habit?')) return
    await deleteHabit(id)
    loadHabits()
  }

  return (
    <Layout>
      <div className="max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Habits
            </h1>
            <p className="font-mono text-xs text-fog mt-1">
              {format(new Date(), 'EEEE, MMMM d')}
            </p>
          </div>
          <button onClick={() => setShowAdd(true)}
            className="bg-purple hover:bg-glow text-white 
                       font-body text-sm px-4 py-2 rounded-xl 
                       transition-all duration-200">
            + Add Habit
          </button>
        </div>

        {/* Habit List */}
        <div className="space-y-3">
          <AnimatePresence>
            {habits.map(habit => {
              const todayLog = habit.logs?.find(
                (l: any) => l.date === today)
              const done = todayLog?.completed

              return (
                <motion.div key={habit.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="card-hover bg-surface border border-border 
                             rounded-2xl p-4 flex items-center gap-4"
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleLog(habit.id, !done)}
                    className={`w-10 h-10 rounded-xl border-2 
                      flex items-center justify-center text-lg
                      transition-all duration-300 flex-shrink-0
                      ${done 
                        ? 'border-transparent text-white scale-95' 
                        : 'border-border hover:border-purple'}`}
                    style={done ? { backgroundColor: habit.color } : {}}
                  >
                    {done ? '✓' : habit.icon}
                  </button>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-body font-medium text-sm
                      ${done ? 'text-fog line-through' : 'text-mist'}`}>
                      {habit.name}
                    </p>
                    <p className="font-mono text-xs text-fog mt-0.5">
                      Target: {habit.target_days} days
                    </p>
                  </div>

                  {/* Color dot */}
                  <div className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: habit.color }} />

                  {/* Delete */}
                  <button onClick={() => handleDelete(habit.id)}
                    className="text-fog hover:text-red-400 
                               transition-colors text-xs opacity-0 
                               group-hover:opacity-100">
                    ✕
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        {/* Add Habit Modal */}
        <AnimatePresence>
          {showAdd && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-void/80 backdrop-blur-sm 
                         z-50 flex items-center justify-center p-4"
              onClick={e => e.target === e.currentTarget && 
                setShowAdd(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-surface border border-border 
                           rounded-2xl p-6 w-full max-w-md"
              >
                <h2 className="font-display font-bold text-white 
                               text-lg mb-6">New Habit</h2>
                
                <input value={name} onChange={e => setName(e.target.value)}
                  placeholder="Habit name..."
                  className="w-full bg-void border border-border 
                             rounded-xl px-4 py-3 text-mist font-body
                             outline-none focus:border-purple 
                             transition-colors mb-4" />

                {/* Emoji picker */}
                <p className="text-xs text-fog font-body 
                              uppercase tracking-wider mb-2">Icon</p>
                <div className="grid grid-cols-6 gap-2 mb-4">
                  {EMOJIS.map(e => (
                    <button key={e} onClick={() => setIcon(e)}
                      className={`text-xl p-2 rounded-lg transition-all
                        ${icon === e 
                          ? 'bg-purple/30 ring-1 ring-purple' 
                          : 'hover:bg-border'}`}>
                      {e}
                    </button>
                  ))}
                </div>

                {/* Color picker */}
                <p className="text-xs text-fog font-body 
                              uppercase tracking-wider mb-2">Color</p>
                <div className="flex gap-2 mb-4">
                  {COLORS.map(c => (
                    <button key={c} onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full transition-all
                        ${color === c ? 'ring-2 ring-white scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>

                {/* Target */}
                <p className="text-xs text-fog font-body 
                              uppercase tracking-wider mb-2">
                  Target Days: {targetDays}
                </p>
                <input type="range" min="7" max="90" 
                  value={targetDays}
                  onChange={e => setTargetDays(Number(e.target.value))}
                  className="w-full accent-purple mb-6" />

                <div className="flex gap-3">
                  <button onClick={() => setShowAdd(false)}
                    className="flex-1 py-2.5 rounded-xl border 
                               border-border text-fog font-body text-sm
                               hover:text-mist transition-colors">
                    Cancel
                  </button>
                  <button onClick={handleAdd}
                    className="flex-1 py-2.5 rounded-xl bg-purple 
                               text-white font-body text-sm font-medium
                               hover:bg-glow transition-colors">
                    Add Habit
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  )
}