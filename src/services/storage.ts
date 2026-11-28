import type { TacticalLineup } from '../types/lab'
import type { ChallengeRecord, SavedTeamComp } from '../types/roulette'

const KEYS = {
  HISTORY: 'tll_challenge_history_v1',
  FAV_AGENTS: 'tll_fav_agents_v1',
  FAV_WEAPONS: 'tll_fav_weapons_v1',
  USER_LINEUPS: 'tll_user_lineups_v1',
  SAVED_COMPS: 'tll_saved_comps_v1',
  SETTINGS: 'tll_app_settings_v1',
}

export interface AppSettings {
  autoRefreshDb: boolean
  reduceMotion: boolean
  defaultRegion: string
  compactMobileCards: boolean
}

const DEFAULT_SETTINGS: AppSettings = {
  autoRefreshDb: true,
  reduceMotion: false,
  defaultRegion: 'NA',
  compactMobileCards: false,
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function getChallengeHistory(): ChallengeRecord[] {
  return readJson<ChallengeRecord[]>(KEYS.HISTORY, [])
}

export function saveChallengeRecord(record: ChallengeRecord): ChallengeRecord[] {
  const current = getChallengeHistory()
  const next = [record, ...current].slice(0, 60)
  writeJson(KEYS.HISTORY, next)
  return next
}

export function deleteChallengeRecord(id: string): ChallengeRecord[] {
  const next = getChallengeHistory().filter((r) => r.id !== id)
  writeJson(KEYS.HISTORY, next)
  return next
}

export function clearChallengeHistory(): void {
  writeJson(KEYS.HISTORY, [])
}

export function getFavouriteAgents(): string[] {
  return readJson<string[]>(KEYS.FAV_AGENTS, [])
}

export function toggleFavouriteAgent(agentName: string): string[] {
  const current = getFavouriteAgents()
  const exists = current.includes(agentName)
  const next = exists ? current.filter((a) => a !== agentName) : [...current, agentName]
  writeJson(KEYS.FAV_AGENTS, next)
  return next
}

export function getFavouriteWeapons(): string[] {
  return readJson<string[]>(KEYS.FAV_WEAPONS, [])
}

export function toggleFavouriteWeapon(weaponName: string): string[] {
  const current = getFavouriteWeapons()
  const exists = current.includes(weaponName)
  const next = exists ? current.filter((w) => w !== weaponName) : [...current, weaponName]
  writeJson(KEYS.FAV_WEAPONS, next)
  return next
}

export function getUserLineups(): TacticalLineup[] {
  return readJson<TacticalLineup[]>(KEYS.USER_LINEUPS, [])
}

export function addUserLineup(lineup: TacticalLineup): TacticalLineup[] {
  const next = [lineup, ...getUserLineups()]
  writeJson(KEYS.USER_LINEUPS, next)
  return next
}

export function getSavedComps(): SavedTeamComp[] {
  return readJson<SavedTeamComp[]>(KEYS.SAVED_COMPS, [])
}

export function saveTeamComp(comp: SavedTeamComp): SavedTeamComp[] {
  const next = [comp, ...getSavedComps().filter((c) => c.id !== comp.id)].slice(0, 30)
  writeJson(KEYS.SAVED_COMPS, next)
  return next
}

export function deleteTeamComp(id: string): SavedTeamComp[] {
  const next = getSavedComps().filter((c) => c.id !== id)
  writeJson(KEYS.SAVED_COMPS, next)
  return next
}

export function getAppSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(KEYS.SETTINGS, {}) }
}

export function updateAppSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...getAppSettings(), ...patch }
  writeJson(KEYS.SETTINGS, next)
  return next
}
