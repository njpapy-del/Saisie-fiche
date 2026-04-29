import { useEffect, useState } from 'react'
import { Plus, Download, Mic, MicOff } from 'lucide-react'
import { useFicheStore } from '../store/ficheStore'
import { useUIStore } from '../store/uiStore'
import { FicheForm } from '../components/FicheForm'
import { FicheList } from '../components/FicheList'
import api from '../api/client'

export default function Fiches() {
  const { fetchFiches } = useFicheStore()
  const { voiceMode, toggleVoiceMode } = useUIStore()
  const [showForm, setShowForm] = useState(true)

  useEffect(() => { fetchFiches() }, [])

  const handleExportExcel = () => {
    window.open('/api/export/excel', '_blank')
  }

  const handleExportCsv = () => {
    window.open('/api/export/csv', '_blank')
  }

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Fiches Terrain</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Saisie rapide — navigation au clavier (Tab / Entrée)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleVoiceMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${voiceMode
                ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 ring-1 ring-red-200 dark:ring-red-800'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            title="Ctrl+Space"
          >
            {voiceMode ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            Voix
          </button>
          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-600 hover:bg-green-700 text-white transition-colors">
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all z-30">
              <button onClick={handleExportExcel} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-t-xl transition-colors">
                📊 Excel (.xlsx)
              </button>
              <button onClick={handleExportCsv} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-b-xl transition-colors">
                📄 CSV
              </button>
            </div>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'Masquer' : 'Nouvelle fiche'}
          </button>
        </div>
      </div>

      {/* Layout split */}
      <div className={`flex-1 grid gap-4 min-h-0 ${showForm ? 'grid-cols-1 lg:grid-cols-[420px_1fr]' : 'grid-cols-1'}`}>
        {/* Formulaire */}
        {showForm && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm overflow-y-auto">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-500" />
              Nouvelle fiche
            </h2>
            <FicheForm onCreated={() => fetchFiches()} />
          </div>
        )}

        {/* Liste */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm overflow-hidden flex flex-col">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
            Fiches saisies
          </h2>
          <FicheList />
        </div>
      </div>
    </div>
  )
}
