import { useEffect, useState } from 'react'
import { useFicheStore } from '../store/ficheStore'

export function useOffline() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const { offlineQueue, syncOffline, loadOfflineQueue } = useFicheStore()

  useEffect(() => {
    loadOfflineQueue()
  }, [])

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true)
      syncOffline()
    }
    const onOffline = () => setIsOnline(false)

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [syncOffline])

  return { isOnline, pendingSync: offlineQueue.length }
}
