import { Link, useLocation } from 'react-router-dom'
import { Sun, Moon, Mic, MicOff, Zap, WifiOff, AlertCircle, LogOut, User, LayoutDashboard, FileText, Users, Settings } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { useOffline } from '../hooks/useOffline'

export function Navbar() {
  const { user, logout } = useAuthStore()
  const { darkMode, voiceMode, toggleDarkMode, toggleVoiceMode } = useUIStore()
  const { isOnline, pendingSync } = useOffline()
  const location = useLocation()

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/fiches', label: 'Fiches', icon: FileText },
    ...(user?.role !== 'CONSEILLER' ? [{ to: '/admin', label: 'Admin', icon: Users }] : []),
  ]

  const isActive = (to: string) => location.pathname.startsWith(to)

  return (
    <nav className="h-14 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center px-4 gap-3 sticky top-0 z-40 shadow-sm">
      {/* Logo */}
      <Link to="/fiches" className="flex items-center gap-2 mr-4 flex-shrink-0">
        <div className="w-7 h-7 bg-brand-700 rounded-lg flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-sm text-gray-900 dark:text-white hidden sm:block">Fiches UCT</span>
      </Link>

      {/* Navigation */}
      <div className="flex items-center gap-1 flex-1">
        {navLinks.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${isActive(to)
                ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:block">{label}</span>
          </Link>
        ))}
      </div>

      {/* Statuts & actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Offline indicator */}
        {!isOnline && (
          <span className="flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 px-2 py-1 rounded-full">
            <WifiOff className="w-3 h-3" />
            Offline
          </span>
        )}
        {pendingSync > 0 && (
          <span className="flex items-center gap-1 text-xs text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-full">
            <AlertCircle className="w-3 h-3" />
            {pendingSync} en attente
          </span>
        )}

        {/* Voice toggle */}
        <button
          onClick={toggleVoiceMode}
          title="Activer/désactiver la saisie vocale (Ctrl+Space)"
          className={`p-2 rounded-lg transition-colors ${
            voiceMode
              ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
              : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          {voiceMode ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>

        {/* Dark mode */}
        <button
          onClick={toggleDarkMode}
          title="Mode sombre/clair"
          className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User / Logout */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-medium text-gray-900 dark:text-white">{user.name}</span>
              <span className="text-xs text-gray-400">{user.role}</span>
            </div>
            <button
              onClick={logout}
              title="Déconnexion"
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
