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
export type LineupSide = 'Attack' | 'Defense'
export type ExecutionType = 'Execute' | 'Post-plant' | 'Retake' | 'One-Way' | 'Clear / Disrupt' | 'Setup / Trap'
export type LineupDifficulty = 'Easy' | 'Medium' | 'Hard'

// Section 4 Consistent Color System:
// Red Circle = Player starting position | Red Arrow = Movement / Facing | Yellow = Crosshair | Blue = Ability placement | Green = Landing / Effect zone
export type AnnotationColorKey = 'red' | 'yellow' | 'blue' | 'green' | 'white' | 'amber' | 'violet'

export type VisualAnnotationTool =
  | 'select'
  | 'red-circle'
  | 'red-arrow'
  | 'yellow-crosshair'
  | 'blue-marker'
  | 'green-landing'
  | 'step-number'
  | 'movement-line'
  | 'trajectory-path'
  | 'text-label'
  | 'highlight-zone'
  // Legacy aliases retained cleanly so previously saved Studio annotations continue rendering
  | 'blue-arrow'
  | 'red-crosshair'
  | 'start-marker'
  | 'utility-marker'

export interface ContentProvenance {
  sourceUrl?: string
  creatorAttribution?: string
  licenseInfo?: string
  verificationDate?: string
}

export interface AnnotationItem {
  id: string
  tool: Exclude<VisualAnnotationTool, 'select'>
  color: AnnotationColorKey
  x: number // 0-100 percentage
  y: number // 0-100 percentage
  x2?: number // 0-100 percentage for arrows / lines / zones
  y2?: number // 0-100 percentage
  cx?: number // quadratic bezier control X for trajectory-path
  cy?: number // quadratic bezier control Y for trajectory-path
  radius?: number // percentage radius for zones / circles
  stepNumber?: number
  label?: string
}

export interface VisualStepSpec {
  stepNumber: number
  key: string
  title: string
  shortLabel: string
  callout: string
  description: string
  abilityConfigSummary?: string
  annotations: AnnotationItem[]
}

export interface LineupAbilityConfig {
  keybind: string
  chargeBars: string
  bounces: number
  stance: 'Standing' | 'Crouching' | 'Walk-Throw' | 'Run-Throw' | 'Jump-Throw' | 'Map Tablet' | 'Phase / Anchor'
  releaseCue: string
}

export interface TacticalLineup extends ContentProvenance {
  id: string
  title: string
  agentName: string
  abilityName: string
  abilitySlot: string
  mapName: string
  site: string // A | B | C | Mid
  type: LineupType
  side?: LineupSide
  executionType?: ExecutionType
  difficulty: LineupDifficulty
  startingPosition: string
  startingCallout?: string
  facingDirection?: string
  crosshairPlacement: string
  aimReference: string
  movementInstruction: string
  landingLocation: string
  tacticalPurpose: string
  patchCompatibility: string
  verified: boolean
  author?: string
  isCustomAdmin?: boolean
  minimapCoords: {
    fromX: number // 0-100 percentage on minimap
    fromY: number
    toX: number
    toY: number
    aimX?: number
    aimY?: number
    bounceX?: number
    bounceY?: number
  }
  abilityConfig?: LineupAbilityConfig
  videoRefUrl?: string
  createdAt?: string
}

export type SentinelName = 'Cypher' | 'Killjoy' | 'Sage' | 'Chamber' | 'Deadlock' | 'Vyse' | 'Veto'

export type SentinelSetupCategory =
  | 'Defensive Site Setup'
  | 'One-Way / Hidden Trap'
  | 'Anti-Flank Setup'
  | 'Retake Setup'
  | 'Post-Plant Setup'
  | 'Wall Boost & Off-Angle'

export interface SentinelUtilityNode {
  order: 1 | 2 | 3
  abilityName: string
  keybind: string
  placementCallout: string
  whyHere: string
  tacticalAdvantage: string
  x: number // 0-100 on minimap
  y: number // 0-100 on minimap
  x2?: number // for walls / tripwires / sightlines
  y2?: number
  zoneRadius?: number
}

export interface SentinelSetup extends ContentProvenance {
  id: string
  title: string
  agentName: SentinelName
  mapName: string
  site: string
  category: SentinelSetupCategory
  difficulty: LineupDifficulty
  patchCompatibility: string
  verified: boolean
  isCustomAdmin?: boolean
  siteOverviewSummary: string
  anchorPosition: {
    callout: string
    x: number
    y: number
    note: string
  }
  enemyEntryPaths: {
    fromX: number
    fromY: number
    toX: number
    toY: number
    label: string
  }[]
  utilities: SentinelUtilityNode[]
  whenEnemiesEnter: string[]
  enemyEntryDetection?: string
  retakeAndFallbackStrategy?: string
  counterplayVariation: string
  videoRefUrl?: string
}

export interface StepScreenshotOverride {
  targetKey: string // `${targetType}:${itemId}:step-${stepIndex}`
  imageDataUrl: string // resized JPG/PNG data URL stored in IndexedDB
  annotations: AnnotationItem[]
  updatedAt: string
  note?: string
}

export interface AnnotatedGuideProject {
  id: string
  title: string
  agentName: string
  mapName: string
  site: string
  sourceType: 'screenshot' | 'minimap'
  imageDataUrl?: string
  annotations: AnnotationItem[]
  instructions: string
  verified: boolean
  createdAt: string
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
