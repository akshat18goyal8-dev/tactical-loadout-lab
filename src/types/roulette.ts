export type BuyStrategy = 'ECO' | 'BALANCED' | 'FULL'
export type Side = 'Attacker' | 'Defender'
export type RoundType = 'Pistol' | 'Eco / Save' | 'Half-Buy / Force' | 'Full Buy' | 'Bonus'

export interface AbilityPurchaseItem {
  slot: string
  keybind: string
  displayName: string
  displayIcon: string | null
  unitCost: number
  maxCharges: number
  recommendedCharges: number
  totalCost: number
  isSignature: boolean
  isUltimate: boolean
  allowed: boolean
}

export interface LoadoutRecommendation {
  strategy: BuyStrategy
  availableCredits: number
  totalSpent: number
  remainingCredits: number
  primaryWeapon: {
    uuid: string
    displayName: string
    cost: number
    category: string
    displayIcon: string
    alreadyOwned: boolean
  } | null
  sidearm: {
    uuid: string
    displayName: string
    cost: number
    displayIcon: string
    alreadyOwned: boolean
  }
  shield: {
    uuid: string | null
    displayName: string
    cost: number
    displayIcon: string | null
  }
  abilities: AbilityPurchaseItem[]
  roundType: RoundType
  ultReady: boolean
  reasoning: string[]
}

export interface AbilityRestrictionResult {
  agentUuid: string
  agentName: string
  selectedAbilities: AbilityPurchaseItem[]
  restrictedAbilities: AbilityPurchaseItem[]
  ruleLabel: string
  ultPointsRequired: number
}

export interface ChallengeRecord {
  id: string
  createdAt: string
  mode: 'solo' | 'duo' | 'trio' | 'five-stack' | 'ai-loadout' | 'blind' | 'random-round' | 'ability'
  title: string
  summary: string
  mapName?: string
  site?: string
  side?: Side
  strategy?: BuyStrategy
  players: {
    playerName: string
    agentName: string
    agentRole: string
    agentIcon: string
    weaponName?: string
    weaponIcon?: string
    credits?: number
    restriction?: string
  }[]
  teamAnalysis?: {
    scoreLabel: string
    roles: Record<string, number>
  }
  metadata?: Record<string, string | number | boolean>
}

export type CompPresetId =
  | 'standard'
  | 'double-initiator'
  | 'double-controller'
  | 'double-sentinel'
  | 'custom'

export type TeamStrategyBias =
  | 'Balanced Flex'
  | 'Aggressive Dive'
  | 'Default Control'
  | 'Double Trap Anchor'
  | 'Retake Heavy'

export interface CompPresetSpec {
  id: CompPresetId
  label: string
  shortLabel: string
  description: string
  targets: Record<'Controller' | 'Sentinel' | 'Initiator' | 'Duelist', number>
}

export interface BalancedPlayerSlot {
  playerName: string
  preferredRole: 'Any' | 'Controller' | 'Sentinel' | 'Initiator' | 'Duelist'
  locked: boolean
  agent: import('./game').Agent
  fitReason?: string
}

export interface SavedTeamComp {
  id: string
  createdAt: string
  name: string
  presetId: CompPresetId
  mapName: string
  strategyBias: TeamStrategyBias
  score: number
  grade: string
  slots: {
    playerName: string
    preferredRole: 'Any' | 'Controller' | 'Sentinel' | 'Initiator' | 'Duelist'
    locked: boolean
    agentName: string
    agentRole: string
  }[]
}
