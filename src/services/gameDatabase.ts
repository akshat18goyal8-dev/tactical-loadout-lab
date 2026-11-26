import fallbackSnapshot from '../data/fallbackSnapshot.json'
import { AGENT_META, enrichAgentAbility } from '../data/agentMeta'
import type {
  Agent,
  CentralGameDatabase,
  DataSourceStatus,
  GameMap,
  GameVersion,
  GearItem,
  Weapon,
} from '../types/game'

const API_BASE = 'https://valorant-api.com/v1'
const CACHE_KEY = 'tll_central_game_db_v1'
const CACHE_TTL_MS = 1000 * 60 * 60 * 6 // 6 hours

interface RawAgent {
  uuid: string
  displayName: string
  description: string
  developerName: string
  displayIcon: string
  fullPortrait: string | null
  bustPortrait: string | null
  killfeedPortrait: string | null
  background: string | null
  backgroundGradientColors?: string[]
  role: {
    uuid: string
    displayName: string
    description: string
    displayIcon: string
  } | null
  abilities: Array<{
    slot: string
    displayName: string
    description: string
    displayIcon: string | null
  }>
}

interface RawWeapon {
  uuid: string
  displayName: string
  category: string
  displayIcon: string
  killStreamIcon: string | null
  shopData: {
    cost: number
    category: string
    categoryText: string
    newImage: string | null
  } | null
  weaponStats: {
    fireRate: number
    magazineSize: number
    runSpeedMultiplier: number
    equipTimeSeconds: number
    reloadTimeSeconds: number
    firstBulletAccuracy: number
    shotgunPelletCount: number
    wallPenetration: string
    altFireType: string | null
    damageRanges: Array<{
      rangeStartMeters: number
      rangeEndMeters: number
      headDamage: number
      bodyDamage: number
      legDamage: number
    }>
  } | null
}

interface RawGear {
  uuid: string
  displayName: string
  description: string
  displayIcon: string | null
  shopData?: { cost: number } | null
  cost?: number
}

interface RawMap {
  uuid: string
  displayName: string
  tacticalDescription: string | null
  coordinates: string | null
  displayIcon: string | null
  listViewIcon: string | null
  splash: string | null
  stylizedBackgroundImage: string | null
  xMultiplier?: number
  yMultiplier?: number
  xScalarToAdd?: number
  yScalarToAdd?: number
  callouts?: Array<{
    regionName: string
    superRegionName: string
    location: { x: number; y: number; z: number }
  }> | null
}

export function extractValidSites(tacticalDescription: string | null, callouts: RawMap['callouts']): string[] {
  const sites = new Set<string>()
  if (tacticalDescription) {
    const matches = tacticalDescription.match(/\b[A-C]\b/g)
    if (matches) {
      matches.forEach((s) => sites.add(s))
    }
  }
  if (sites.size === 0 && Array.isArray(callouts)) {
    callouts.forEach((c) => {
      if (['A', 'B', 'C'].includes(c.superRegionName)) {
        sites.add(c.superRegionName)
      }
    })
  }
  if (sites.size === 0) return ['A', 'B']
  return Array.from(sites).sort()
}

function validateAndNormalizeAgents(rawAgents: RawAgent[], warnings: string[]): Agent[] {
  const valid: Agent[] = []
  for (const raw of rawAgents) {
    if (!raw?.uuid || !raw?.displayName || !raw?.role?.displayName) {
      warnings.push(`Skipped invalid agent record (${raw?.displayName ?? 'unknown'}).`)
      continue
    }
    const meta = AGENT_META[raw.displayName]
    valid.push({
      uuid: raw.uuid,
      displayName: raw.displayName,
      description: raw.description || '',
      developerName: raw.developerName || raw.displayName,
      displayIcon: raw.displayIcon || '',
      fullPortrait: raw.fullPortrait || raw.bustPortrait || raw.displayIcon || null,
      bustPortrait: raw.bustPortrait || raw.fullPortrait || null,
      killfeedPortrait: raw.killfeedPortrait || null,
      background: raw.background || null,
      backgroundGradientColors: Array.isArray(raw.backgroundGradientColors) ? raw.backgroundGradientColors : [],
      role: raw.role,
      abilities: Array.isArray(raw.abilities)
        ? raw.abilities.map((ab) => enrichAgentAbility(raw.displayName, ab))
        : [],
      isNew: meta?.isNew ?? false,
      releaseNote: meta?.releaseNote,
    })
  }
  return valid.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

function validateAndNormalizeWeapons(rawWeapons: RawWeapon[], warnings: string[]): Weapon[] {
  const valid: Weapon[] = []
  for (const raw of rawWeapons) {
    if (!raw?.uuid || !raw?.displayName) {
      warnings.push(`Skipped invalid weapon record.`)
      continue
    }
    const isMelee = raw.category === 'EEquippableCategory::Melee' || raw.displayName === 'Melee'
    const isSidearm = raw.category === 'EEquippableCategory::Sidearm' || raw.shopData?.category === 'Pistols'
    const cost = typeof raw.shopData?.cost === 'number' && raw.shopData.cost >= 0 ? raw.shopData.cost : 0

    valid.push({
      uuid: raw.uuid,
      displayName: raw.displayName,
      category: raw.category,
      displayIcon: raw.displayIcon || '',
      killStreamIcon: raw.killStreamIcon || null,
      shopData: raw.shopData,
      weaponStats: raw.weaponStats,
      cost,
      categoryLabel: isMelee ? 'Melee' : raw.shopData?.category || raw.shopData?.categoryText || 'Firearm',
      isSidearm,
      isMelee,
    })
  }
  return valid.sort((a, b) => {
    if (a.isMelee && !b.isMelee) return 1
    if (!a.isMelee && b.isMelee) return -1
    return a.cost - b.cost || a.displayName.localeCompare(b.displayName)
  })
}

function validateAndNormalizeGear(rawGear: RawGear[]): GearItem[] {
  return rawGear
    .filter((g) => g?.uuid && g?.displayName)
    .map((g) => ({
      uuid: g.uuid,
      displayName: g.displayName,
      description: g.description || '',
      displayIcon: g.displayIcon || null,
      cost: typeof g.cost === 'number' ? g.cost : typeof g.shopData?.cost === 'number' ? g.shopData.cost : 0,
    }))
    .sort((a, b) => a.cost - b.cost)
}

function validateAndNormalizeMaps(rawMaps: RawMap[], warnings: string[]): GameMap[] {
  const valid: GameMap[] = []
  const seenNames = new Set<string>()
  for (const raw of rawMaps) {
    // Only include standard tactical competitive/unrated maps with Sites
    if (!raw?.uuid || !raw?.displayName || !raw.tacticalDescription || !raw.tacticalDescription.includes('Sites')) {
      continue
    }
    if (seenNames.has(raw.displayName)) continue
    seenNames.add(raw.displayName)

    if (!raw.splash && !raw.displayIcon) {
      warnings.push(`Map ${raw.displayName} missing artwork; skipped.`)
      continue
    }

    valid.push({
      uuid: raw.uuid,
      displayName: raw.displayName,
      tacticalDescription: raw.tacticalDescription,
      coordinates: raw.coordinates || 'CLASSIFIED',
      displayIcon: raw.displayIcon || null,
      listViewIcon: raw.listViewIcon || null,
      splash: raw.splash || raw.listViewIcon || '',
      stylizedBackgroundImage: raw.stylizedBackgroundImage || null,
      xMultiplier: raw.xMultiplier ?? 0,
      yMultiplier: raw.yMultiplier ?? 0,
      xScalarToAdd: raw.xScalarToAdd ?? 0,
      yScalarToAdd: raw.yScalarToAdd ?? 0,
      validSites: extractValidSites(raw.tacticalDescription, raw.callouts),
      callouts: Array.isArray(raw.callouts) ? raw.callouts : [],
    })
  }
  return valid.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export function buildDatabaseFromPayload(params: {
  version: GameVersion
  agents: RawAgent[]
  weapons: RawWeapon[]
  gear: RawGear[]
  maps: RawMap[]
  lastUpdatedAt: string
  source: DataSourceStatus
}): CentralGameDatabase {
  const warnings: string[] = []
  const agents = validateAndNormalizeAgents(params.agents, warnings)
  const weapons = validateAndNormalizeWeapons(params.weapons, warnings)
  const gear = validateAndNormalizeGear(params.gear)
  const maps = validateAndNormalizeMaps(params.maps, warnings)

  if (agents.length === 0 || weapons.length === 0 || maps.length === 0) {
    throw new Error('Validation failed: incomplete dataset from API.')
  }

  return {
    version: params.version,
    agents,
    weapons,
    gear,
    maps,
    lastUpdatedAt: params.lastUpdatedAt,
    source: params.source,
    validationWarnings: warnings,
  }
}

export function getFallbackDatabase(): CentralGameDatabase {
  const snap = fallbackSnapshot as unknown as {
    version: GameVersion
    agents: RawAgent[]
    weapons: RawWeapon[]
    gear: RawGear[]
    maps: RawMap[]
    fetchedAt: string
  }
  return buildDatabaseFromPayload({
    version: snap.version,
    agents: snap.agents,
    weapons: snap.weapons,
    gear: snap.gear,
    maps: snap.maps,
    lastUpdatedAt: snap.fetchedAt,
    source: 'fallback',
  })
}

export function loadCachedDatabase(): { db: CentralGameDatabase; isStale: boolean } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CentralGameDatabase
    if (!parsed?.agents?.length || !parsed?.weapons?.length || !parsed?.maps?.length || !parsed?.version?.version) {
      return null
    }
    const ageMs = Date.now() - new Date(parsed.lastUpdatedAt).getTime()
    return {
      db: { ...parsed, source: 'cached' },
      isStale: Number.isNaN(ageMs) || ageMs > CACHE_TTL_MS,
    }
  } catch {
    return null
  }
}

async function fetchJson<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`)
    }
    const json = (await res.json()) as { status: number; data: T }
    if (json.status !== 200 || !json.data) {
      throw new Error(`Invalid API response status from ${url}`)
    }
    return json.data
  } finally {
    window.clearTimeout(timer)
  }
}

export async function fetchLiveGameDatabase(): Promise<CentralGameDatabase> {
  const [version, agents, weapons, gear, maps] = await Promise.all([
    fetchJson<GameVersion>(`${API_BASE}/version`),
    fetchJson<RawAgent[]>(`${API_BASE}/agents?isPlayableCharacter=true`),
    fetchJson<RawWeapon[]>(`${API_BASE}/weapons`),
    fetchJson<RawGear[]>(`${API_BASE}/gear`),
    fetchJson<RawMap[]>(`${API_BASE}/maps`),
  ])

  const db = buildDatabaseFromPayload({
    version,
    agents,
    weapons,
    gear,
    maps,
    lastUpdatedAt: new Date().toISOString(),
    source: 'live',
  })

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(db))
  } catch {
    // Ignore storage quota issues
  }

  return db
}
