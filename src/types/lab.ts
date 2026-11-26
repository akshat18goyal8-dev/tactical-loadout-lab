export type TutorialLevel = 'Beginner' | 'Intermediate' | 'Advanced'

export interface AgentTutorialContent {
  agentName: string
  beginner: {
    summary: string
    abilityUsage: string[]
    commonMistakes: string[]
  }
  intermediate: {
    summary: string
    attackStrategies: string[]
    defenseStrategies: string[]
    entryOrAnchor: string[]
  }
  advanced: {
    summary: string
    retakeTechniques: string[]
    postPlantTechniques: string[]
    abilityCombinations: string[]
    competitiveTips: string[]
  }
}

export type LineupType = 'Attack' | 'Defense' | 'Post-plant' | 'Retake'
export type LineupDifficulty = 'Easy' | 'Medium' | 'Hard'

export interface TacticalLineup {
  id: string
  title: string
  agentName: string
  abilityName: string
  abilitySlot: string
  mapName: string
  site: string
  type: LineupType
  difficulty: LineupDifficulty
  startingPosition: string
  crosshairPlacement: string
  aimReference: string
  movementInstruction: string
  landingLocation: string
  tacticalPurpose: string
  patchCompatibility: string
  verified: boolean
  author?: string
  minimapCoords: {
    fromX: number // 0-100 percentage on minimap
    fromY: number
    toX: number
    toY: number
  }
  videoRefUrl?: string
  createdAt?: string
}

export interface MapStrategyGuide {
  mapName: string
  specialMechanics: string[]
  attackerRoutes: string[]
  defenderSetups: string[]
  siteExecution: Record<string, string[]>
  retakeStrategies: string[]
  postPlantStrategies: string[]
  rotationStrategies: string[]
  commonMistakes: string[]
  recommendedRoles: string[]
  recommendedAgents: string[]
}
