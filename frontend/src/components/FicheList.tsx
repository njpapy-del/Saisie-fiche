import { useState } from 'react'
import { Trash2, Edit3, ChevronLeft, ChevronRight, Search, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import { useFicheStore } from '../store/ficheStore'
import { QualityScore } from './QualityScore'
import { COUNTRY_NAMES } from '../utils/countries'
import type { FicheOut } from '../utils/types'

export function FicheList({ onEdit }: { onEdit?: (f: FicheOut) => void }) {
  const { fiches, total, pages, currentPage, isLoading, fetchFiches, deleteFiche } = useFicheStore()
  const [search, setSearch] = useState('')
  const [filterPays, setFilterPays] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const reload = (page = currentPage) => {
    fetchFiches({ page, search: search || undefined, pays: filterPays || undefined })
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteFiche(id)
      toast.success('Fiche supprimée')
      reload()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
    setDeleteConfirm(null)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && reload(1)}
            placeholder="Nom, prénom, établissement..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex items-center gap-1">
          <Filter className="w-4 h-4 text-gray-400 ml-1" />
          <select
            value={filterPays}
            onChange={(e) => { setFilterPays(e.target.value); reload(1) }}
            className="py-2 pl-2 pr-6 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">Tous les pays</option>
            {COUNTRY_NAMES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <button onClick={() => reload(1)} className="px-3 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors">
          Filtrer
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-gray-400">Chargement...</div>
        ) : fiches.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <p className="font-medium">Aucune fiche</p>
            <p className="text-sm mt-1">Commencez la saisie depuis le formulaire</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 z-10">
              <tr>
                {['Nom', 'Prénom', 'Classe', 'Établissement', 'Pays', 'Téléphone', 'Conseiller', 'Score', ''].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
              {fiches.map((f) => (
                <tr
                  key={f.id}
                  className={`group hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-colors
                    ${!f.synced ? 'opacity-60 italic' : ''}`}
                >
                  <td className="px-3 py-2.5 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">{f.nom}</td>
                  <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">{f.prenom}</td>
                  <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 whitespace-nowrap">{f.classe || '—'}</td>
                  <td className="px-3 py-2.5 text-gray-600 dark:text-gray-400 max-w-[160px] truncate">{f.etablissement || '—'}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {f.pays && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                        {f.pays}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-gray-600 dark:text-gray-400 font-mono text-xs whitespace-nowrap">{f.telephone || '—'}</td>
                  <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 whitespace-nowrap text-xs">{f.conseiller_name || '—'}</td>
                  <td className="px-3 py-2.5">
                    <QualityScore quality={f.quality_score} completeness={f.completeness_score} size="sm" />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {onEdit && (
                        <button onClick={() => onEdit(f)} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-brand-600 transition-colors">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {deleteConfirm === f.id ? (
                        <div className="flex items-center gap-1 text-xs">
                          <button onClick={() => handleDelete(f.id)} className="px-2 py-0.5 rounded bg-red-500 text-white hover:bg-red-600">Oui</button>
                          <button onClick={() => setDeleteConfirm(null)} className="px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-300">Non</button>
                        </div>
                      ) : (
                        <button onClick={() => setDeleteConfirm(f.id)} className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-500">{total} fiche{total > 1 ? 's' : ''} au total</p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => reload(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-sm text-gray-600 dark:text-gray-400">
              {currentPage} / {pages}
            </span>
            <button
              onClick={() => reload(currentPage + 1)}
              disabled={currentPage === pages}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
