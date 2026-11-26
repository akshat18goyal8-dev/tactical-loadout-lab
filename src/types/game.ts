export type AgentRoleName = 'Duelist' | 'Controller' | 'Initiator' | 'Sentinel'

export interface AgentRole {
  uuid: string
  displayName: AgentRoleName | string
  description: string
  displayIcon: string
}

export type AbilitySlot = 'Ability1' | 'Ability2' | 'Grenade' | 'Ultimate' | 'Passive'

export interface AgentAbility {
  slot: AbilitySlot | string
  displayName: string
  description: string
  displayIcon: string | null
  // Enriched tactical metadata (from game rules + fallback defaults)
  cost: number
  charges: number
  isSignature: boolean
  ultPoints?: number
  keybind: string
}

export interface Agent {
  uuid: string
  displayName: string
  description: string
  developerName: string
  displayIcon: string
  fullPortrait: string | null
  bustPortrait: string | null
  killfeedPortrait: string | null
  background: string | null
  backgroundGradientColors: string[]
  role: AgentRole
  abilities: AgentAbility[]
  isNew?: boolean
  releaseNote?: string
}

export interface WeaponDamageRange {
  rangeStartMeters: number
  rangeEndMeters: number
  headDamage: number
  bodyDamage: number
  legDamage: number
}

export interface WeaponStats {
  fireRate: number
  magazineSize: number
  runSpeedMultiplier: number
  equipTimeSeconds: number
  reloadTimeSeconds: number
  firstBulletAccuracy: number
  shotgunPelletCount: number
  wallPenetration: string
  altFireType: string | null
  damageRanges: WeaponDamageRange[]
}

export interface WeaponShopData {
  cost: number
  category: string
  categoryText: string
  newImage: string | null
}

export interface Weapon {
  uuid: string
  displayName: string
  category: string
  displayIcon: string
  killStreamIcon: string | null
  shopData: WeaponShopData | null
  weaponStats: WeaponStats | null
  cost: number
  categoryLabel: string
  isSidearm: boolean
  isMelee: boolean
}

export interface GearItem {
  uuid: string
  displayName: string
  description: string
  displayIcon: string | null
  cost: number
}

export interface MapCallout {
  regionName: string
  superRegionName: string
  location: {
    x: number
    y: number
    z: number
  }
}

export interface GameMap {
  uuid: string
  displayName: string
  tacticalDescription: string
  coordinates: string
  displayIcon: string | null
  listViewIcon: string | null
  splash: string
  stylizedBackgroundImage: string | null
  xMultiplier: number
  yMultiplier: number
  xScalarToAdd: number
  yScalarToAdd: number
  validSites: string[]
  callouts: MapCallout[]
}

export interface GameVersion {
  manifestId: string
  branch: string
  version: string
  riotClientVersion: string
  buildDate: string
}

export type DataSourceStatus = 'live' | 'cached' | 'fallback' | 'error'

export interface CentralGameDatabase {
  version: GameVersion
  agents: Agent[]
  weapons: Weapon[]
  gear: GearItem[]
  maps: GameMap[]
  lastUpdatedAt: string
  source: DataSourceStatus
  validationWarnings: string[]
}
