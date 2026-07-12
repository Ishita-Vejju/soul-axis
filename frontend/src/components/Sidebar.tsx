import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { to: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { to: '/habits',    icon: '◎', label: 'Habits'    },
  { to: '/journal',   icon: '◈', label: 'Journal'   },
  { to: '/analytics', icon: '◉', label: 'Analytics' },
  { to: '/settings',  icon: '◌', label: 'Settings'  },
]

export default function Sidebar() {
  const [expanded, setExpanded] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className={`fixed left-0 top-0 h-full bg-surface 
          border-r border-border z-50 transition-all duration-300
          hidden md:flex flex-col ${expanded ? 'w-56' : 'w-16'}`}
      >
        {/* Logo Container */}
        <div className="p-4 border-b border-border h-16 flex items-center gap-3 overflow-hidden">
          <img 
            src="/logo.png.png" // Absolute path from public folder
            alt="Icon" 
            className="h-8 w-auto object-contain flex-shrink-0"
          />
          {expanded && (
            <span className="font-display font-bold text-white text-sm whitespace-nowrap">
              Soul Axis
            </span>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 py-4 space-y-1 px-2">
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl 
                 transition-all duration-200 overflow-hidden
                 ${isActive 
                   ? 'bg-purple/20 text-glow' 
                   : 'text-fog hover:text-mist hover:bg-border'}`
              }
            >
              <span className="text-lg flex-shrink-0">
                {to === '/settings' ? (user?.avatar_emoji || icon) : icon}
              </span>
              {expanded && (
                <span className="font-body text-sm whitespace-nowrap">
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="text-xl flex-shrink-0">
              {user?.avatar_emoji || '🌒'}
            </span>
            {expanded && (
              <div className="min-w-0">
                <p className="font-body text-xs text-mist 
                              truncate font-medium">
                  {user?.username}
                </p>
                <button onClick={() => { logout(); navigate('/') }}
                  className="font-body text-xs text-fog 
                             hover:text-red-400 transition-colors">
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-surface/95 backdrop-blur-md border-t border-border z-50 flex md:hidden justify-around items-center px-2 pb-safe">
        {NAV.map(({ to, icon, label }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-200
               ${isActive 
                 ? 'text-glow bg-purple/10' 
                 : 'text-fog hover:text-mist'}`
            }
          >
            <span className="text-lg">
              {to === '/settings' ? (user?.avatar_emoji || icon) : icon}
            </span>
            <span className="text-[9px] font-medium tracking-wide mt-0.5">{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}