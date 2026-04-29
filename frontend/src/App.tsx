import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Fiches from './pages/Fiches'
import Admin from './pages/Admin'
import { useAuthStore } from './store/authStore'
import { useUIStore } from './store/uiStore'

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar />
      <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
        {children}
      </main>
    </div>
  )
}

export default function App() {
  const { loadProfile, isAuthenticated } = useAuthStore()
  const { darkMode } = useUIStore()

  // Applique le dark mode au démarrage
  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [darkMode])

  // Rafraîchit le profil au démarrage si token présent
  useEffect(() => {
    if (localStorage.getItem('access_token')) loadProfile()
  }, [])

  // Raccourci global Ctrl+Space → toggle voix
  useEffect(() => {
    const { toggleVoiceMode } = useUIStore.getState()
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault()
        toggleVoiceMode()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/fiches" /> : <Login />} />
        <Route path="/dashboard" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
        <Route path="/fiches" element={<ProtectedLayout><Fiches /></ProtectedLayout>} />
        <Route path="/admin" element={<ProtectedLayout><Admin /></ProtectedLayout>} />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/fiches' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  )
}
