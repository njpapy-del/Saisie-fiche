import { create } from 'zustand'
import api from '../api/client'
import { openDB } from 'idb'
import type { FicheCreate, FicheOut, FicheFilter } from '../utils/types'

const DB_NAME = 'fiches-terrain-db'
const STORE_NAME = 'offline-fiches'

async function getOfflineDB() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'local_id' })
      }
    },
  })
}

interface FicheState {
  fiches: FicheOut[]
  total: number
  pages: number
  currentPage: number
  isLoading: boolean
  offlineQueue: FicheCreate[]

  fetchFiches: (filter?: Partial<FicheFilter>) => Promise<void>
  createFiche: (data: FicheCreate) => Promise<FicheOut | null>
  updateFiche: (id: string, data: Partial<FicheCreate>) => Promise<void>
  deleteFiche: (id: string) => Promise<void>
  syncOffline: () => Promise<void>
  loadOfflineQueue: () => Promise<void>
  checkDuplicate: (nom: string, prenom: string, etablissement?: string) => Promise<FicheOut[]>
}

export const useFicheStore = create<FicheState>((set, get) => ({
  fiches: [],
  total: 0,
  pages: 1,
  currentPage: 1,
  isLoading: false,
  offlineQueue: [],

  fetchFiches: async (filter = {}) => {
    set({ isLoading: true })
    try {
      const params = new URLSearchParams()
      Object.entries(filter).forEach(([k, v]) => { if (v != null) params.set(k, String(v)) })
      const { data } = await api.get(`/fiches?${params}`)
      set({
        fiches: data.items,
        total: data.total,
        pages: data.pages,
        currentPage: data.page,
      })
    } catch {
      // mode offline : on charge depuis IndexedDB
      const db = await getOfflineDB()
      const all = await db.getAll(STORE_NAME)
      set({ fiches: all as unknown as FicheOut[] })
    } finally {
      set({ isLoading: false })
    }
  },

  createFiche: async (data) => {
    // Essaie en ligne d'abord
    try {
      const { data: created } = await api.post('/fiches', data)
      set((s) => ({ fiches: [created, ...s.fiches], total: s.total + 1 }))
      return created
    } catch (err: any) {
      if (!navigator.onLine || err?.code === 'ERR_NETWORK') {
        // Stocke offline
        const local_id = `offline-${Date.now()}-${Math.random().toString(36).slice(2)}`
        const offlineFiche = { ...data, local_id, synced: false }
        const db = await getOfflineDB()
        await db.put(STORE_NAME, offlineFiche)
        set((s) => ({
          offlineQueue: [...s.offlineQueue, offlineFiche],
          fiches: [{ ...offlineFiche, id: local_id } as unknown as FicheOut, ...s.fiches],
        }))
        return null
      }
      throw err
    }
  },

  updateFiche: async (id, data) => {
    const { data: updated } = await api.put(`/fiches/${id}`, data)
    set((s) => ({
      fiches: s.fiches.map((f) => (f.id === id ? updated : f)),
    }))
  },

  deleteFiche: async (id) => {
    await api.delete(`/fiches/${id}`)
    set((s) => ({ fiches: s.fiches.filter((f) => f.id !== id), total: s.total - 1 }))
  },

  syncOffline: async () => {
    const db = await getOfflineDB()
    const queue = await db.getAll(STORE_NAME)
    if (!queue.length) return

    try {
      const { data } = await api.post('/fiches/sync', queue)
      // Nettoie les fiches syncées
      for (const f of queue) await db.delete(STORE_NAME, f.local_id)
      set((s) => ({
        offlineQueue: [],
        fiches: [
          ...data,
          ...s.fiches.filter((f) => !f.id.startsWith('offline-')),
        ],
      }))
    } catch {
      // Retry plus tard
    }
  },

  loadOfflineQueue: async () => {
    const db = await getOfflineDB()
    const queue = await db.getAll(STORE_NAME)
    set({ offlineQueue: queue as FicheCreate[] })
  },

  checkDuplicate: async (nom, prenom, etablissement) => {
    const { data } = await api.post('/fiches/check-duplicate', { nom, prenom, etablissement })
    return data
  },
}))
