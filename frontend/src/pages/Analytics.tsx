import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import { getHabits, getAnalytics, getJournals, exportCSV } from '../lib/api'
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, ComposedChart, Line, Area
} from 'recharts'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'


const PIE_COLORS = ['#8a5cf6e3', '#10b981e7', '#3b83f6d6', '#ec489aea', '#f59f0be4', '#ef4444e9', '#6365f1e6']

export default function Analytics() {
  const [activeTab, setActiveTab] = useState<'global' | 'individual'>('global')
  const [habits, setHabits] = useState<any[]>([])
  const [journals, setJournals] = useState<any[]>([])
  
  // Cache analytics for all habits
  const [analyticsMap, setAnalyticsMap] = useState<Map<number, any>>(new Map())
  const [loading, setLoading] = useState(true)

  // Individual tab state
  const [selectedHabitId, setSelectedHabitId] = useState<number | null>(null)
  const [individualData, setIndividualData] = useState<any>(null)
  const [individualChartData, setIndividualChartData] = useState<any[]>([])

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const habitsRes = await getHabits()
      const journalsRes = await getJournals()
      setHabits(habitsRes.data)
      setJournals(journalsRes.data)

      const map = new Map()
      // Fetch analytics for all habits asynchronously
      await Promise.all(
        habitsRes.data.map(async (h: any) => {
          const res = await getAnalytics(h.id)
          map.set(h.id, res.data)
        })
      )
      setAnalyticsMap(map)

      // Initialize individual drill-down
      if (habitsRes.data.length > 0) {
        selectHabit(habitsRes.data[0].id, map)
      }
    } catch (err) {
      console.error('Failed to load analytics data', err)
    } finally {
      setLoading(false)
    }
  }

  const selectHabit = (id: number, currentMap = analyticsMap) => {
    setSelectedHabitId(id)
    const data = currentMap.get(id)
    if (!data) return

    setIndividualData(data)
    
    // Build last 30 days line chart data
    const days = eachDayOfInterval({
      start: subDays(new Date(), 29),
      end: new Date()
    })
    const logMap = new Map(data.logs.map((l: any) => [l.date, l]))
    
    setIndividualChartData(
      days.map(d => {
        const key = format(d, 'yyyy-MM-dd')
        const log = logMap.get(key) as any
        return {
          date: format(d, 'MMM d'),
          completed: log?.completed ? 1 : 0,
          mood: log?.mood || null
        }
      })
    )
  }

  const handleExport = async () => {
    try {
      const res = await exportCSV()
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `soul-axis-analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`
      a.click()
    } catch (err) {
      console.error('Failed to export CSV', err)
    }
  }

  // --- Calculations for AGGREGATED Dashboard ---

  // 1. Completion Rate Comparison
  const completionData = habits.map(h => {
    const data = analyticsMap.get(h.id)
    return {
      name: h.name,
      rate: data ? Math.round(data.completion_rate * 100) : 0,
      color: h.color
    }
  })

  // 2. Streaks comparison (Current vs Longest)
  const streakData = habits.map(h => {
    const data = analyticsMap.get(h.id)
    let longest = 0
    if (data && data.logs) {
      let current = 0
      const sortedLogs = [...data.logs].sort((a, b) => a.date.localeCompare(b.date))
      sortedLogs.forEach(l => {
        if (l.completed) {
          current++
          if (current > longest) longest = current
        } else {
          current = 0
        }
      })
    }
    return {
      name: h.name,
      'Current Streak': data?.current_streak || 0,
      'Longest Streak': longest,
      color: h.color
    }
  })

  // 3. Relational Mood vs Habit Completions (last 30 days)
  const days30 = eachDayOfInterval({
    start: subDays(new Date(), 29),
    end: new Date()
  })
  
  const relationalData = days30.map(d => {
    const dateStr = format(d, 'yyyy-MM-dd')
    let completedCount = 0
    
    analyticsMap.forEach((anal) => {
      const log = anal.logs.find((l: any) => l.date === dateStr)
      if (log?.completed) completedCount++
    })

    const journal = journals.find(j => j.date === dateStr)
    return {
      date: format(d, 'MMM d'),
      'Completed Goals': completedCount,
      'Mood Score': journal?.mood_score || null
    }
  })

  // 4. Mood Distribution Pie Data
  const moodCounts: { [key: string]: number } = {}
  journals.forEach(j => {
    if (j.mood_emoji) {
      moodCounts[j.mood_emoji] = (moodCounts[j.mood_emoji] || 0) + 1
    }
  })
  const pieData = Object.keys(moodCounts).map(emoji => ({
    name: emoji,
    value: moodCounts[emoji]
  }))

  // Individual Heatmap Component
  const HeatMap = ({ logs }: { logs: any[] }) => {
    const days = eachDayOfInterval({
      start: subDays(new Date(), 89),
      end: new Date()
    })
    const logMap = new Map(logs.map((l: any) => [l.date, l.completed]))
    return (
      <div className="flex flex-wrap gap-1">
        {days.map(d => {
          const key = format(d, 'yyyy-MM-dd')
          const done = logMap.get(key)
          return (
            <div
              key={key}
              title={`${key}: ${done ? 'Completed' : 'Skipped'}`}
              className="w-3.5 h-3.5 rounded-sm transition-all cursor-help"
              style={{
                backgroundColor: done ? '#7C3AED' : '#1E1E2E',
                opacity: done ? 1 : 0.4
              }}
            />
          )
        })}
      </div>
    )
  }

  const calculateReflectiveCorrelation = () => {
    if (journals.length === 0 || analyticsMap.size === 0) {
      return "Not enough journal entries or routine logs to compile behavioral correlation yet."
    }

    const completedCountsByDate = new Map<string, number>()

    analyticsMap.forEach((anal) => {
      if (anal && anal.logs) {
        anal.logs.forEach((log: any) => {
          if (log.completed) {
            const count = completedCountsByDate.get(log.date) || 0
            completedCountsByDate.set(log.date, count + 1)
          }
        })
      }
    })

    const highRoutineMoods: number[] = []
    const lowRoutineMoods: number[] = []

    journals.forEach((j: any) => {
      if (j.mood_score !== null && j.mood_score !== undefined) {
        const completedCount = completedCountsByDate.get(j.date) || 0
        if (completedCount >= 3) {
          highRoutineMoods.push(j.mood_score)
        } else {
          lowRoutineMoods.push(j.mood_score)
        }
      }
    })

    if (highRoutineMoods.length === 0 || lowRoutineMoods.length === 0) {
      return "Complete more routines and log daily moods in your journal to calculate emotional correlation."
    }

    const avgMoodHigh = highRoutineMoods.reduce((a, b) => a + b, 0) / highRoutineMoods.length
    const avgMoodLow = lowRoutineMoods.reduce((a, b) => a + b, 0) / lowRoutineMoods.length

    const diff = avgMoodHigh - avgMoodLow
    const diffFormatted = Math.abs(diff).toFixed(1)

    if (diff > 0) {
      return `On days you complete 3 or more routines, your mood averages ${diffFormatted} points higher (${avgMoodHigh.toFixed(1)}/10 vs ${avgMoodLow.toFixed(1)}/10), showing a positive behavior correlation.`
    } else if (diff < 0) {
      return `On days you complete 3 or more routines, your mood averages ${diffFormatted} points lower (${avgMoodHigh.toFixed(1)}/10 vs ${avgMoodLow.toFixed(1)}/10). Take time to reflect on your daily pacing.`
    } else {
      return `Your average mood is consistent at ${avgMoodHigh.toFixed(1)}/10 regardless of routine completion count, showing a stable emotional baseline.`
    }
  }

  return (
    <Layout>
      <div className="max-w-5xl space-y-8 pb-12 font-body selection:bg-purple/20">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-border">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Axis Analytics</h1>
            <p className="text-xs text-fog mt-1 uppercase tracking-widest font-mono">
              Analyzing cognitive patterns and habit alignment
            </p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 border border-border text-fog hover:text-mist hover:border-purple/80 font-semibold text-xs uppercase tracking-wider font-mono px-4 py-2.5 rounded-xl transition-all cursor-pointer bg-transparent"
          >
            ↓ Export CSV Report
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-surface/50 p-1 rounded-2xl relative border border-border max-w-md">
          <button
            onClick={() => setActiveTab('global')}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider font-mono rounded-xl transition-all ${
              activeTab === 'global' ? 'bg-purple text-white' : 'text-fog hover:text-mist'
            } bg-transparent border-0 cursor-pointer`}
          >
            Global Routines
          </button>
          <button
            onClick={() => {
              setActiveTab('individual')
              if (habits.length > 0 && selectedHabitId) {
                selectHabit(selectedHabitId)
              }
            }}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider font-mono rounded-xl transition-all ${
              activeTab === 'individual' ? 'bg-purple text-white' : 'text-fog hover:text-mist'
            } bg-transparent border-0 cursor-pointer`}
          >
            Routine Deep-Dive
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple mx-auto mb-4" />
            <p className="text-xs font-mono text-fog uppercase tracking-widest">Compiling database metrics...</p>
          </div>
        ) : habits.length === 0 ? (
          <div className="bg-surface/30 border border-border rounded-3xl p-12 text-center">
            <span className="text-4xl block mb-3">📊</span>
            <h3 className="font-display text-white text-base font-bold">No routines mapped yet</h3>
            <p className="text-xs text-fog mt-1 max-w-xs mx-auto">Create habits and complete them daily to construct data dashboards.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'global' ? (
              /* GLOBAL TAB */
              <motion.div
                key="global-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="space-y-6"
              >
                {/* 30-Day Relational Mood & Habits Composed Chart */}
                <div className="bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                  <div>
                    <h3 className="font-display font-bold text-white text-base">Relational Mood & Routine Track</h3>
                    <p className="text-[10px] text-fog uppercase font-mono mt-0.5">30-day comparative correlation analysis</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={relationalData}>
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748B' }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#8B5CF6' }} label={{ value: 'Completed Goals', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#8B5CF6' }} />
                        <YAxis yAxisId="right" orientation="right" domain={[1, 10]} tick={{ fontSize: 9, fill: '#F59E0B' }} label={{ value: 'Mood Score (1-10)', angle: 90, position: 'insideRight', fontSize: 10, fill: '#F59E0B' }} />
                        <Tooltip
                          contentStyle={{ background: '#131318', border: '1px solid #1E1E2E', borderRadius: '12px', fontSize: 11 }}
                          labelStyle={{ color: '#E2E8F0', fontFamily: 'monospace' }}
                        />
                        <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                        <Area yAxisId="left" type="monotone" dataKey="Completed Goals" fill="#7C3AED" stroke="#7C3AED" fillOpacity={0.1} />
                        <Line yAxisId="right" type="monotone" dataKey="Mood Score" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  
                  {/* Completion Rates compared */}
                  <div className="md:col-span-6 bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-white text-base">Routines Efficiency</h3>
                      <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Overall Completion rate comparison</p>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={completionData} layout="vertical">
                          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 9, fill: '#64748B' }} />
                          <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 9, fill: '#E2E8F0' }} />
                          <Tooltip
                            contentStyle={{ background: '#131318', border: '1px solid #1E1E2E', borderRadius: '12px', fontSize: 11 }}
                            formatter={(value) => [`${value}%`, 'Completion Rate']}
                          />
                          <Bar dataKey="rate" radius={[0, 4, 4, 0]}>
                            {completionData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Streaks comparison */}
                  <div className="md:col-span-6 bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-white text-base">Streak Capacities</h3>
                      <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Current vs Longest consecutive streaks</p>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={streakData}>
                          <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748B' }} />
                          <YAxis tick={{ fontSize: 9, fill: '#64748B' }} />
                          <Tooltip
                            contentStyle={{ background: '#131318', border: '1px solid #1E1E2E', borderRadius: '12px', fontSize: 11 }}
                          />
                          <Legend wrapperStyle={{ fontSize: 10 }} />
                          <Bar dataKey="Current Streak" fill="#7c3aede7" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Longest Streak" fill="#3b83f6dd" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                </div>

                {/* Mood distribution */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-5 bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-white text-base">Emotional States</h3>
                      <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Distribution share of logged mood emojis</p>
                    </div>
                    {pieData.length === 0 ? (
                      <p className="text-xs text-fog italic py-8 text-center">No journal moods logged yet.</p>
                    ) : (
                      <div className="h-60 flex flex-col justify-center items-center">
                        <ResponsiveContainer width="100%" height="90%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ background: '#131318', border: '1px solid #1E1E2E', borderRadius: '12px', fontSize: 11 }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex gap-2 flex-wrap justify-center text-xs">
                          {pieData.map((entry, idx) => (
                            <span key={entry.name} className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                              {entry.name} ({entry.value})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-7 bg-surface/50 border border-border rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h4 className="font-display font-bold text-white text-base">Platform Insights</h4>
                    </div>

                    <div className="space-y-4 py-4">
                      <div className="p-4 bg-void/50 border border-border rounded-2xl space-y-1">
                        <p className="text-xs font-semibold text-glow font-mono uppercase tracking-wider">Alignment Coefficient</p>
                        <p className="text-sm text-mist">
                          Your overall daily habits completions hit an average weekly rate of{' '}
                          <strong className="text-purple">
                            {Math.round(
                              Array.from(analyticsMap.values()).reduce((acc, current) => acc + current.completion_rate, 0) /
                                (habits.length || 1) * 100
                            )}%
                          </strong>.
                        </p>
                      </div>
                      <div className="p-4 bg-void/50 border border-border rounded-2xl space-y-1">
                        <p className="text-xs font-semibold text-amber font-mono uppercase tracking-wider">Reflective Correlation</p>
                        <p className="text-sm text-mist">
                          {calculateReflectiveCorrelation()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

              </motion.div>

            ) : (

              /* INDIVIDUAL DRILL DOWN TAB */
              <motion.div
                key="individual-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="space-y-6"
              >
                {/* Selector */}
                <div className="flex gap-2 flex-wrap pb-2 border-b border-border/40">
                  {habits.map(h => (
                    <button
                      key={h.id}
                      onClick={() => selectHabit(h.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider font-mono transition-all border ${
                        selectedHabitId === h.id ? 'text-white' : 'bg-surface border-border text-fog hover:text-mist'
                      } cursor-pointer`}
                      style={selectedHabitId === h.id ? { backgroundColor: h.color, borderColor: 'transparent' } : {}}
                    >
                      <span>{h.icon}</span> {h.name}
                    </button>
                  ))}
                </div>

                {individualData && (
                  <div className="space-y-6">
                    {/* Stat Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Completion Rate', value: `${Math.round(individualData.completion_rate * 100)}%`, sub: 'overall' },
                        { label: 'Current Streak', value: `${individualData.current_streak} Days`, sub: 'active consecutive' },
                        { label: 'Mood (Completions)', value: individualData.avg_mood_complete ? `${individualData.avg_mood_complete}/10` : '—', sub: 'average rating' },
                        { label: 'Mood (Skips)', value: individualData.avg_mood_miss ? `${individualData.avg_mood_miss}/10` : '—', sub: 'average rating' },
                      ].map(s => (
                        <div key={s.label} className="bg-surface/50 border border-border rounded-2xl p-5 shadow-md">
                          <p className="text-[10px] text-fog uppercase tracking-wider font-semibold mb-2">{s.label}</p>
                          <p className="font-mono text-2xl font-bold text-white">{s.value}</p>
                          <p className="text-[10px] text-fog uppercase tracking-wider mt-1">{s.sub}</p>
                        </div>
                      ))}
                    </div>

                    {/* Behavioral insight card */}
                    {individualData.avg_mood_complete && individualData.avg_mood_miss && (
                      <div className="bg-purple/10 border border-purple/20 rounded-3xl p-5">
                        <p className="text-xs font-mono font-bold text-glow uppercase tracking-wider mb-1">Behavioral Correlation</p>
                        <p className="text-sm text-mist leading-relaxed">
                          Your logged mood averages <strong className="text-glow">{individualData.avg_mood_complete}/10</strong> on days you check off this habit, compared to <strong className="text-fog">{individualData.avg_mood_miss}/10</strong> when you skip it.
                        </p>
                        <p className="text-[10px] text-fog italic mt-1.5">
                          {individualData.avg_mood_complete > individualData.avg_mood_miss + 1
                            ? '↑ This routine represents an emotional booster in your weekly alignment.'
                            : 'Stable correlation detected.'}
                        </p>
                      </div>
                    )}

                    {/* 30-Day Line Chart */}
                    <div className="bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                      <div>
                        <h3 className="font-display font-bold text-white text-base">Completions & Mood Trend</h3>
                        <p className="text-[10px] text-fog uppercase font-mono mt-0.5">30-day timeline analysis</p>
                      </div>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={individualChartData}>
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748B' }} />
                            <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#64748B' }} hide />
                            <YAxis yAxisId="right" orientation="right" domain={[1, 10]} tick={{ fontSize: 9, fill: '#64748B' }} />
                            <Tooltip
                              contentStyle={{ background: '#131318', border: '1px solid #1E1E2E', borderRadius: '12px', fontSize: 11 }}
                            />
                            <Legend wrapperStyle={{ fontSize: 10 }} />
                            <Bar yAxisId="left" dataKey="completed" fill="#7C3AED" radius={[3, 3, 0, 0]} name="Completed" />
                            <Line yAxisId="right" type="monotone" dataKey="mood" stroke="#F59E0B" strokeWidth={2} name="Mood score" connectNulls />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* 90-Day Git-like heatmap */}
                    <div className="bg-surface/50 border border-border rounded-3xl p-6 shadow-xl space-y-4">
                      <div>
                        <h3 className="font-display font-bold text-white text-base">90-Day Alignment Map</h3>
                        <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Calendar of daily path achievements</p>
                      </div>
                      <HeatMap logs={individualData.logs} />
                      <div className="flex gap-4 items-center text-[10px] text-fog">
                        <span className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 bg-purple opacity-45 rounded-sm" /> Skipped
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 bg-purple rounded-sm" /> Completed
                        </span>
                      </div>
                    </div>

                  </div>
                )}

              </motion.div>

            )}

          </AnimatePresence>
        )}

      </div>
    </Layout>
  )
}