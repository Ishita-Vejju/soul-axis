import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { updateProfile, getHabits, getJournals } from '../lib/api'

const AVATARS = [
  '☺️','😝','😜','😇','👻',
  '🦊','🐯','🐻','🐻‍❄️','🐼','🐬','🐢','🦈','🪼','🦢','🕊️','🐧','🐥','🦋',
  '👩‍💻','🧑🏼‍💻','👩🏼‍⚕️','👨🏼‍⚕️','👩🏼‍🎓','👨🏼‍🎓','👩🏼‍🎨','👨🏼‍🎨','👩🏼‍🚀','👨🏼‍🚀','👩🏼‍✈️','👨🏼‍✈️',
  '🫶🏼','🎖','🥇','🥈','🥉','🎮','🧿','🎻','🎥','📖','📎','⌛',
  '🌷','🌼','🌻','☘️','🍀','🍂','🪐','🌥️','🌤️','🌝','🌛','⭐','🌟','☃️','❄️',
  '❤️','🩷','🧡','💛','💚','💙','🩵','💜','🤎','🖤','🩶','🤍','💗','💟'
]

export default function Settings() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [avatarEmoji, setAvatarEmoji] = useState(user?.avatar_emoji || '🌒')
  
  const [stats, setStats] = useState({ habitsCount: 0, journalsCount: 0 })
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    if (user?.avatar_emoji) {
      setAvatarEmoji(user.avatar_emoji)
    }
  }, [user])

  useEffect(() => {
    Promise.all([getHabits(), getJournals()])
      .then(([habitsRes, journalsRes]) => {
        setStats({
          habitsCount: habitsRes.data.length,
          journalsCount: journalsRes.data.length
        })
      })
      .catch(err => console.error('Failed to load stats', err))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage({ text: '', type: '' })

    // Check if the user is attempting to change their password
    const isChangingPassword = currentPassword || newPassword || confirmPassword

    if (isChangingPassword) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        setMessage({ text: 'Please fill in all password fields to update password.', type: 'error' })
        return
      }
      if (newPassword.length < 8) {
        setMessage({ text: 'New password must be at least 8 characters.', type: 'error' })
        return
      }
      if (newPassword !== confirmPassword) {
        setMessage({ text: 'New passwords do not match.', type: 'error' })
        return
      }
    }

    setLoading(true)
    try {
      // Build request payload dynamically depending on if password fields are filled
      const payload: any = { avatar_emoji: avatarEmoji }
      if (isChangingPassword) {
        payload.current_password = currentPassword
        payload.new_password = newPassword
      }

      await updateProfile(payload)

      // Sync the context and localStorage immediately
      if (user) {
        updateUser({
          ...user,
          avatar_emoji: avatarEmoji
        })
      }

      // Clear password fields on success
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      
      setMessage({ 
        text: isChangingPassword ? 'Profile and password updated!' : 'Avatar updated successfully!', 
        type: 'success' 
      })
    } catch (err: any) {
      const status = err.response?.status
      const detail = err.response?.data?.detail

      if (status === 401 || status === 403) {
        setMessage({ text: 'Current password is incorrect. Update failed.', type: 'error' })
      } else {
        setMessage({ text: detail || 'Failed to update settings. Please try again.', type: 'error' })
      }
    } finally {
      setLoading(false)
    }
  }      

  const handleSignout = () => {
    logout()
    navigate('/')
  }

  return (
    <Layout>
      <div className="max-w-4xl space-y-8 pb-12 font-body selection:bg-purple/20">
        <div className="pb-4 border-b border-border">
          <h1 className="font-display text-3xl font-bold text-white">Axis Control</h1>
          <p className="text-xs text-fog mt-1 uppercase tracking-widest font-mono">
            Configure your space and visual identity
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div className="md:col-span-2 space-y-6">
            <div className="bg-surface border border-border rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
              <div className="pb-2 border-b border-border/50">
                <h3 className="font-display font-bold text-white text-base">Identity Settings</h3>
                <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Customize your alignment profile</p>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                
                {/* Profile Avatar Selection */}
                <div className="flex flex-col items-center sm:flex-row gap-5 pb-6 border-b border-border/40">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-2xl bg-void border border-border flex items-center justify-center text-4xl shadow-inner select-none">
                      {avatarEmoji}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                      className="absolute -bottom-1.5 -right-1.5 bg-purple hover:bg-glow text-white p-2 rounded-xl border border-border transition-colors cursor-pointer text-xs flex items-center justify-center border-0 shadow-md"
                      title="Choose avatar"
                    >
                      ✏️
                    </button>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">Visual Avatar</h4>
                    <p className="text-xs text-fog mt-0.5">Select a custom character icon to represent you on the dashboard.</p>
                  </div>
                </div>

                {/* Avatar Picker Panel */}
                <AnimatePresence>
                  {showAvatarPicker && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-void/50 border border-border rounded-2xl p-4 overflow-hidden"
                    >
                      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        {AVATARS.map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              setAvatarEmoji(emoji)
                              setShowAvatarPicker(false)
                            }}
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center text-2xl transition-all cursor-pointer ${
                              avatarEmoji === emoji
                                ? 'border-purple bg-purple/10 text-white'
                                : 'border-border bg-transparent hover:bg-border text-fog'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Optional Security Fields */}
                <div className="pt-4 border-t border-border/40 space-y-4">
                  <div>
                    <h4 className="text-white font-semibold text-sm">Security Update</h4>
                    <p className="text-xs text-fog mt-0.5">Leave these blank if you only want to update your avatar.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-fog uppercase tracking-widest font-mono font-semibold">Current Password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-void border border-border rounded-xl px-4 py-3 text-mist text-sm outline-none focus:border-purple/80 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-fog uppercase tracking-widest font-mono font-semibold">New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-void border border-border rounded-xl px-4 py-3 text-mist text-sm outline-none focus:border-purple/80 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-fog uppercase tracking-widest font-mono font-semibold">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-void border border-border rounded-xl px-4 py-3 text-mist text-sm outline-none focus:border-purple/80 transition-all"
                    />
                  </div>
                </div>

                {message.text && (
                  <p className={`text-xs text-center font-bold font-mono py-1 rounded border ${
                    message.type === 'success' ? 'text-green-400 bg-green-950/10 border-green-500/20' : 'text-red-400 bg-red-950/10 border-red-500/20'
                  }`}>
                    {message.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-purple hover:bg-glow disabled:bg-purple/40 text-white font-semibold py-3.5 rounded-xl transition-colors cursor-pointer text-xs uppercase tracking-wider font-mono border-0 shadow-md shadow-purple/10"
                >
                  {loading ? 'Updating...' : 'Update Settings'}
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xl space-y-4">
              <div className="pb-2 border-b border-border/50">
                <h3 className="font-display font-bold text-white text-base">Account Analytics</h3>
                <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Usage summaries</p>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <span className="text-xs text-fog">Habits Tracked</span>
                  <span className="font-mono text-sm text-purple font-bold">{stats.habitsCount}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <span className="text-xs text-fog">Journal Pages</span>
                  <span className="font-mono text-sm text-amber font-bold">{stats.journalsCount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-fog">Authorization Role</span>
                  <span className="text-[10px] text-glow font-mono uppercase tracking-wider bg-purple/10 px-2 py-0.5 rounded border border-purple/20">Explorer</span>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-border rounded-3xl p-6 shadow-xl space-y-4">
              <div className="pb-2 border-b border-border/50">
                <h3 className="font-display font-bold text-white text-base">System Access</h3>
                <p className="text-[10px] text-fog uppercase font-mono mt-0.5">Control actions</p>
              </div>
              <div className="space-y-3 font-body">
                <button
                  onClick={handleSignout}
                  className="w-full bg-void hover:bg-red-950/20 hover:text-red-400 hover:border-red-900/50 text-fog py-3 rounded-xl border border-border transition-all cursor-pointer text-xs font-mono font-bold uppercase tracking-wider"
                >
                  Sign Out of Session
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}