import { useEffect, useState } from 'react'
import { Users, PlusCircle, Loader2, Shield, UserCheck, Edit, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

interface UserItem {
  id: string
  name: string
  email: string
  role: string
  pays_mission?: string
  is_active: boolean
  created_at: string
}

interface Campaign {
  id: string
  name: string
  academic_year: string
  is_active: boolean
  total_fiches: number
}

const ROLES = ['CONSEILLER', 'SUPERVISEUR', 'ADMIN']

export default function Admin() {
  const { user } = useAuthStore()
  const [users, setUsers] = useState<UserItem[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [tab, setTab] = useState<'users' | 'campaigns'>('users')
  const [isLoading, setIsLoading] = useState(true)
  const [showNewUser, setShowNewUser] = useState(false)
  const [showNewCampaign, setShowNewCampaign] = useState(false)

  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'CONSEILLER', pays_mission: '' })
  const [newCampaign, setNewCampaign] = useState({ name: '', academic_year: '', description: '' })

  useEffect(() => {
    Promise.all([
      api.get('/users').then(({ data }) => setUsers(data)),
      api.get('/campaigns').then(({ data }) => setCampaigns(data)),
    ]).finally(() => setIsLoading(false))
  }, [])

  const createUser = async () => {
    try {
      const { data } = await api.post('/users', newUser)
      setUsers((u) => [...u, data])
      setShowNewUser(false)
      setNewUser({ name: '', email: '', password: '', role: 'CONSEILLER', pays_mission: '' })
      toast.success('Utilisateur créé')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? 'Erreur')
    }
  }

  const createCampaign = async () => {
    try {
      const { data } = await api.post('/campaigns', newCampaign)
      setCampaigns((c) => [...c, data])
      setShowNewCampaign(false)
      setNewCampaign({ name: '', academic_year: '', description: '' })
      toast.success('Campagne créée')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? 'Erreur')
    }
  }

  const toggleUserActive = async (u: UserItem) => {
    try {
      const { data } = await api.put(`/users/${u.id}`, { is_active: !u.is_active })
      setUsers((prev) => prev.map((x) => (x.id === u.id ? data : x)))
      toast.success(data.is_active ? 'Compte activé' : 'Compte désactivé')
    } catch {
      toast.error('Erreur')
    }
  }

  if (user?.role === 'CONSEILLER') {
    return <div className="flex items-center justify-center h-40 text-gray-400">Accès refusé</div>
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-40 text-gray-400">Chargement...</div>
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-brand-500" /> Administration
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        {(['users', 'campaigns'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px
              ${tab === t
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            {t === 'users' ? `Conseillers (${users.length})` : `Campagnes (${campaigns.length})`}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowNewUser(true)}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
            >
              <PlusCircle className="w-4 h-4" /> Nouveau conseiller
            </button>
          </div>

          {showNewUser && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Créer un utilisateur</h3>
                <button onClick={() => setShowNewUser(false)}><X className="w-4 h-4 text-gray-400" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'name', label: 'Nom complet', type: 'text' },
                  { key: 'email', label: 'Email', type: 'email' },
                  { key: 'password', label: 'Mot de passe', type: 'password' },
                  { key: 'pays_mission', label: 'Pays de mission', type: 'text' },
                ].map(({ key, label, type }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
                    <input
                      type={type}
                      value={(newUser as any)[key]}
                      onChange={(e) => setNewUser((u) => ({ ...u, [key]: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Rôle</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowNewUser(false)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">Annuler</button>
                <button onClick={createUser} className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors font-medium">Créer</button>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  {['Nom', 'Email', 'Rôle', 'Pays mission', 'Statut', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{u.name}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{u.email}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{u.pays_mission || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full ${u.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                        {u.is_active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        {u.is_active ? 'Désactiver' : 'Activer'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowNewCampaign(true)}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
            >
              <PlusCircle className="w-4 h-4" /> Nouvelle campagne
            </button>
          </div>

          {showNewCampaign && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Créer une campagne</h3>
                <button onClick={() => setShowNewCampaign(false)}><X className="w-4 h-4 text-gray-400" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'name', label: 'Nom de la campagne', placeholder: 'Ex: Mission Afrique Ouest' },
                  { key: 'academic_year', label: 'Année académique', placeholder: 'Ex: 2025-2026' },
                  { key: 'description', label: 'Description', placeholder: 'Optionnel' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key} className={key === 'description' ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
                    <input
                      value={(newCampaign as any)[key]}
                      onChange={(e) => setNewCampaign((c) => ({ ...c, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowNewCampaign(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">Annuler</button>
                <button onClick={createCampaign} className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors font-medium">Créer</button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns.map((c) => (
              <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{c.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{c.academic_year}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-xs rounded-full ${c.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-gray-100 text-gray-500'}`}>
                    {c.is_active ? 'Active' : 'Terminée'}
                  </span>
                </div>
                <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{c.total_fiches}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">fiches saisies</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function RoleBadge({ role }: { role: string }) {
  const colors: Record<string, string> = {
    ADMIN: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
    SUPERVISEUR: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
    CONSEILLER: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  }
  return (
    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${colors[role] ?? ''}`}>
      {role}
    </span>
  )
}
