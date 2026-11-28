import { AGENT_META } from '../data/agentMeta'
import type { Agent, AgentRoleName, CentralGameDatabase, GameMap, Weapon } from '../types/game'
import type {
  AbilityPurchaseItem,
  AbilityRestrictionResult,
  BalancedPlayerSlot,
  BuyStrategy,
  CompPresetId,
  CompPresetSpec,
  LoadoutRecommendation,
  RoundType,
  TeamStrategyBias,
} from '../types/roulette'

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function getValidSitesForMap(map: GameMap | undefined): string[] {
  if (!map || !map.validSites.length) return ['A', 'B']
  return map.validSites
}

export function validateSiteForMap(map: GameMap | undefined, site: string): string {
  const valid = getValidSitesForMap(map)
  if (valid.includes(site)) return site
  return valid[0]
}

export interface LoadoutInput {
  db: CentralGameDatabase
  agent: Agent
  availableCredits: number
  strategy: BuyStrategy
  roundType: RoundType
  existingWeaponName?: string
  ultReady?: boolean
  restrictedSlots?: string[]
  preferredWeaponCategory?: string
}

export function generateAiLoadout(input: LoadoutInput): LoadoutRecommendation {
  const {
    db,
    agent,
    availableCredits,
    strategy,
    roundType,
    existingWeaponName = 'None',
    ultReady = false,
    restrictedSlots = [],
  } = input

  const budget = Math.max(0, Math.min(16000, Math.floor(availableCredits)))
  let remaining = budget
  const reasoning: string[] = []

  const existingWeapon =
    existingWeaponName !== 'None'
      ? db.weapons.find((w) => w.displayName.toLowerCase() === existingWeaponName.toLowerCase()) ?? null
      : null

  const classic = db.weapons.find((w) => w.displayName === 'Classic') ?? db.weapons[0]
  const heavyArmor = db.gear.find((g) => g.displayName === 'Heavy Armor')
  const regenShield = db.gear.find((g) => g.displayName === 'Regen Shield')
  const lightArmor = db.gear.find((g) => g.displayName === 'Light Armor')

  const firearms = db.weapons.filter((w) => !w.isMelee)
  const primaries = firearms.filter((w) => !w.isSidearm)
  const sidearms = firearms.filter((w) => w.isSidearm)

  // Determine target reserve for ECO/BALANCED
  const targetReserve =
    strategy === 'ECO'
      ? Math.min(budget, roundType === 'Pistol' ? 0 : Math.max(0, budget - 1400))
      : strategy === 'BALANCED'
      ? roundType === 'Full Buy'
        ? 400
        : Math.min(1000, Math.floor(budget * 0.2))
      : 0

  let spendable = Math.max(0, budget - targetReserve)
  if (strategy === 'ECO' && roundType === 'Pistol') {
    spendable = Math.min(budget, 800)
  }

  let chosenPrimary: LoadoutRecommendation['primaryWeapon'] = null
  let chosenSidearm: LoadoutRecommendation['sidearm'] = {
    uuid: classic.uuid,
    displayName: classic.displayName,
    cost: 0,
    displayIcon: classic.displayIcon,
    alreadyOwned: true,
  }

  if (existingWeapon && !existingWeapon.isMelee) {
    if (existingWeapon.isSidearm) {
      chosenSidearm = {
        uuid: existingWeapon.uuid,
        displayName: existingWeapon.displayName,
        cost: 0,
        displayIcon: existingWeapon.displayIcon,
        alreadyOwned: true,
      }
      reasoning.push(`Retaining existing ${existingWeapon.displayName} (0 CR) to maximize utility & armor value.`)
    } else {
      chosenPrimary = {
        uuid: existingWeapon.uuid,
        displayName: existingWeapon.displayName,
        cost: 0,
        category: existingWeapon.categoryLabel,
        displayIcon: existingWeapon.displayIcon,
        alreadyOwned: true,
      }
      reasoning.push(`Keeping carried ${existingWeapon.displayName} (0 CR), freeing budget for shields and utility.`)
    }
  }

  // Reserve minimum utility budget if strategy is BALANCED or FULL
  const utilityPriorityReserve =
    strategy === 'FULL' ? Math.min(400, spendable) : strategy === 'BALANCED' ? Math.min(250, spendable) : 0

  // 1. Choose primary / sidearm weapon within budget
  if (!chosenPrimary) {
    const weaponMaxBudget = Math.max(0, spendable - utilityPriorityReserve)
    const affordablePrimaries = primaries.filter((w) => w.cost <= weaponMaxBudget)

    if (roundType === 'Pistol' || strategy === 'ECO') {
      // Eco / Pistol weapon selection
      if (strategy === 'ECO' && budget >= 2400 && roundType !== 'Pistol') {
        const cheapEcoSidearms = sidearms.filter((w) => w.cost > 0 && w.cost <= Math.min(800, spendable))
        const pick = cheapEcoSidearms.find((w) => w.displayName === 'Ghost' || w.displayName === 'Sheriff') ?? cheapEcoSidearms[0]
        if (pick && (!chosenSidearm.alreadyOwned || chosenSidearm.displayName === 'Classic')) {
          if (strategy === 'ECO' && budget < 3200) {
            chosenSidearm = {
              uuid: pick.uuid,
              displayName: pick.displayName,
              cost: pick.cost,
              displayIcon: pick.displayIcon,
              alreadyOwned: false,
            }
            remaining -= pick.cost
            reasoning.push(`ECO pick: ${pick.displayName} (${pick.cost} CR) keeps bank healthy for next full-buy round.`)
          }
        }
      } else if (roundType === 'Pistol') {
        const pistolChoices = sidearms.filter((w) => w.cost > 0 && w.cost <= budget)
        const desiredPistol =
          strategy === 'FULL'
            ? pistolChoices.find((w) => w.displayName === 'Sheriff') ?? pistolChoices.find((w) => w.displayName === 'Ghost')
            : pistolChoices.find((w) => w.displayName === 'Ghost' || w.displayName === 'Bandit' || w.displayName === 'Frenzy')
        if (desiredPistol && desiredPistol.cost <= remaining) {
          chosenSidearm = {
            uuid: desiredPistol.uuid,
            displayName: desiredPistol.displayName,
            cost: desiredPistol.cost,
            displayIcon: desiredPistol.displayIcon,
            alreadyOwned: false,
          }
          remaining -= desiredPistol.cost
          reasoning.push(`Pistol round upgrade to ${desiredPistol.displayName} (${desiredPistol.cost} CR).`)
        }
      }
    } else if (affordablePrimaries.length > 0) {
      let pickedPrimary: Weapon | undefined
      if (strategy === 'FULL') {
        // Prefer top rifles/snipers based on budget (Vandal/Phantom/Warden/Operator/Odin)
        const tierOrder = ['Vandal', 'Phantom', 'Warden', 'Operator', 'Outlaw', 'Guardian', 'Bulldog', 'Spectre', 'Marshal', 'Ares', 'Stinger', 'Bucky']
        for (const name of tierOrder) {
          const match = affordablePrimaries.find((w) => w.displayName === name)
          if (match) {
            pickedPrimary = match
            break
          }
        }
        pickedPrimary = pickedPrimary ?? affordablePrimaries[affordablePrimaries.length - 1]
      } else {
        // BALANCED: practical rifle or SMG/Bulldog leaving credits for shields & abilities
        const balancedTarget = Math.max(850, remaining - 900)
        const practical = primaries.filter((w) => w.cost <= balancedTarget)
        const pool = practical.length > 0 ? practical : affordablePrimaries
        const tierOrder = ['Phantom', 'Vandal', 'Bulldog', 'Guardian', 'Spectre', 'Outlaw', 'Marshal', 'Stinger', 'Bucky']
        for (const name of tierOrder) {
          const match = pool.find((w) => w.displayName === name)
          if (match) {
            pickedPrimary = match
            break
          }
        }
        pickedPrimary = pickedPrimary ?? pool[pool.length - 1]
      }

      if (pickedPrimary && pickedPrimary.cost <= remaining) {
        chosenPrimary = {
          uuid: pickedPrimary.uuid,
          displayName: pickedPrimary.displayName,
          cost: pickedPrimary.cost,
          category: pickedPrimary.categoryLabel,
          displayIcon: pickedPrimary.displayIcon,
          alreadyOwned: false,
        }
        remaining -= pickedPrimary.cost
        reasoning.push(`${strategy} primary selection: ${pickedPrimary.displayName} (${pickedPrimary.cost} CR).`)
      }
    } else {
      // Cannot afford primary; check sidearm upgrade
      const affordableSidearms = sidearms.filter((w) => w.cost > 0 && w.cost <= Math.min(remaining, spendable))
      const bestSidearm = affordableSidearms[affordableSidearms.length - 1]
      if (bestSidearm && bestSidearm.cost <= remaining) {
        chosenSidearm = {
          uuid: bestSidearm.uuid,
          displayName: bestSidearm.displayName,
          cost: bestSidearm.cost,
          displayIcon: bestSidearm.displayIcon,
          alreadyOwned: false,
        }
        remaining -= bestSidearm.cost
        reasoning.push(`Budget favors upgraded sidearm ${bestSidearm.displayName} (${bestSidearm.cost} CR) over forcing a weak primary.`)
      }
    }
  }

  // 2. Choose Shield within remaining budget
  let chosenShield: LoadoutRecommendation['shield'] = {
    uuid: null,
    displayName: 'No Armor',
    cost: 0,
    displayIcon: null,
  }

  const maxArmorSpend = strategy === 'ECO' ? Math.min(remaining, 400) : remaining
  if (strategy === 'FULL' && heavyArmor && heavyArmor.cost <= maxArmorSpend) {
    chosenShield = {
      uuid: heavyArmor.uuid,
      displayName: heavyArmor.displayName,
      cost: heavyArmor.cost,
      displayIcon: heavyArmor.displayIcon,
    }
    remaining -= heavyArmor.cost
    reasoning.push(`Equipped Heavy Armor (${heavyArmor.cost} CR) for 150 total effective HP.`)
  } else if (strategy !== 'ECO' && regenShield && regenShield.cost <= maxArmorSpend && remaining - regenShield.cost >= 300) {
    chosenShield = {
      uuid: regenShield.uuid,
      displayName: regenShield.displayName,
      cost: regenShield.cost,
      displayIcon: regenShield.displayIcon,
    }
    remaining -= regenShield.cost
    reasoning.push(`Equipped Regen Shield (${regenShield.cost} CR) to sustain multi-duel skirmishes while preserving ability funds.`)
  } else if (lightArmor && lightArmor.cost <= maxArmorSpend) {
    if (strategy === 'ECO' && roundType !== 'Pistol' && budget < 1800) {
      reasoning.push('Skipped armor on hard ECO to protect next round’s rifle buy.')
    } else {
      chosenShield = {
        uuid: lightArmor.uuid,
        displayName: lightArmor.displayName,
        cost: lightArmor.cost,
        displayIcon: lightArmor.displayIcon,
      }
      remaining -= lightArmor.cost
      reasoning.push(`Equipped Light Armor (${lightArmor.cost} CR) within remaining credit ceiling.`)
    }
  }

  // 3. Purchase abilities within remaining budget
  const purchasableAbilities = agent.abilities.filter((ab) => ab.slot !== 'Passive')
  const abilityItems: AbilityPurchaseItem[] = purchasableAbilities.map((ab) => {
    const isUltimate = ab.slot === 'Ultimate'
    const allowed = !restrictedSlots.includes(ab.slot)
    if (isUltimate) {
      return {
        slot: ab.slot,
        keybind: ab.keybind,
        displayName: ab.displayName,
        displayIcon: ab.displayIcon,
        unitCost: 0,
        maxCharges: 1,
        recommendedCharges: ultReady && allowed ? 1 : 0,
        totalCost: 0,
        isSignature: false,
        isUltimate: true,
        allowed,
      }
    }
    if (ab.isSignature || ab.cost === 0) {
      return {
        slot: ab.slot,
        keybind: ab.keybind,
        displayName: ab.displayName,
        displayIcon: ab.displayIcon,
        unitCost: 0,
        maxCharges: Math.max(1, ab.charges),
        recommendedCharges: allowed ? 1 : 0,
        totalCost: 0,
        isSignature: ab.isSignature,
        isUltimate: false,
        allowed,
      }
    }

    let desiredCharges = 0
    if (allowed) {
      const targetCharges =
        strategy === 'FULL' ? ab.charges : strategy === 'BALANCED' ? Math.max(1, Math.ceil(ab.charges / 2)) : 1
      for (let c = 0; c < targetCharges; c++) {
        if (remaining >= ab.cost) {
          if (strategy === 'ECO' && desiredCharges >= 1) break
          remaining -= ab.cost
          desiredCharges++
        }
      }
    }

    return {
      slot: ab.slot,
      keybind: ab.keybind,
      displayName: ab.displayName,
      displayIcon: ab.displayIcon,
      unitCost: ab.cost,
      maxCharges: ab.charges,
      recommendedCharges: desiredCharges,
      totalCost: desiredCharges * ab.cost,
      isSignature: ab.isSignature,
      isUltimate: false,
      allowed,
    }
  })

  if (ultReady) {
    const ultName = agent.abilities.find((a) => a.slot === 'Ultimate')?.displayName ?? 'Ultimate'
    reasoning.push(`${ultName} is ONLINE — prioritize round-swing positioning and coordinate with team utility.`)
  }
  if (restrictedSlots.length > 0) {
    reasoning.push(`Challenge restriction active: ${restrictedSlots.length} ability slot(s) locked out.`)
  }

  const totalSpent = budget - remaining
  return {
    strategy,
    availableCredits: budget,
    totalSpent,
    remainingCredits: remaining,
    primaryWeapon: chosenPrimary,
    sidearm: chosenSidearm,
    shield: chosenShield,
    abilities: abilityItems,
    roundType,
    ultReady,
    reasoning,
  }
}

export function generateAbilityChallenge(agent: Agent, difficulty: 'Mild' | 'Strict' | 'Chaos' = 'Strict'): AbilityRestrictionResult {
  const ultAbility = agent.abilities.find((a) => a.slot === 'Ultimate')
  const meta = AGENT_META[agent.displayName]
  const ultPointsRequired = ultAbility?.ultPoints ?? meta?.ultPoints ?? 8

  const activeAbilities = agent.abilities.filter((a) => a.slot !== 'Passive')
  const nonUlt = activeAbilities.filter((a) => a.slot !== 'Ultimate')

  const restrictCount = difficulty === 'Mild' ? 1 : difficulty === 'Strict' ? 2 : Math.max(2, nonUlt.length)
  const shuffled = shuffleArray(nonUlt)
  const restrictedSet = new Set(shuffled.slice(0, Math.min(restrictCount, shuffled.length)).map((a) => a.slot))

  if (difficulty === 'Chaos' && ultAbility && Math.random() > 0.45) {
    restrictedSet.add(ultAbility.slot)
  }

  const mapped: AbilityPurchaseItem[] = activeAbilities.map((ab) => {
    const allowed = !restrictedSet.has(ab.slot)
    return {
      slot: ab.slot,
      keybind: ab.keybind,
      displayName: ab.displayName,
      displayIcon: ab.displayIcon,
      unitCost: ab.cost,
      maxCharges: Math.max(1, ab.charges),
      recommendedCharges: allowed ? Math.max(1, ab.charges) : 0,
      totalCost: allowed ? ab.cost * Math.max(1, ab.charges) : 0,
      isSignature: ab.isSignature,
      isUltimate: ab.slot === 'Ultimate',
      allowed,
    }
  })

  return {
    agentUuid: agent.uuid,
    agentName: agent.displayName,
    selectedAbilities: mapped.filter((m) => m.allowed),
    restrictedAbilities: mapped.filter((m) => !m.allowed),
    ruleLabel:
      difficulty === 'Mild'
        ? 'Single Ability Lockout — Adapt your default setup without one utility piece.'
        : difficulty === 'Strict'
        ? 'Signature Squeeze — Two core abilities restricted; rely on gunplay & teamwork.'
        : 'Tactical Lockdown — Minimal utility permitted; pure crosshair & positioning.',
    ultPointsRequired,
  }
}

export interface TeamSynergyReport {
  roles: Record<'Duelist' | 'Controller' | 'Initiator' | 'Sentinel', number>
  score: number
  grade: 'S-TIER' | 'A-TIER' | 'B-TIER' | 'RISKY'
  strengths: string[]
  weaknesses: string[]
  abilityCombos: string[]
  mapRecommendations: {
    mapName: string
    fitScore: number
    sitePlan: string
  }[]
}

export function analyzeTeamComposition(agents: Agent[], maps: GameMap[]): TeamSynergyReport {
  const roles = {
    Duelist: 0,
    Controller: 0,
    Initiator: 0,
    Sentinel: 0,
  }

  for (const ag of agents) {
    const r = ag.role?.displayName
    if (r === 'Duelist' || r === 'Controller' || r === 'Initiator' || r === 'Sentinel') {
      roles[r]++
    }
  }

  let score = 60
  const strengths: string[] = []
  const weaknesses: string[] = []
  const abilityCombos: string[] = []

  if (roles.Controller >= 1) {
    score += 15
    strengths.push(
      roles.Controller >= 2
        ? 'Double-Controller coverage enables deep map splits, lurking smokes, and long post-plant stalls.'
        : 'Dedicated Controller provides reliable sightline denial on both executes and retakes.',
    )
  } else {
    score -= 22
    weaknesses.push('No Controller: Attacking long sightlines and blocking Operator angles will be extremely difficult.')
  }

  if (roles.Initiator >= 1) {
    score += 12
    strengths.push(
      roles.Initiator >= 2
        ? 'Double-Initiator setup dominates information warfare, flash-clearing, and retake utility.'
        : 'Initiator utility supports clean site entries and clears deep defender pockets.',
    )
  } else {
    score -= 14
    weaknesses.push('No Initiator: Hard-clearing corners requires dry-peeking or trading with Duelist utility.')
  }

  if (roles.Sentinel >= 1) {
    score += 10
    strengths.push('Sentinel anchor secures flanks on Attack and slows fast executes on Defense.')
  } else {
    score -= 10
    weaknesses.push('No Sentinel: Weak flank protection during splits; players must assign manual flank watch.')
  }

  if (roles.Duelist >= 1 && roles.Duelist <= 2) {
    score += 8
    strengths.push('Balanced Duelist presence creates entry pressure without sacrificing team utility.')
  } else if (roles.Duelist === 0) {
    score -= 8
    weaknesses.push('Zero Duelists: Team lacks explosive dash/entry space-making; must rely on coordinated util.')
  } else if (roles.Duelist >= 3) {
    score -= 12
    weaknesses.push('Role Overflow (3+ Duelists): Excess entry overlap leaves mid-round and site-hold utility thin.')
  }

  if (roles.Sentinel >= 3) {
    score -= 14
    weaknesses.push('Role Overflow (3+ Sentinels): Passive anchor redundancy hurts Attack entry speed and space taking.')
  }
  if (roles.Controller >= 3) {
    score -= 12
    weaknesses.push('Role Overflow (3+ Controllers): Redundant smoke utility at the expense of flash/info or entry.')
  }
  if (roles.Initiator >= 3) {
    score -= 10
    weaknesses.push('Role Overflow (3+ Initiators): Missing reliable site lockdown or smoke sustain.')
  }

  // Specific named synergies
  const names = new Set(agents.map((a) => a.displayName))
  const has = (n: string) => names.has(n)

  if (has('Jett') && has('Sova')) {
    abilityCombos.push('Jett + Sova: Recon Bolt back-site reveals anchors right as Jett dashes into Cloudburst.')
  }
  if ((has('Omen') || has('Brimstone') || has('Clove') || has('Miks')) && (has('Jett') || has('Raze') || has('Neon') || has('Waylay'))) {
    abilityCombos.push('Smoke + Dive Entry: Controller blocks defender crossfires so Duelist takes isolated 1v1s on site.')
  }
  if (has('Fade') && has('Raze')) {
    abilityCombos.push('Fade Seize + Raze Paint Shells: Tethered defenders cannot escape cluster grenade damage.')
  }
  if (has('Killjoy') && has('Viper')) {
    abilityCombos.push('Killjoy + Viper Post-Plant: Nanoswarm + Snake Bite + Toxin decay denies up to 14 seconds on the Spike.')
  }
  if (has('Breach') && (has('Neon') || has('Jett') || has('Waylay') || has('Hush'))) {
    abilityCombos.push('Breach Stun + Mobile Entry: Fault Line + Flashpoint clears lanes just as Duelist bursts through.')
  }
  if (has('Sova') && has('Killjoy')) {
    abilityCombos.push('Sova + Killjoy Info Net: Recon + Turret covers wide map halves while holding double-utility post-plant.')
  }
  if (has('Omen') && has('Phoenix')) {
    abilityCombos.push('Omen Paranoia + Phoenix Curveball: Layered nearsight + flash overwhelms site anchors on fast hits.')
  }
  if (has('Hush') && (has('Sova') || has('Fade') || has('Tejo'))) {
    abilityCombos.push('Recon + Hush Displacement: Reveal anchor cover with scan, then yank them out with Displacement.')
  }
  if (has('Veto') && (has('Omen') || has('Cypher') || has('Viper'))) {
    abilityCombos.push('Veto Interceptor Shielding: Interceptor denies enemy KAY/O knives & Sova Recons trying to clear your anchor site setup.')
  }
  if (has('Deadlock') && (has('Cypher') || has('Vyse') || has('Tejo'))) {
    abilityCombos.push('GravNet / Razorvine + Splash Trap: Force attackers to crouch-slow into Salvo, Razorvine, or wallbang cages.')
  }
  if (has('Gekko') && (has('Harbor') || has('Brimstone'))) {
    abilityCombos.push('Harbor Cove / Brim Smoke + Wingman Plant: Safely plant the Spike under smoke/shield while 4 teammates hold crossfires.')
  }
  if (abilityCombos.length === 0) {
    const first = agents[0]?.displayName ?? 'Lead'
    const second = agents[1]?.displayName ?? 'Support'
    abilityCombos.push(`${first} + ${second}: Layer vision denial or flashes 1 second prior to site swing to force defenders off headglitches.`)
  }

  const clampedScore = Math.max(25, Math.min(99, score))
  const grade: TeamSynergyReport['grade'] =
    clampedScore >= 88 ? 'S-TIER' : clampedScore >= 75 ? 'A-TIER' : clampedScore >= 58 ? 'B-TIER' : 'RISKY'

  const mapRecommendations = maps.slice(0, 8).map((m) => {
    const preferred = MAP_AGENT_AFFINITY[m.displayName] ?? []
    const matchedCount = agents.filter((a) => preferred.includes(a.displayName)).length
    let fit = clampedScore + matchedCount * 3 - 4
    fit = Math.max(30, Math.min(99, fit))

    const primarySite = m.validSites[0] || 'A'
    const altSite = m.validSites[1] || 'B'
    const isThreeSite = m.validSites.length >= 3
    const sitePlan = isThreeSite
      ? `Apply default pressure across ${m.validSites.join('/')} before fast-hitting ${altSite} with smokes & recon.`
      : `Condition defenders on ${primarySite} Main early, then split ${altSite} through Mid control with layered utility.`

    return {
      mapName: m.displayName,
      fitScore: fit,
      sitePlan,
    }
  })

  return {
    roles,
    score: clampedScore,
    grade,
    strengths,
    weaknesses,
    abilityCombos,
    mapRecommendations,
  }
}

/* ===================== PART 1: BALANCED FIVE STACK BUILDER ===================== */
export const COMP_PRESETS: CompPresetSpec[] = [
  {
    id: 'standard',
    label: 'Standard Meta (1-1-1-2)',
    shortLabel: 'Standard',
    description: '1 Controller • 1 Sentinel • 1 Initiator • 2 Duelists',
    targets: { Controller: 1, Sentinel: 1, Initiator: 1, Duelist: 2 },
  },
  {
    id: 'double-initiator',
    label: 'Double Initiator (1-1-2-1)',
    shortLabel: '2x Initiator',
    description: '1 Controller • 1 Sentinel • 2 Initiators • 1 Duelist',
    targets: { Controller: 1, Sentinel: 1, Initiator: 2, Duelist: 1 },
  },
  {
    id: 'double-controller',
    label: 'Double Controller (2-1-1-1)',
    shortLabel: '2x Controller',
    description: '2 Controllers • 1 Sentinel • 1 Initiator • 1 Duelist',
    targets: { Controller: 2, Sentinel: 1, Initiator: 1, Duelist: 1 },
  },
  {
    id: 'double-sentinel',
    label: 'Double Sentinel (1-2-1-1)',
    shortLabel: '2x Sentinel',
    description: '1 Controller • 2 Sentinels • 1 Initiator • 1 Duelist',
    targets: { Controller: 1, Sentinel: 2, Initiator: 1, Duelist: 1 },
  },
  {
    id: 'custom',
    label: 'Custom Experimental',
    shortLabel: 'Custom',
    description: 'User-defined custom role quota (experimental compositions).',
    targets: { Controller: 1, Sentinel: 1, Initiator: 1, Duelist: 2 },
  },
]

export const MAP_AGENT_AFFINITY: Record<string, string[]> = {
  Ascent: ['Jett', 'Sova', 'Omen', 'Killjoy', 'KAY/O', 'Cypher', 'Waylay', 'Deadlock'],
  Bind: ['Raze', 'Brimstone', 'Viper', 'Skye', 'Cypher', 'Gekko', 'Deadlock', 'Fade', 'Veto'],
  Haven: ['Jett', 'Omen', 'Sova', 'Breach', 'Cypher', 'Killjoy', 'Neon', 'Tejo', 'Veto'],
  Split: ['Raze', 'Jett', 'Omen', 'Astra', 'Skye', 'Breach', 'Cypher', 'Sage', 'Vyse'],
  Icebox: ['Jett', 'Sova', 'Viper', 'Harbor', 'Killjoy', 'Gekko', 'Sage', 'KAY/O'],
  Breeze: ['Jett', 'Yoru', 'Viper', 'Harbor', 'Sova', 'KAY/O', 'Cypher', 'Chamber'],
  Fracture: ['Raze', 'Neon', 'Brimstone', 'Breach', 'Fade', 'Tejo', 'Cypher', 'Killjoy'],
  Pearl: ['Jett', 'Neon', 'Astra', 'Harbor', 'Fade', 'Sova', 'Killjoy', 'Vyse'],
  Lotus: ['Raze', 'Neon', 'Omen', 'Viper', 'Fade', 'Breach', 'Killjoy', 'Vyse', 'Chamber'],
  Sunset: ['Raze', 'Neon', 'Omen', 'Clove', 'Fade', 'Breach', 'Cypher', 'Deadlock', 'Veto'],
  Abyss: ['Jett', 'Waylay', 'Hush', 'Omen', 'Astra', 'Sova', 'Tejo', 'Cypher', 'Harbor'],
  Corrode: ['Hush', 'Waylay', 'Omen', 'Miks', 'Tejo', 'Fade', 'Veto', 'Cypher', 'Vyse'],
  Summit: ['Jett', 'Raze', 'Omen', 'Miks', 'Sova', 'Tejo', 'Killjoy', 'Veto'],
}

const STRATEGY_AGENT_BONUS: Record<TeamStrategyBias, string[]> = {
  'Balanced Flex': [],
  'Aggressive Dive': ['Jett', 'Raze', 'Neon', 'Waylay', 'Hush', 'Breach', 'Omen', 'Clove', 'KAY/O'],
  'Default Control': ['Viper', 'Astra', 'Omen', 'Miks', 'Sova', 'Fade', 'Cypher', 'Killjoy', 'Veto'],
  'Double Trap Anchor': ['Cypher', 'Killjoy', 'Vyse', 'Veto', 'Deadlock', 'Viper', 'Brimstone'],
  'Retake Heavy': ['Omen', 'Sova', 'Fade', 'KAY/O', 'Tejo', 'Killjoy', 'Vyse', 'Sage', 'Breach'],
}

const ROLE_ORDER: AgentRoleName[] = ['Controller', 'Sentinel', 'Initiator', 'Duelist']

export interface BuildFiveStackInput {
  allAgents: Agent[]
  presetId: CompPresetId
  customTargets?: Record<AgentRoleName, number>
  map?: GameMap
  strategyBias?: TeamStrategyBias
  existingSlots?: {
    playerName: string
    preferredRole: 'Any' | AgentRoleName
    locked: boolean
    agent: Agent | null
  }[]
}

export interface BuildFiveStackResult {
  slots: BalancedPlayerSlot[]
  targets: Record<AgentRoleName, number>
  actualRoles: Record<AgentRoleName, number>
  isBalanced: boolean
  rebalanceNote: string
}

export function getPresetTargets(
  presetId: CompPresetId,
  customTargets?: Record<AgentRoleName, number>,
): Record<AgentRoleName, number> {
  if (presetId === 'custom' && customTargets) {
    return { ...customTargets }
  }
  const found = COMP_PRESETS.find((p) => p.id === presetId) ?? COMP_PRESETS[0]
  return { ...found.targets }
}

function scoreAgentCandidate(agent: Agent, mapName: string | undefined, strategy: TeamStrategyBias): number {
  let w = Math.random() * 1.6 // keeps repeated rerolls varied across top meta candidates
  if (mapName && MAP_AGENT_AFFINITY[mapName]?.includes(agent.displayName)) {
    w += 2.2
  }
  if (STRATEGY_AGENT_BONUS[strategy]?.includes(agent.displayName)) {
    w += 1.4
  }
  return w
}

export function buildBalancedFiveStack(input: BuildFiveStackInput): BuildFiveStackResult {
  const {
    allAgents,
    presetId,
    customTargets,
    map,
    strategyBias = 'Balanced Flex',
    existingSlots,
  } = input

  const targets = getPresetTargets(presetId, customTargets)
  const isExperimental = presetId === 'custom'

  const baseSlots =
    existingSlots && existingSlots.length === 5
      ? existingSlots
      : [
          { playerName: 'Controller', preferredRole: 'Any' as const, locked: false, agent: null },
          { playerName: 'Sentinel', preferredRole: 'Any' as const, locked: false, agent: null },
          { playerName: 'Initiator', preferredRole: 'Any' as const, locked: false, agent: null },
          { playerName: 'Primary Entry', preferredRole: 'Any' as const, locked: false, agent: null },
          { playerName: 'Secondary Flex', preferredRole: 'Any' as const, locked: false, agent: null },
        ]

  const resultAgents: (Agent | null)[] = Array(5).fill(null)
  const fitReasons: (string | undefined)[] = Array(5).fill(undefined)
  const usedIds = new Set<string>()
  const roleCount: Record<AgentRoleName, number> = {
    Controller: 0,
    Sentinel: 0,
    Initiator: 0,
    Duelist: 0,
  }

  // 1. Place locked agents first without duplicating
  baseSlots.forEach((slot, idx) => {
    if (slot.locked && slot.agent && !usedIds.has(slot.agent.uuid)) {
      resultAgents[idx] = slot.agent
      usedIds.add(slot.agent.uuid)
      const r = slot.agent.role.displayName as AgentRoleName
      if (ROLE_ORDER.includes(r)) {
        roleCount[r]++
      }
      fitReasons[idx] = 'Locked by squad'
    }
  })

  // 2. Build ordered role deficit queue for remaining unlocked slots
  const unlockedIndices: number[] = []
  baseSlots.forEach((_, i) => {
    if (!resultAgents[i]) unlockedIndices.push(i)
  })

  const remainingQuota: Record<AgentRoleName, number> = {
    Controller: Math.max(0, targets.Controller - roleCount.Controller),
    Sentinel: Math.max(0, targets.Sentinel - roleCount.Sentinel),
    Initiator: Math.max(0, targets.Initiator - roleCount.Initiator),
    Duelist: Math.max(0, targets.Duelist - roleCount.Duelist),
  }

  // Make sure if locked agents skewed roles, we trim excess quota down to unlocked count
  // while prioritizing missing Controller -> Sentinel -> Initiator -> Duelist!
  const deficitQueue: AgentRoleName[] = []
  for (const role of ROLE_ORDER) {
    for (let c = 0; c < remainingQuota[role]; c++) {
      deficitQueue.push(role)
    }
  }

  // If deficitQueue exceeds unlockedIndices (e.g. user locked 2 Duelists in a 1-Duelist preset),
  // keep essential roles first (Controller >= 1, Sentinel, Initiator)
  while (deficitQueue.length > unlockedIndices.length) {
    const dropIdx = deficitQueue.lastIndexOf('Duelist')
    if (dropIdx !== -1) {
      deficitQueue.splice(dropIdx, 1)
    } else {
      deficitQueue.pop()
    }
  }

  // If deficitQueue is short (e.g. partial custom targets), pad respecting max <= 2 per role unless custom
  while (deficitQueue.length < unlockedIndices.length) {
    const padRole =
      ROLE_ORDER.find((r) => roleCount[r] + deficitQueue.filter((d) => d === r).length === 0) ??
      ROLE_ORDER.find((r) => isExperimental || roleCount[r] + deficitQueue.filter((d) => d === r).length < 2) ??
      'Initiator'
    deficitQueue.push(padRole)
  }

  // Match preferred roles on unlocked slots against deficitQueue first
  const assignedRoles = new Map<number, AgentRoleName>()
  for (const idx of unlockedIndices) {
    const pref = baseSlots[idx].preferredRole
    if (pref !== 'Any') {
      const qIdx = deficitQueue.indexOf(pref)
      if (qIdx !== -1) {
        assignedRoles.set(idx, pref)
        deficitQueue.splice(qIdx, 1)
      }
    }
  }

  // Assign leftover required roles to remaining unlocked slots
  for (const idx of unlockedIndices) {
    if (!assignedRoles.has(idx)) {
      const nextRole = deficitQueue.shift() ?? 'Controller'
      assignedRoles.set(idx, nextRole)
    }
  }

  // 3. Pick map & strategy weighted agents for each unlocked slot
  for (const idx of unlockedIndices) {
    const neededRole = assignedRoles.get(idx) ?? 'Duelist'
    const rolePool = allAgents.filter((a) => !usedIds.has(a.uuid) && a.role.displayName === neededRole)
    const fallbackPool = rolePool.length > 0 ? rolePool : allAgents.filter((a) => !usedIds.has(a.uuid))

    const sorted = [...fallbackPool].sort(
      (a, b) => scoreAgentCandidate(b, map?.displayName, strategyBias) - scoreAgentCandidate(a, map?.displayName, strategyBias),
    )

    const picked = sorted[0] ?? allAgents[idx % allAgents.length]
    resultAgents[idx] = picked
    usedIds.add(picked.uuid)
    const pickedRole = picked.role.displayName as AgentRoleName
    if (ROLE_ORDER.includes(pickedRole)) {
      roleCount[pickedRole]++
    }

    const isMapPick = !!(map && MAP_AGENT_AFFINITY[map.displayName]?.includes(picked.displayName))
    fitReasons[idx] = isMapPick
      ? `Strong ${neededRole} pick on ${map?.displayName}`
      : `${neededRole} role balance fill`
  }

  const slots: BalancedPlayerSlot[] = baseSlots.map((slot, idx) => ({
    playerName: slot.playerName,
    preferredRole: slot.preferredRole,
    locked: slot.locked,
    agent: resultAgents[idx]!,
    fitReason: fitReasons[idx],
  }))

  const hasExcessiveStack = !isExperimental && ROLE_ORDER.some((r) => roleCount[r] > 2)
  const hasController = roleCount.Controller >= 1
  const exactMatch = ROLE_ORDER.every((r) => roleCount[r] === targets[r])
  const isBalanced = isExperimental ? roleCount.Controller >= 1 : hasController && !hasExcessiveStack

  let rebalanceNote = `Balanced ${roleCount.Controller}-${roleCount.Sentinel}-${roleCount.Initiator}-${roleCount.Duelist} competitive lineup ready.`
  if (isExperimental) {
    rebalanceNote = hasController
      ? 'Custom Experimental composition active.'
      : 'Custom Experimental composition active (warning: 0 Controllers — risky attack sightlines).'
  } else if (!exactMatch && isBalanced) {
    rebalanceNote = 'Unlocked slots auto-rebalanced around your locked agents to maintain competitive integrity.'
  } else if (!isBalanced) {
    rebalanceNote = 'Locked picks exceed standard role caps (>2 same role or 0 Controllers). Unlock a slot and Regenerate to rebalance.'
  }

  return {
    slots,
    targets,
    actualRoles: roleCount,
    isBalanced,
    rebalanceNote,
  }
}

export const TACTICAL_OBJECTIVES = [
  'Fast 20-Second Site Rush (No Hesitation)',
  'Default Map Control -> Late 25s Execute',
  'Mid Split Pinch (2 Main / 3 Mid)',
  'Silent Walk Contact Until First Shot',
  'Fake Site Noise -> Rotate Opposite Site',
  'Aggressive Defender Spawn / Main Crunch',
  'Play Strict Crossfire Bait-and-Switch',
  'Retake Setup: Concede Site, Play 5-Man Flood',
]

export const SPECIAL_RESTRICTIONS = [
  'No Crouch Spraying (Burst & Strafe Only)',
  'No ADS Allowed (Hipfire Only)',
  'Sidearm Duel Until First Kill Picked Up',
  'No Reloading Until Magazine Hits 0',
  'Call Every Enemy Position in Rhyme or NATO Phonetics',
  'Swap Weapons After Every Eliminated Enemy',
  'Standard Competitive Rules (No Extra Handicap)',
  'No Jumping While Firing or Peeking',
]
