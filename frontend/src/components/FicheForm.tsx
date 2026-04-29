import { useEffect, useRef, useState, useCallback, type KeyboardEvent } from 'react'
import { CheckCircle, AlertTriangle, Loader2, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { useFicheStore } from '../store/ficheStore'
import { useUIStore } from '../store/uiStore'
import { VoiceInput } from './VoiceInput'
import { QualityScore } from './QualityScore'
import { COUNTRY_NAMES, getCitiesByCountry, CLASSES, SPECIALITES_BAC, getPhoneCode } from '../utils/countries'
import { normalizePhone } from '../utils/nlp'
import type { FicheCreate, NLPResult } from '../utils/types'

const EMPTY_FICHE: FicheCreate = {
  nom: '', prenom: '', classe: '', specialite_bac: '',
  etablissement: '', pays: '', ville: '',
  telephone: '', telephone_parent: '', commentaires: '', annee_academique: '',
}

function computeCompleteness(f: FicheCreate): number {
  const required = ['nom', 'prenom', 'classe', 'specialite_bac', 'etablissement', 'pays', 'ville', 'telephone'] as const
  const filled = required.filter((k) => !!(f as any)[k]).length
  return Math.round((filled / required.length) * 100)
}

export function FicheForm({ campaignId, onCreated }: { campaignId?: string; onCreated?: () => void }) {
  const [form, setForm] = useState<FicheCreate>(EMPTY_FICHE)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [duplicates, setDuplicates] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const { createFiche, checkDuplicate } = useFicheStore()
  const { voiceMode } = useUIStore()
  const firstRef = useRef<HTMLInputElement>(null)
  const completeness = computeCompleteness(form)

  // Focus initial
  useEffect(() => { firstRef.current?.focus() }, [])

  // Mise à jour villes selon pays
  useEffect(() => {
    setCities(getCitiesByCountry(form.pays ?? ''))
    if (form.ville && !getCitiesByCountry(form.pays ?? '').includes(form.ville)) {
      setForm((f) => ({ ...f, ville: '' }))
    }
  }, [form.pays])

  const set = useCallback((key: keyof FicheCreate, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
  }, [])

  // Navigation clavier globale (Ctrl+Space = voix, Ctrl+Enter = submit)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Enter') handleSubmit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [form])

  // Vérif doublons après saisie nom/prénom
  useEffect(() => {
    if (form.nom.length < 2 || form.prenom.length < 2) return
    const timer = setTimeout(async () => {
      try {
        const dupes = await checkDuplicate(form.nom, form.prenom, form.etablissement)
        setDuplicates(dupes.map((d) => `${d.nom} ${d.prenom} — ${d.etablissement ?? ''} (${d.pays ?? ''})`))
      } catch { /* offline */ }
    }, 600)
    return () => clearTimeout(timer)
  }, [form.nom, form.prenom, form.etablissement])

  // Remplissage depuis NLP voix
  const handleVoiceParsed = useCallback((result: NLPResult) => {
    setForm((f) => {
      const updated = { ...f }
      const fields: (keyof FicheCreate)[] = [
        'nom', 'prenom', 'classe', 'specialite_bac', 'etablissement',
        'pays', 'ville', 'telephone', 'telephone_parent',
        'annee_academique', 'commentaires',
      ]
      fields.forEach((key) => {
        const val = result[key as keyof NLPResult]
        if (val && typeof val === 'string' && val.trim()) {
          ;(updated as any)[key] = val
        }
      })
      if (result.warnings.length) {
        result.warnings.forEach((w) => toast(w, { icon: '⚠️' }))
      }
      return updated
    })
  }, [])

  // Normalise téléphone à la sortie du champ
  const handlePhoneBlur = (key: 'telephone' | 'telephone_parent') => {
    if (form[key]) {
      setForm((f) => ({ ...f, [key]: normalizePhone(f[key] ?? '', f.pays) }))
    }
  }

  const handleSubmit = async () => {
    if (!form.nom || !form.prenom) {
      toast.error('Nom et prénom obligatoires')
      firstRef.current?.focus()
      return
    }
    setIsSubmitting(true)
    try {
      await createFiche({ ...form, campaign_id: campaignId })
      toast.success(`✅ Fiche ${form.prenom} ${form.nom} créée`)
      setForm(EMPTY_FICHE)
      setDuplicates([])
      firstRef.current?.focus()
      onCreated?.()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? 'Erreur de sauvegarde')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const form = e.currentTarget.closest('form')
      const inputs = Array.from(form?.querySelectorAll<HTMLElement>('input,select,textarea,button') ?? [])
      const idx = inputs.indexOf(e.currentTarget as HTMLElement)
      ;(inputs[idx + 1] as HTMLElement)?.focus()
    }
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); handleSubmit() }}
      className="space-y-4"
      autoComplete="off"
    >
      {/* Saisie vocale */}
      {voiceMode && (
        <VoiceInput onParsed={handleVoiceParsed} disabled={isSubmitting} />
      )}

      {/* Doublons */}
      {duplicates.length > 0 && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-sm text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Doublon possible :</p>
            {duplicates.map((d, i) => <p key={i} className="text-xs mt-0.5">{d}</p>)}
          </div>
        </div>
      )}

      {/* Grille de champs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Nom *">
          <input
            ref={firstRef}
            value={form.nom}
            onChange={(e) => set('nom', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: Diallo"
            className={inputCls}
            required
          />
        </Field>

        <Field label="Prénom *">
          <input
            value={form.prenom}
            onChange={(e) => set('prenom', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: Moussa"
            className={inputCls}
            required
          />
        </Field>

        <Field label="Classe">
          <select value={form.classe} onChange={(e) => set('classe', e.target.value)} onKeyDown={handleKeyDown} className={selectCls}>
            <option value="">— Choisir —</option>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>

        <Field label="Spécialité BAC">
          <select value={form.specialite_bac} onChange={(e) => set('specialite_bac', e.target.value)} onKeyDown={handleKeyDown} className={selectCls}>
            <option value="">— Choisir —</option>
            {SPECIALITES_BAC.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>

        <Field label="Établissement" className="sm:col-span-2">
          <input
            value={form.etablissement}
            onChange={(e) => set('etablissement', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: Lycée Moderne d'Abidjan"
            className={inputCls}
            list="etablissement-suggestions"
          />
          <datalist id="etablissement-suggestions">
            {['Lycée Moderne', 'Lycée Classique', 'Lycée Technique', 'Complexe Scolaire', 'Collège Privé'].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>

        <Field label="Pays">
          <select value={form.pays} onChange={(e) => set('pays', e.target.value)} onKeyDown={handleKeyDown} className={selectCls}>
            <option value="">— Choisir —</option>
            {COUNTRY_NAMES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>

        <Field label="Ville">
          {cities.length > 0 ? (
            <select value={form.ville} onChange={(e) => set('ville', e.target.value)} onKeyDown={handleKeyDown} className={selectCls}>
              <option value="">— Choisir —</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
              <option value="__other__">Autre (saisir)</option>
            </select>
          ) : (
            <input
              value={form.ville}
              onChange={(e) => set('ville', e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ex: Abidjan"
              className={inputCls}
            />
          )}
        </Field>

        <Field label="Téléphone élève">
          <input
            value={form.telephone}
            onChange={(e) => set('telephone', e.target.value)}
            onBlur={() => handlePhoneBlur('telephone')}
            onKeyDown={handleKeyDown}
            placeholder={form.pays ? `Ex: ${getPhoneCodeFor(form.pays)}XXXXXXXX` : 'Ex: +225XXXXXXXX'}
            className={inputCls}
            type="tel"
          />
        </Field>

        <Field label="Téléphone parent/tuteur">
          <input
            value={form.telephone_parent}
            onChange={(e) => set('telephone_parent', e.target.value)}
            onBlur={() => handlePhoneBlur('telephone_parent')}
            onKeyDown={handleKeyDown}
            placeholder="Optionnel"
            className={inputCls}
            type="tel"
          />
        </Field>

        <Field label="Année académique">
          <input
            value={form.annee_academique}
            onChange={(e) => set('annee_academique', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: 2025-2026"
            className={inputCls}
          />
        </Field>

        <Field label="Commentaires" className="sm:col-span-2">
          <textarea
            value={form.commentaires}
            onChange={(e) => set('commentaires', e.target.value)}
            rows={2}
            placeholder="Notes, observations..."
            className={`${inputCls} resize-none`}
          />
        </Field>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
        <QualityScore quality={completeness} completeness={completeness} />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setForm(EMPTY_FICHE); firstRef.current?.focus() }}
            className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
          >
            Effacer
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 shadow-sm"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            Sauvegarder
            <kbd className="ml-1 text-xs opacity-60 bg-white/20 px-1 py-0.5 rounded">⌃↵</kbd>
          </button>
        </div>
      </div>
    </form>
  )
}

function getPhoneCodeFor(country: string): string {
  return getPhoneCode(country) || ''
}

function Field({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
      {children}
    </div>
  )
}

const inputCls = `w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600
  bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
  focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
  placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-colors`

const selectCls = `w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600
  bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
  focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-colors`
