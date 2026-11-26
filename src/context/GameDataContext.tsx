import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  fetchLiveGameDatabase,
  getFallbackDatabase,
  loadCachedDatabase,
} from '../services/gameDatabase'
import {
  clearChallengeHistory as clearStoredHistory,
  deleteChallengeRecord as deleteStoredChallenge,
  getAppSettings,
  getChallengeHistory,
  getFavouriteAgents,
  getFavouriteWeapons,
  saveChallengeRecord as saveStoredChallenge,
  toggleFavouriteAgent as toggleStoredAgent,
  toggleFavouriteWeapon as toggleStoredWeapon,
  updateAppSettings,
  type AppSettings,
} from '../services/storage'
import type { CentralGameDatabase } from '../types/game'
import type { ChallengeRecord } from '../types/roulette'
import { useToast } from './ToastContext'

interface GameDataContextValue {
  db: CentralGameDatabase
  isRefreshing: boolean
  refreshError: string | null
  refreshDatabase: (manual?: boolean) => Promise<void>
  settings: AppSettings
  setSettings: (patch: Partial<AppSettings>) => void
  favouriteAgents: string[]
  toggleFavAgent: (name: string) => void
  favouriteWeapons: string[]
  toggleFavWeapon: (name: string) => void
  history: ChallengeRecord[]
  saveChallenge: (record: ChallengeRecord) => void
  deleteChallenge: (id: string) => void
  clearHistory: () => void
}

const GameDataContext = createContext<GameDataContextValue | null>(null)

export function GameDataProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useToast()

  const [db, setDb] = useState<CentralGameDatabase>(() => {
    const cached = loadCachedDatabase()
    if (cached) return cached.db
    return getFallbackDatabase()
  })
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [settings, setSettingsState] = useState<AppSettings>(() => getAppSettings())
  const [favouriteAgents, setFavouriteAgents] = useState<string[]>(() => getFavouriteAgents())
  const [favouriteWeapons, setFavouriteWeapons] = useState<string[]>(() => getFavouriteWeapons())
  const [history, setHistory] = useState<ChallengeRecord[]>(() => getChallengeHistory())

  const refreshDatabase = useCallback(
    async (manual = false) => {
      setIsRefreshing(true)
      setRefreshError(null)
      try {
        const liveDb = await fetchLiveGameDatabase()
        setDb(liveDb)
        if (manual) {
          pushToast(
            `Database synced with valorant-api.com (Patch ${liveDb.version.branch.replace('release-', '')} • ${liveDb.agents.length} Agents)`,
            'success',
          )
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach valorant-api.com'
        setRefreshError(msg)
        if (manual) {
          pushToast(`Live sync failed (${msg}). Using verified local dataset.`, 'warning')
        }
      } finally {
        setIsRefreshing(false)
      }
    },
    [pushToast],
  )

  // Initial sync if cache is missing or stale, plus periodic auto-refresh
  useEffect(() => {
    const cached = loadCachedDatabase()
    if (!cached || cached.isStale || settings.autoRefreshDb) {
      void refreshDatabase(false)
    }

    if (!settings.autoRefreshDb) return
    const timer = window.setInterval(() => {
      void refreshDatabase(false)
    }, 1000 * 60 * 30)
    return () => window.clearInterval(timer)
  }, [settings.autoRefreshDb, refreshDatabase])

  const setSettings = useCallback((patch: Partial<AppSettings>) => {
    const next = updateAppSettings(patch)
    setSettingsState(next)
  }, [])

  const toggleFavAgent = useCallback(
    (name: string) => {
      const next = toggleStoredAgent(name)
      setFavouriteAgents(next)
      pushToast(
        next.includes(name) ? `Added ${name} to favourite agents` : `Removed ${name} from favourites`,
        'info',
      )
    },
    [pushToast],
  )

  const toggleFavWeapon = useCallback(
    (name: string) => {
      const next = toggleStoredWeapon(name)
      setFavouriteWeapons(next)
      pushToast(
        next.includes(name) ? `Added ${name} to favourite weapons` : `Removed ${name} from favourites`,
        'info',
      )
    },
    [pushToast],
  )

  const saveChallenge = useCallback(
    (record: ChallengeRecord) => {
      const next = saveStoredChallenge(record)
      setHistory(next)
      pushToast('Challenge saved to Challenge History', 'success')
    },
    [pushToast],
  )

  const deleteChallenge = useCallback((id: string) => {
    setHistory(deleteStoredChallenge(id))
  }, [])

  const clearHistory = useCallback(() => {
    clearStoredHistory()
    setHistory([])
    pushToast('Challenge history cleared', 'info')
  }, [pushToast])

  return (
    <GameDataContext.Provider
      value={{
        db,
        isRefreshing,
        refreshError,
        refreshDatabase,
        settings,
        setSettings,
        favouriteAgents,
        toggleFavAgent,
        favouriteWeapons,
        toggleFavWeapon,
        history,
        saveChallenge,
        deleteChallenge,
        clearHistory,
      }}
    >
      {children}
    </GameDataContext.Provider>
  )
}

export function useGameData() {
  const ctx = useContext(GameDataContext)
  if (!ctx) throw new Error('useGameData must be used within GameDataProvider')
  return ctx
}
