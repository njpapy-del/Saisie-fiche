import { useEffect, useState } from 'react'
import { FileText, TrendingUp, Globe, Calendar, BarChart3 } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import api from '../api/client'

interface Stats {
  total_fiches: number
  fiches_today: number
  fiches_this_week: number
  fiches_this_month: number
  avg_quality_score: number
  avg_completeness_score: number
  fiches_by_pays: Record<string, number>
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    api.get(`/users/${user.id}/stats`)
      .then(({ data }) => setStats(data))
      .catch(console.error)
      .finally(() => setIsLoading(false))
  }, [user?.id])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Chargement des statistiques...
      </div>
    )
  }

  const topPays = Object.entries(stats?.fiches_by_pays ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
          Bonjour, {user?.name} 👋
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          {user?.role} — Tableau de bord terrain
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<FileText className="w-5 h-5" />}
          label="Total fiches"
          value={stats?.total_fiches ?? 0}
          color="blue"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5" />}
          label="Aujourd'hui"
          value={stats?.fiches_today ?? 0}
          color="green"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Cette semaine"
          value={stats?.fiches_this_week ?? 0}
          color="purple"
        />
        <StatCard
          icon={<BarChart3 className="w-5 h-5" />}
          label="Ce mois"
          value={stats?.fiches_this_month ?? 0}
          color="orange"
        />
      </div>

      {/* Scores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Qualité des fiches</h3>
          <ScoreBar label="Score qualité moyen" value={stats?.avg_quality_score ?? 0} />
          <ScoreBar label="Score complétude moyen" value={stats?.avg_completeness_score ?? 0} />
        </div>

        {/* Répartition pays */}
        {topPays.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4" /> Répartition par pays
            </h3>
            <div className="space-y-2">
              {topPays.map(([pays, count]) => {
                const max = topPays[0][1]
                return (
                  <div key={pays} className="flex items-center gap-2 text-sm">
                    <span className="w-32 truncate text-gray-700 dark:text-gray-300 text-xs">{pays}</span>
                    <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full transition-all"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-gray-500 w-6 text-right">{count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Aide raccourcis */}
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">⌨️ Raccourcis clavier</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
          {[
            ['Tab', 'Champ suivant'],
            ['Entrée', 'Champ suivant'],
            ['Ctrl + Entrée', 'Soumettre la fiche'],
            ['Ctrl + Space', 'Activer/désactiver la voix'],
            ['Échap', 'Annuler saisie'],
          ].map(([key, desc]) => (
            <div key={key} className="flex items-center gap-2">
              <kbd className="px-2 py-0.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-gray-700 dark:text-gray-300 font-mono">{key}</kbd>
              <span>{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  }
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
      <div className={`inline-flex p-2 rounded-lg ${colors[color]} mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  )
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 80 ? 'bg-green-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-600 dark:text-gray-400">{label}</span>
        <span className="font-semibold text-gray-900 dark:text-white">{value.toFixed(0)}%</span>
      </div>
      <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}
