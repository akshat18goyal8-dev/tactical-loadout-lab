import { VERIFIED_LINEUPS } from '../data/lineupsData'
import { SENTINEL_SETUPS } from '../data/sentinelSetupsData'
import { getUserLineups } from './storage'
import type { SentinelSetup, TacticalLineup } from '../types/lab'

const LS_ADMIN_LINEUPS = 'tll_admin_lineups_v1'
const LS_ADMIN_SETUPS = 'tll_admin_setups_v1'
const LS_HIDDEN_IDS = 'tll_admin_hidden_ids_v1'
export const CONTENT_STORE_EVENT = 'tll-content-store-updated'

function emitStoreChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONTENT_STORE_EVENT))
  }
}

function readLs<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeLs<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors cleanly
  }
  emitStoreChange()
}

export function getAdminLineups(): TacticalLineup[] {
  return readLs<TacticalLineup[]>(LS_ADMIN_LINEUPS, [])
}

export function getAdminSetups(): SentinelSetup[] {
  return readLs<SentinelSetup[]>(LS_ADMIN_SETUPS, [])
}

export function getHiddenContentIds(): string[] {
  return readLs<string[]>(LS_HIDDEN_IDS, [])
}

export function enrichLineupDefaults(l: TacticalLineup): TacticalLineup {
  const side = l.side ?? (l.type === 'Defense' || l.type === 'Retake' ? 'Defense' : 'Attack')
  const executionType =
    l.executionType ??
    (l.type === 'Post-plant'
      ? 'Post-plant'
      : l.type === 'Retake'
      ? 'Retake'
      : /one-way/i.test(l.title)
      ? 'One-Way'
      : /setup|trap|lockdown/i.test(l.title)
      ? 'Setup / Trap'
      : 'Execute')

  return {
    ...l,
    side,
    executionType,
    facingDirection: l.facingDirection || `Face toward ${l.mapName} ${l.site} (${l.startingCallout || 'anchor'}) aligning with landmark.`,
    creatorAttribution: l.creatorAttribution || (l.verified ? 'Tactical Loadout Lab Strategy Desk' : l.author || 'Community Contributor'),
    licenseInfo: l.licenseInfo || (l.verified ? 'Original In-House Strategy Data (Official Riot Minimap Refs)' : 'Unverified User Submission'),
    verificationDate: l.verificationDate || (l.verified ? '2026-11-28' : undefined),
    sourceUrl: l.sourceUrl || (l.verified ? 'https://playvalorant.com/en-us/maps/' : undefined),
  }
}

export function enrichSetupDefaults(s: SentinelSetup): SentinelSetup {
  const firstUtil = s.utilities[0]?.abilityName || 'Utility'
  const entryLabels = s.enemyEntryPaths.map((p) => p.label).join(' & ') || `Site ${s.site} chokes`
  return {
    ...s,
    enemyEntryDetection:
      s.enemyEntryDetection ||
      `Detects ${entryLabels} via ${firstUtil} (${s.utilities[0]?.placementCallout || 'choke'}): ${s.whenEnemiesEnter[0] || 'Triggers on enemy contact.'}`,
    retakeAndFallbackStrategy:
      s.retakeAndFallbackStrategy ||
      `Anchor ${s.anchorPosition.callout}; if outnumbered on choke break, fall back behind cover toward Spawn/Link while holding remaining utility for team retake. ${s.counterplayVariation}`,
    creatorAttribution: s.creatorAttribution || (s.verified ? 'Tactical Loadout Lab Sentinel Desk' : 'Community Contributor'),
    licenseInfo: s.licenseInfo || (s.verified ? 'Original In-House Setup Data (Official Riot Minimap Refs)' : 'Unverified Submission'),
    verificationDate: s.verificationDate || (s.verified ? '2026-11-28' : undefined),
    sourceUrl: s.sourceUrl || (s.verified ? 'https://playvalorant.com/en-us/agents/' : undefined),
  }
}

/**
 * Resolves all active Lineups (Admin/edited + community + unhidden verified built-ins).
 * Admin edits with matching ID override built-ins cleanly without mutating static bundles.
 */
export function getMergedLineups(): TacticalLineup[] {
  const hidden = new Set(getHiddenContentIds())
  const admin = getAdminLineups()
  const adminMap = new Map(admin.map((l) => [l.id, l]))
  const community = getUserLineups()

  const list: TacticalLineup[] = []
  const seen = new Set<string>()

  for (const item of admin) {
    if (!hidden.has(item.id) && !seen.has(item.id)) {
      list.push(enrichLineupDefaults(item))
      seen.add(item.id)
    }
  }
  for (const item of community) {
    if (!hidden.has(item.id) && !seen.has(item.id)) {
      list.push(enrichLineupDefaults(adminMap.get(item.id) ?? item))
      seen.add(item.id)
    }
  }
  for (const item of VERIFIED_LINEUPS) {
    if (!hidden.has(item.id) && !seen.has(item.id)) {
      list.push(enrichLineupDefaults(adminMap.get(item.id) ?? item))
      seen.add(item.id)
    }
  }
  return list
}

export function getMergedSentinelSetups(): SentinelSetup[] {
  const hidden = new Set(getHiddenContentIds())
  const admin = getAdminSetups()
  const adminMap = new Map(admin.map((s) => [s.id, s]))

  const list: SentinelSetup[] = []
  const seen = new Set<string>()

  for (const item of admin) {
    if (!hidden.has(item.id) && !seen.has(item.id)) {
      list.push(enrichSetupDefaults(item))
      seen.add(item.id)
    }
  }
  for (const item of SENTINEL_SETUPS) {
    if (!hidden.has(item.id) && !seen.has(item.id)) {
      list.push(enrichSetupDefaults(adminMap.get(item.id) ?? item))
      seen.add(item.id)
    }
  }
  return list
}

export function upsertAdminLineup(lineup: TacticalLineup): TacticalLineup[] {
  const cur = getAdminLineups()
  const next = [{ ...lineup, isCustomAdmin: true }, ...cur.filter((l) => l.id !== lineup.id)]
  // Also unhide if editing a previously hidden item
  const hidden = getHiddenContentIds().filter((id) => id !== lineup.id)
  try {
    localStorage.setItem(LS_HIDDEN_IDS, JSON.stringify(hidden))
  } catch {
    // ignore
  }
  writeLs(LS_ADMIN_LINEUPS, next)
  return getMergedLineups()
}

export function upsertAdminSetup(setup: SentinelSetup): SentinelSetup[] {
  const cur = getAdminSetups()
  const next = [{ ...setup, isCustomAdmin: true }, ...cur.filter((s) => s.id !== setup.id)]
  const hidden = getHiddenContentIds().filter((id) => id !== setup.id)
  try {
    localStorage.setItem(LS_HIDDEN_IDS, JSON.stringify(hidden))
  } catch {
    // ignore
  }
  writeLs(LS_ADMIN_SETUPS, next)
  return getMergedSentinelSetups()
}

export function deleteContentById(id: string): void {
  const adminLineups = getAdminLineups().filter((l) => l.id !== id)
  const adminSetups = getAdminSetups().filter((s) => s.id !== id)
  try {
    localStorage.setItem(LS_ADMIN_LINEUPS, JSON.stringify(adminLineups))
    localStorage.setItem(LS_ADMIN_SETUPS, JSON.stringify(adminSetups))
  } catch {
    // ignore
  }
  // If ID belongs to built-in or community list, record it in hidden IDs cleanly
  const builtInExists =
    VERIFIED_LINEUPS.some((l) => l.id === id) ||
    SENTINEL_SETUPS.some((s) => s.id === id) ||
    getUserLineups().some((u) => u.id === id)
  if (builtInExists) {
    const hidden = Array.from(new Set([...getHiddenContentIds(), id]))
    writeLs(LS_HIDDEN_IDS, hidden)
  } else {
    emitStoreChange()
  }
}

export function resetAdminOverrides(): void {
  try {
    localStorage.removeItem(LS_ADMIN_LINEUPS)
    localStorage.removeItem(LS_ADMIN_SETUPS)
    localStorage.removeItem(LS_HIDDEN_IDS)
  } catch {
    // ignore
  }
  emitStoreChange()
}

export function importAuthorizedJsonPayload(
  rawJson: string,
  meta: {
    sourceUrl: string
    creatorAttribution: string
    licenseInfo: string
    verificationDate: string
    markVerified: boolean
  },
): { lineupsImported: number; setupsImported: number; errors: string[] } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    return { lineupsImported: 0, setupsImported: 0, errors: ['Invalid JSON syntax.'] }
  }

  const lineupsArr: Partial<TacticalLineup>[] = []
  const setupsArr: Partial<SentinelSetup>[] = []

  if (Array.isArray(parsed)) {
    for (const row of parsed) {
      if (row && typeof row === 'object') {
        if ('utilities' in row) setupsArr.push(row as Partial<SentinelSetup>)
        else lineupsArr.push(row as Partial<TacticalLineup>)
      }
    }
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as { lineups?: Partial<TacticalLineup>[]; setups?: Partial<SentinelSetup>[] }
    if (Array.isArray(obj.lineups)) lineupsArr.push(...obj.lineups)
    if (Array.isArray(obj.setups)) setupsArr.push(...obj.setups)
  } else {
    return { lineupsImported: 0, setupsImported: 0, errors: ['Expected a JSON array or { lineups, setups } object.'] }
  }

  const hasValidAttribution = !!(meta.creatorAttribution.trim() && meta.licenseInfo.trim())
  const canVerify = meta.markVerified && hasValidAttribution
  const errors: string[] = []
  let lineupsImported = 0
  let setupsImported = 0

  for (const [idx, item] of lineupsArr.entries()) {
    if (!item.title || !item.agentName || !item.mapName || !item.startingPosition || !item.landingLocation) {
      errors.push(`Lineup #${idx + 1}: Missing required title/agentName/mapName/startingPosition/landingLocation.`)
      continue
    }
    const normalized: TacticalLineup = {
      id: item.id || `imp-lineup-${Date.now()}-${idx}`,
      title: String(item.title),
      agentName: String(item.agentName),
      abilityName: String(item.abilityName || 'Utility'),
      abilitySlot: String(item.abilitySlot || 'Ability1'),
      mapName: String(item.mapName),
      site: String(item.site || 'A'),
      type: item.type || 'Attack',
      side: item.side || (item.type === 'Defense' || item.type === 'Retake' ? 'Defense' : 'Attack'),
      executionType: item.executionType || 'Execute',
      difficulty: item.difficulty || 'Medium',
      startingPosition: String(item.startingPosition),
      startingCallout: item.startingCallout,
      facingDirection: item.facingDirection || `Face toward ${item.site || 'A'} Site reference`,
      crosshairPlacement: String(item.crosshairPlacement || 'See attached crosshair screenshot'),
      aimReference: String(item.aimReference || 'Align crosshair per visual marker'),
      movementInstruction: String(item.movementInstruction || 'Standard standing release'),
      landingLocation: String(item.landingLocation),
      tacticalPurpose: String(item.tacticalPurpose || 'Authorized tactical lineup import'),
      patchCompatibility: String(item.patchCompatibility || 'Patch 13.10'),
      verified: item.verified !== undefined ? Boolean(item.verified && canVerify) : canVerify,
      author: item.author || meta.creatorAttribution,
      sourceUrl: item.sourceUrl || meta.sourceUrl,
      creatorAttribution: item.creatorAttribution || meta.creatorAttribution,
      licenseInfo: item.licenseInfo || meta.licenseInfo,
      verificationDate: item.verificationDate || meta.verificationDate,
      videoRefUrl: item.videoRefUrl,
      minimapCoords: item.minimapCoords || { fromX: 30, fromY: 30, toX: 60, toY: 60 },
      abilityConfig: item.abilityConfig,
      createdAt: new Date().toISOString(),
      isCustomAdmin: true,
    }
    upsertAdminLineup(normalized)
    lineupsImported++
  }

  for (const [idx, item] of setupsArr.entries()) {
    if (!item.title || !item.agentName || !item.mapName || !Array.isArray(item.utilities) || item.utilities.length === 0) {
      errors.push(`Setup #${idx + 1}: Missing required title/agentName/mapName/utilities array.`)
      continue
    }
    const normalized: SentinelSetup = {
      id: item.id || `imp-setup-${Date.now()}-${idx}`,
      title: String(item.title),
      agentName: item.agentName,
      mapName: String(item.mapName),
      site: String(item.site || 'A'),
      category: item.category || 'Defensive Site Setup',
      difficulty: item.difficulty || 'Medium',
      patchCompatibility: String(item.patchCompatibility || 'Patch 13.10'),
      verified: item.verified !== undefined ? Boolean(item.verified && canVerify) : canVerify,
      isCustomAdmin: true,
      siteOverviewSummary: String(item.siteOverviewSummary || 'Authorized Sentinel setup import.'),
      anchorPosition: item.anchorPosition || { callout: `Site ${item.site || 'A'} Back`, x: 45, y: 45, note: 'Play safe anchor' },
      enemyEntryPaths: item.enemyEntryPaths || [],
      utilities: item.utilities,
      whenEnemiesEnter: item.whenEnemiesEnter || ['Trigger trap utility as attackers commit.'],
      enemyEntryDetection: item.enemyEntryDetection || 'Triggers on main choke contact.',
      retakeAndFallbackStrategy: item.retakeAndFallbackStrategy || 'Fall back safely toward CT link and wait for team.',
      counterplayVariation: String(item.counterplayVariation || 'Rotate trap angles every 2 rounds.'),
      sourceUrl: item.sourceUrl || meta.sourceUrl,
      creatorAttribution: item.creatorAttribution || meta.creatorAttribution,
      licenseInfo: item.licenseInfo || meta.licenseInfo,
      verificationDate: item.verificationDate || meta.verificationDate,
      videoRefUrl: item.videoRefUrl,
    }
    upsertAdminSetup(normalized)
    setupsImported++
  }

  return { lineupsImported, setupsImported, errors }
}
