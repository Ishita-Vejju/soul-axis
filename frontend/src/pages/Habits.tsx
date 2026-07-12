import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import Layout from '../components/Layout'
import { 
  getHabits, createHabit, logHabit, deleteHabit, 
  getTodos, createTodo, updateTodo, deleteTodo 
} from '../lib/api'

const EMOJIS = ['⚡','🧘','📚','💧','🏃','🎯','🌙','☀️','💪','✍️','🎨','🎵','🌿','🧠','🍵','🚴','🚶','🥗','🍎','🏋️','🏊','🛹','🧘‍♀️','💊','🛌','💻','💼','⏳','📅','📝','📥','📴','🧘‍♂️','🕯️','🪞','🤍','🌱','🧼','🚿','🧹','🍳','🪴','🧺','💰','🛒','🗣️','🐕','🎲','☕','📸']

// 10 custom colors (5 regular, 5 pastel)
const COLOR_OPTIONS = [
  // Regular
  { hex: '#8B5CF6', label: 'Violet' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#EF4444', label: 'Red' },
  { hex: '#EC4899', label: 'Pink' },
  { hex: '#6366F1', label: 'Indigo' },
  // Pastel
  { hex: '#FBCFE8', label: 'Pastel Pink' },
  { hex: '#A7F3D0', label: 'Pastel Green' },
  { hex: '#BFDBFE', label: 'Pastel Blue' },
  { hex: '#E9D5FF', label: 'Pastel Purple' },
  { hex: '#FEF3C7', label: 'Pastel Yellow' }
]

// Default time colors
const DEFAULT_TIME_COLORS: any = {
  morning: '#FEF08A',   // light Yellow
  afternoon: '#FB923C', // orange
  evening: '#60A5FA' ,   // blue
  anytime: '#9a49d1'     // purple
}

export default function Habits() {
  const [habits, setHabits] = useState<any[]>([])
  const [todos, setTodos] = useState<any[]>([])
  const [todoText, setTodoText] = useState('')
  const [todoType, setTodoType] = useState('day') // 'day' | 'week'
  
  // Add Habit Form state
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('⚡')
  const [timeOfDay, setTimeOfDay] = useState('morning') // 'morning' | 'afternoon' | 'evening'
  const [customColor, setCustomColor] = useState<string | null>(null) // null uses time_of_day default
  const [targetDays, setTargetDays] = useState(21)

  const today = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    loadHabits()
    loadTodos()
  }, [])

  const loadHabits = async () => {
    try {
      const res = await getHabits()
      setHabits(res.data)
    } catch (err) {
      console.error('Failed to load habits', err)
    }
  }

  const loadTodos = async () => {
    try {
      const res = await getTodos()
      setTodos(res.data)
    } catch (err) {
      console.error('Failed to load todos', err)
    }
  }

  const handleAddHabit = async () => {
    if (!name.trim()) return
    // If no custom color selected, use the time of day default color
    const selectedColor = customColor || DEFAULT_TIME_COLORS[timeOfDay]
    try {
      await createHabit({
        name,
        icon,
        color: selectedColor,
        target_days: targetDays,
        time_of_day: timeOfDay
      })
      setShowAdd(false)
      setName('')
      setCustomColor(null)
      loadHabits()
    } catch (err) {
      console.error('Failed to create habit', err)
    }
  }

  const handleLogHabit = async (habitId: number, completed: boolean) => {
    try {
      await logHabit({ habit_id: habitId, completed, date: today })
      loadHabits()
    } catch (err) {
      console.error('Failed to log habit', err)
    }
  }

  const handleDeleteHabit = async (id: number) => {
    if (!confirm('Delete this habit path?')) return
    try {
      await deleteHabit(id)
      loadHabits()
    } catch (err) {
      console.error('Failed to delete habit', err)
    }
  }

  // Todos Logic
  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!todoText.trim()) return
    try {
      await createTodo({
        text: todoText,
        type: todoType
      })
      setTodoText('')
      loadTodos()
    } catch (err) {
      console.error('Failed to create todo', err)
    }
  }

  const handleToggleTodo = async (id: number, completed: boolean) => {
    try {
      await updateTodo(id, { completed })
      loadTodos()
    } catch (err) {
      console.error('Failed to toggle todo', err)
    }
  }

  const handleDeleteTodo = async (id: number) => {
    try {
      await deleteTodo(id)
      loadTodos()
    } catch (err) {
      console.error('Failed to delete todo', err)
    }
  }

  // Filter habits by category
  const morningHabits = habits.filter(h => h.time_of_day === 'morning')
  const afternoonHabits = habits.filter(h => h.time_of_day === 'afternoon')
  const eveningHabits = habits.filter(h => h.time_of_day === 'evening')
  const anyTimeHabits = habits.filter(h => h.time_of_day === 'anytime')

  const dailyTodos = todos.filter(t => t.type === 'day')
  const weeklyTodos = todos.filter(t => t.type === 'week')

  return (
    <Layout>
      <div className="max-w-5xl space-y-8 pb-12 font-body selection:bg-purple/20">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-border">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Axis Routines</h1>
            <p className="text-xs text-fog mt-1 uppercase tracking-widest font-mono">
              {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="bg-purple hover:bg-glow text-white font-semibold text-xs uppercase tracking-wider font-mono px-5 py-3 rounded-xl transition-all duration-200 cursor-pointer shadow-md shadow-purple/10 border-0"
          >
            + Create Habit
          </button>
        </div>

        {/* 2-Column Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Habits Sections (8 Columns) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Morning Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/40">
                <span className="text-xl">🌅</span>
                <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">Morning Routines</h3>
                <span className="text-[10px] text-yellow-300 font-mono ml-auto bg-yellow-300/10 px-2 py-0.5 rounded border border-yellow-300/20">It's Morning</span>
              </div>
              {morningHabits.length === 0 ? (
                <p className="text-xs text-fog italic py-2">No morning habits logged. Align your morning energy.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {morningHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onLog={handleLogHabit} onDelete={handleDeleteHabit} />
                  ))}
                </div>
              )}
            </div>

            {/* Afternoon Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/40">
                <span className="text-xl">☀️</span>
                <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">Afternoon Routines</h3>
                <span className="text-[10px] text-orange-400 font-mono ml-auto bg-orange-400/10 px-2 py-0.5 rounded border border-orange-400/20">It's Afternoon</span>
              </div>
              {afternoonHabits.length === 0 ? (
                <p className="text-xs text-fog italic py-2">No afternoon habits logged. Stay steady through the day.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {afternoonHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onLog={handleLogHabit} onDelete={handleDeleteHabit} />
                  ))}
                </div>
              )}
            </div>

            {/* Evening Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/40">
                <span className="text-xl">🌙</span>
                <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">Evening Routines</h3>
                <span className="text-[10px] text-blue-400 font-mono ml-auto bg-blue-400/10 px-2 py-0.5 rounded border border-blue-400/20">It's Evening</span>
              </div>
              {eveningHabits.length === 0 ? (
                <p className="text-xs text-fog italic py-2">No evening habits logged. Reflect and wind down.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {eveningHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onLog={handleLogHabit} onDelete={handleDeleteHabit} />
                  ))}
                </div>
              )}
            </div>

            {/* Any Time Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/40">
                <span className="text-xl">⌛</span>
                <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">Any Time Routines</h3>
                <span className="text-[10px] text-purple-400 font-mono ml-auto bg-purple-400/10 px-2 py-0.5 rounded border border-purple-400/20">Any Time</span>
              </div>
              {anyTimeHabits.length === 0 ? (
                <p className="text-xs text-fog italic py-2">No any-time habits logged. Reflect and wind down.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {anyTimeHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onLog={handleLogHabit} onDelete={handleDeleteHabit} />
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* RIGHT: To-Do Columns (4 Columns) */}
          <div className="lg:col-span-4 space-y-6 bg-surface/30 border border-border rounded-3xl p-6 shadow-xl">
            <div>
              <h3 className="font-display font-bold text-white text-base">Tasks Dashboard</h3>
              <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Rollover Checklist</p>
            </div>

            {/* Todo Input form */}
            <form onSubmit={handleAddTodo} className="space-y-3">
              <input
                type="text"
                value={todoText}
                onChange={e => setTodoText(e.target.value)}
                placeholder="New focus..."
                className="w-full bg-void border border-border rounded-xl px-4 py-2.5 text-mist font-body text-xs outline-none focus:border-purple/80 transition-colors"
                required
              />
              <div className="flex gap-2 p-0.5 bg-void rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setTodoType('day')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-md font-bold transition-all ${
                    todoType === 'day' ? 'bg-purple text-white' : 'text-fog hover:text-mist bg-transparent border-0'
                  }`}
                >
                  The Day
                </button>
                <button
                  type="button"
                  onClick={() => setTodoType('week')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-md font-bold transition-all ${
                    todoType === 'week' ? 'bg-purple text-white' : 'text-fog hover:text-mist bg-transparent border-0'
                  }`}
                >
                  The Week
                </button>
              </div>
              <button
                type="submit"
                className="w-full bg-purple hover:bg-glow text-white text-xs font-semibold uppercase tracking-wider font-mono py-2 rounded-xl border-0 cursor-pointer"
              >
                + Add Task
              </button>
            </form>

            {/* Daily Todos Section */}
            <div className="space-y-3">
              <h4 className="text-[10px] text-glow uppercase tracking-wider font-semibold border-b border-border/40 pb-1">
                For The Day
              </h4>
              {dailyTodos.length === 0 ? (
                <p className="text-[10px] text-fog italic">No tasks set for today.</p>
              ) : (
                <div className="space-y-2">
                  {dailyTodos.map(todo => (
                    <TodoItem key={todo.id} todo={todo} onToggle={handleToggleTodo} onDelete={handleDeleteTodo} />
                  ))}
                </div>
              )}
            </div>

            {/* Weekly Todos Section */}
            <div className="space-y-3 pt-2">
              <h4 className="text-[10px] text-amber uppercase tracking-wider font-semibold border-b border-border/40 pb-1">
                For The Week
              </h4>
              {weeklyTodos.length === 0 ? (
                <p className="text-[10px] text-fog italic">No weekly focuses. Plan ahead.</p>
              ) : (
                <div className="space-y-2">
                  {weeklyTodos.map(todo => (
                    <TodoItem key={todo.id} todo={todo} onToggle={handleToggleTodo} onDelete={handleDeleteTodo} />
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-border/50 text-[9px] text-fog italic">
              * Checked daily/weekly tasks clear automatically the next day. Incomplete tasks roll over.
            </div>
          </div>

        </div>

        {/* Create Habit Modal */}
        <AnimatePresence>
          {showAdd && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-void/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={e => e.target === e.currentTarget && setShowAdd(false)}
            >
              <motion.div
                initial={{ scale: 0.92, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 15 }}
                className="bg-surface border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-6"
              >
                <div className="pb-2 border-b border-border/60">
                  <h2 className="font-display font-bold text-white text-lg">Initialize Habit Path</h2>
                  <p className="text-[10px] text-fog font-mono uppercase mt-0.5">Define your standards</p>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] text-fog uppercase tracking-wider font-mono font-semibold">Habit Name</label>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="E.g. Meditation, Read, Run"
                    className="w-full bg-void border border-border rounded-xl px-4 py-3 text-mist font-body outline-none focus:border-purple/80 transition-colors text-sm"
                  />
                </div>

                {/* Time of Day selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-fog uppercase tracking-wider font-mono font-semibold">Time of Day Priority</label>
                  <div className="flex gap-2 p-1 bg-void border border-border rounded-xl">
                    {['morning', 'afternoon', 'evening', 'anytime'].map(time => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => {
                          setTimeOfDay(time)
                          // Reset custom color selection to show default
                          setCustomColor(null)
                        }}
                        className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-wider rounded-lg font-bold transition-all ${
                          timeOfDay === time ? 'bg-purple text-white' : 'text-fog hover:text-mist bg-transparent border-0'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emoji icon picker */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-fog uppercase tracking-wider font-mono font-semibold">Icon</label>
                  <div className="grid grid-cols-5 gap-2 bg-void/50 p-2.5 rounded-xl border border-border max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-purple/40 scrollbar-track-transparent">
                    {EMOJIS.map(e => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setIcon(e)}
                        className={`text-xl p-2 rounded-lg transition-all border-0 ${
                          icon === e ? 'bg-purple/20 ring-1 ring-purple scale-105' : 'bg-transparent hover:bg-border/60'
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customizable Color selector */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-fog uppercase tracking-wider font-mono font-semibold">Card Theme</label>
                    <span className="text-[9px] text-glow italic">
                      {customColor ? 'Custom color selected' : `Using default (${timeOfDay})`}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 bg-void/50 p-3 rounded-xl border border-border">
                    {COLOR_OPTIONS.map(c => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setCustomColor(c.hex)}
                        className={`w-7 h-7 rounded-full border-0 transition-all ${
                          customColor === c.hex ? 'ring-2 ring-white scale-110' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                {/* Target Days selection */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[10px] text-fog uppercase font-mono font-semibold">
                    <span>Target Commitment</span>
                    <span className="text-purple font-bold">{targetDays} Days</span>
                  </div>
                  <input
                    type="range"
                    min="7"
                    max="90"
                    value={targetDays}
                    onChange={e => setTargetDays(Number(e.target.value))}
                    className="w-full accent-purple mt-1"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowAdd(false)
                      setCustomColor(null)
                    }}
                    className="flex-1 py-3 rounded-xl border border-border text-fog text-xs uppercase tracking-wider font-mono hover:text-mist transition-colors cursor-pointer bg-transparent"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddHabit}
                    className="flex-1 py-3 rounded-xl bg-purple text-white text-xs uppercase tracking-wider font-mono font-semibold hover:bg-glow transition-colors cursor-pointer border-0 shadow-md shadow-purple/10"
                  >
                    Set Routine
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

// ── Habit Card Component ─────────────────────────────────────────────
function HabitCard({ habit, onLog, onDelete }: { habit: any, onLog: any, onDelete: any }) {
  const done = habit.done_today
  const color = habit.color

  // Apply transparent alpha-hex to entire card
  const bgGlassColor = `${color}10` // 6% opacity
  const borderGlassColor = `${color}25` // 15% opacity
  const shadowGlassColor = `${color}0b` // 4% shadow

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      className="group rounded-2xl p-4 border flex items-center gap-4 cursor-default transition-all duration-300 relative overflow-hidden"
      style={{
        backgroundColor: bgGlassColor,
        borderColor: borderGlassColor,
        boxShadow: `0 8px 32px -8px ${shadowGlassColor}`
      }}
    >
      {/* Visual Accent bar in the card */}
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-full" style={{ backgroundColor: color }} />

      {/* Complete Checkbox */}
      <button
        onClick={() => onLog(habit.id, !done)}
        className={`w-10 h-10 rounded-xl border transition-all duration-300 flex-shrink-0 flex items-center justify-center text-xl cursor-pointer ${
          done ? 'scale-95 border-transparent text-void font-bold shadow-inner' : 'hover:scale-[1.03]'
        }`}
        style={
          done 
            ? { backgroundColor: color, color: '#0D0D0F' } 
            : { borderColor: `${color}50`, backgroundColor: `${color}08`, color: color }
        }
      >
        {done ? '✓' : habit.icon}
      </button>

      {/* Details info */}
      <div className="flex-1 min-w-0 pl-1">
        <p className={`font-body font-bold text-sm truncate ${done ? 'text-fog line-through decoration-purple/50' : 'text-mist'}`}>
          {habit.name}
        </p>
        <p className="font-mono text-[10px] text-fog mt-0.5">
          Streak: <strong style={{ color: color }}>{habit.streak}</strong> · Target: {habit.target_days}d
        </p>
      </div>

      {/* Delete Option */}
      <button
        onClick={() => onDelete(habit.id)}
        className="text-fog hover:text-red-400 transition-colors text-xs md:opacity-0 group-hover:opacity-100 opacity-100 cursor-pointer bg-transparent border-0"
      >
        ✕
      </button>
    </motion.div>
  )
}

// ── To-Do Item Component ─────────────────────────────────────────────
function TodoItem({ todo, onToggle, onDelete }: { todo: any, onToggle: any, onDelete: any }) {
  const done = todo.completed
  return (
    <div className="flex items-center gap-3 p-2.5 bg-void/50 border border-border/80 rounded-xl group transition-all duration-200">
      <input
        type="checkbox"
        checked={done}
        onChange={() => onToggle(todo.id, !done)}
        className="w-4 h-4 rounded accent-purple cursor-pointer"
      />
      <span className={`text-xs flex-1 select-none font-body truncate ${done ? 'text-fog line-through' : 'text-mist font-medium'}`}>
        {todo.text}
      </span>
      <button
        onClick={() => onDelete(todo.id)}
        className="text-fog hover:text-red-400 md:opacity-0 group-hover:opacity-100 opacity-100 transition-opacity text-[10px] cursor-pointer bg-transparent border-0"
      >
        ✕
      </button>
    </div>
  )
}