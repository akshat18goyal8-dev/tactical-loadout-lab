import type { GameMap } from '../types/game'
import type { MapStrategyGuide } from '../types/lab'

export const MAP_STRATEGIES: Record<string, MapStrategyGuide> = {
  Ascent: {
    mapName: 'Ascent',
    specialMechanics: [
      'Destructible armored mechanical doors on both A Site (Tree/Catwalk) and B Site (Market).',
      'Heavy Mid control dependency: Mid Pizza/Market dictates fast rotations and split executes.',
    ],
    attackerRoutes: [
      'A Split: 3 A Main + 2 Mid Catwalk/Tree to pinch A anchors.',
      'B Split: 2 B Main + 3 Mid Top -> Market -> B Site.',
    ],
    defenderSetups: [
      'Standard 2-1-2: Sentinel anchors B Site (Killjoy/Cypher), Sova/Controller hold Mid + A Tree.',
      'Early A Main fight with Initiator flash + Duelist dash to claim orb control.',
    ],
    siteExecution: {
      A: ['Smoke A Tree and A Heaven', 'Recon/Drone Heaven & Wine', 'Break A Door switch or wallbang close corner'],
      B: ['Smoke Market and CT Spawn', 'Clear Logs/Boat House with utility', 'Close B Market door on plant if secured'],
    },
    retakeStrategies: [
      'On A Retake, clear Tree/Catwalk first, smoke Main, and flood from Heaven + Tree together.',
      'On B Retake, break B Market door early with Odin/utility before committing through CT.',
    ],
    postPlantStrategies: [
      'Play A Main + Tree crossfire around Generator rather than peeking Spawn solo.',
      'On B, hold Boat House + Lane with mollies/recon lineups.',
    ],
    rotationStrategies: ['Use Mid Market/Catwalk silently when defenders over-rotate through Spawn.'],
    commonMistakes: [
      'Ignoring Mid control on Attack, letting defenders stack 3 on whichever Main you hit.',
      'Forgetting to close or break the mechanical site doors at key timings.',
    ],
    recommendedRoles: ['Duelist (Jett/Raze)', 'Controller (Omen)', 'Initiator (Sova/KAY/O)', 'Sentinel (Killjoy/Cypher)'],
    recommendedAgents: ['Jett', 'Sova', 'Omen', 'Killjoy', 'KAY/O'],
  },
  Haven: {
    mapName: 'Haven',
    specialMechanics: [
      'Three bomb sites (A, B, C) stretching Defender rotations thin.',
      'Garage acts as a crucial mid-lane hinge connecting B and C.',
    ],
    attackerRoutes: [
      'A Split: A Long + A Short (Sewers) pinch.',
      'C Split: C Long + Mid Window -> Garage -> C Site.',
      'Fast B Crunch through Mid Window.',
    ],
    defenderSetups: [
      '1 A, 1 Short/B, 1 Garage, 1 C Anchor + 1 floating info player.',
      'Early C Long or A Lobby info contest using Sova dart / Breach stun.',
    ],
    siteExecution: {
      A: ['Smoke Heaven & CT Link', 'Flash/Drone Hell and Back Boxes', 'Pinch from Long & Short simultaneously'],
      B: ['Smoke Left/Right Link doors', 'Clear Back B pillar with mollies', 'Establish Garage lurk'],
      C: ['Smoke Garage & CT Link', 'Clear Logs/Default with recon', 'Control Back Plat before planting'],
    },
    retakeStrategies: ['Stack Spawn/Link and coordinate Initiator ults or flashes onto the 3-site chokes simultaneously.'],
    postPlantStrategies: ['Play A Long off-angles on A, or C Long + Garage crossfire on C.'],
    rotationStrategies: ['Fake C Long noise to pull Garage/B players, then fast-rotate to A Short or B.'],
    commonMistakes: [
      'Giving up Garage control for free on Defense, leaving both B and C exposed.',
      'Over-rotating off 1 piece of utility on a 3-site map.',
    ],
    recommendedRoles: ['Omen/Astra', 'Sova/Breach', 'Cypher/Killjoy', 'Jett/Neon'],
    recommendedAgents: ['Jett', 'Breach', 'Sova', 'Omen', 'Cypher'],
  },
  Bind: {
    mapName: 'Bind',
    specialMechanics: [
      'No Mid lane — features two one-way Teleporters (A Short -> B Short, B Long -> A Lobby) that emit loud global audio.',
      'Compact chokepoints reward double-controller walls, flashes, and explosive utility.',
    ],
    attackerRoutes: [
      'A Split: A Short + Showers (Bath) pinch.',
      'B Split: B Long + Hookah (B Window) simultaneous drop.',
    ],
    defenderSetups: [
      '1 Showers, 1 Lamps/Short, 1 Hookah, 1 B Long/Garden, 1 flex rotator.',
      'Use Viper/Brimstone utility to stall Hookah & Showers early.',
    ],
    siteExecution: {
      A: ['Smoke Heaven & CT', 'Clear Lamps (U-Hall) with boombot/nade/flash', 'Take Lamps control for safe post-plant'],
      B: ['Smoke Elbow & CT Hall', 'Synchronize Hookah drop with B Long walk-out', 'Clear Back-Site Tube'],
    },
    retakeStrategies: ['Use Teleporter fakes cautiously; flood B through CT + Elbow or A through Heaven + CT.'],
    postPlantStrategies: ['Lamps control on A and B Long / Garden lineups on B are the highest-winrate holds.'],
    rotationStrategies: ['Use A->B teleporter only when ready to commit fast before defenders cross Spawn.'],
    commonMistakes: [
      'Jumping into Hookah blindly without clearing close corners.',
      'Leaving A Lamps uncontested on Attack executes.',
    ],
    recommendedRoles: ['Raze', 'Brimstone', 'Viper', 'Skye/Fade', 'Cypher/Deadlock'],
    recommendedAgents: ['Raze', 'Brimstone', 'Viper', 'Skye', 'Cypher'],
  },
  Lotus: {
    mapName: 'Lotus',
    specialMechanics: [
      'Three bomb sites (A, B, C) with two rotating stone doors (A Main & C Main) and one breakable wall between A Link & B.',
      'Heavy early A Rubble / Main fight defines the attacker economy.',
    ],
    attackerRoutes: [
      'A Main fight for orb -> A Site or rotate B/C through rotating door.',
      'B/C split leveraging destructible wall and Waterfall.',
    ],
    defenderSetups: [
      '2-3 fighting A Main early with Breach/Omen/Raze utility, 1 B, 1 C Anchor.',
    ],
    siteExecution: {
      A: ['Smoke Stairs & Tree/Drop', 'Clear Hut/Back-Site with Raze/Fade util', 'Control Drop to stop flanks'],
      B: ['Smoke A Link & C Link', 'Clear Upper/Pillars quickly and plant fast'],
      C: ['Smoke Waterfall & Spawn', 'Clear Mound/Bend with Drone/Haunt', 'Secure Gravel/Hall'],
    },
    retakeStrategies: ['Use rotating door audio pressure to flank post-plant players on A or C.'],
    postPlantStrategies: ['Drop back into C Mound or A Rubble with Viper/Killjoy post-plant lineups.'],
    rotationStrategies: ['Trigger rotating door to mask lurk timing toward B Site.'],
    commonMistakes: [
      'Conceding A Rubble every round on Defense.',
      'Rotating too slowly across Lotus’s huge 3-site width.',
    ],
    recommendedRoles: ['Raze/Neon', 'Omen/Viper', 'Fade/Breach', 'Killjoy/Vyse'],
    recommendedAgents: ['Raze', 'Omen', 'Viper', 'Fade', 'Killjoy'],
  },
  Split: {
    mapName: 'Split',
    specialMechanics: [
      'Heavy vertical elevation across A Ramps/Heaven, Mid Vents/Mail, and B Heaven.',
      'Tight chokes heavily favor Defense if Mid control is not contested.',
    ],
    attackerRoutes: ['Mid Vents -> A Heaven split', 'Mid Mail -> B Heaven split', 'Fast B Garage rush'],
    defenderSetups: ['2 A (Ramps + Main), 1 Mid Mail/Vents, 2 B (Site + Heaven).'],
    siteExecution: {
      A: ['Smoke Heaven & Screens', 'Clear Rafters & Elbow', 'Control Screens/CT'],
      B: ['Smoke Heaven & CT Alley', 'Clear Pillar & Back-Site with Raze/Breach util'],
    },
    retakeStrategies: ['Drop from Heaven alongside CT flood after smoking Main/Garage.'],
    postPlantStrategies: ['Hold B Heaven or A Ramps/Main crossfires rather than peeking wide.'],
    rotationStrategies: ['Mid Vents cuts rotation time in half—always verify Vents smoke/trip.'],
    commonMistakes: ['5-man hitting B Garage or A Main without ever pressuring Mid.'],
    recommendedRoles: ['Raze', 'Omen/Astra', 'Skye/Breach', 'Cypher/Sage'],
    recommendedAgents: ['Raze', 'Jett', 'Omen', 'Breach', 'Cypher'],
  },
  Icebox: {
    mapName: 'Icebox',
    specialMechanics: [
      'Vertical ziplines on A Site and Mid Kitchen, multi-level platforms, and long B Long angles.',
      'Wall smokes (Viper/Harbor) are essential to cross open plant zones.',
    ],
    attackerRoutes: ['A Belt/Pipes execute', 'Mid Tube -> Kitchen -> B/A split', 'B Green -> Yellow push'],
    defenderSetups: ['2 A (Rafters + Pipes), 1 Mid Boiler/Kitchen, 2 B (Yellow + Snowman).'],
    siteExecution: {
      A: ['Wall across Rafters/Screens', 'Clear Maze/Under-Tube', 'Use Harbor Cove or Sage Wall for safe plant'],
      B: ['Wall off Snowman & Orange', 'Clear Yellow & Under-Tube with Sova/Gekko util'],
    },
    retakeStrategies: ['Pinch A from Screens + Rafters; pinch B from Snowman + Kitchen.'],
    postPlantStrategies: ['Play A Belt or B Long/Green with Viper Snake Bites & Sova Shock Bolts.'],
    rotationStrategies: ['Use Mid Under-Tube lurks to catch rotating Kitchen players.'],
    commonMistakes: ['Planting B open without walling Kitchen/Orange sightlines.'],
    recommendedRoles: ['Viper/Harbor', 'Sova/Gekko', 'Killjoy', 'Jett/Hush'],
    recommendedAgents: ['Jett', 'Sova', 'Viper', 'Killjoy', 'Gekko'],
  },
  Breeze: {
    mapName: 'Breeze',
    specialMechanics: [
      'Longest sightlines in VALORANT with mechanical Mid chute/door and wide A Cave/B Tunnel entries.',
    ],
    attackerRoutes: ['A Cave + Mid Wood Doors split', 'B Main + Mid Elbow -> Tunnel split'],
    defenderSetups: ['Viper wall splits A/Mid; Sova/Cypher anchor wide sites.'],
    siteExecution: {
      A: ['Viper wall across Pyramids', 'Clear Back-Site & Bridge with recon/flash'],
      B: ['Wall B Back-Site & Arches', 'Clear Pillar & Elbow before planting'],
    },
    retakeStrategies: ['Coordinate Viper orb/wall + Sova Recon before swinging long rifles.'],
    postPlantStrategies: ['Play A Cave or B Main with long-range Rifles/Snipers and mollies.'],
    rotationStrategies: ['Use Mid Doors / Nest pressure to force early Defender rotates.'],
    commonMistakes: ['Forcing close-range shotguns/SMGs across 40m+ sightlines without smokes.'],
    recommendedRoles: ['Viper', 'Sova/KAY/O', 'Jett/Yoru', 'Cypher'],
    recommendedAgents: ['Jett', 'Sova', 'Viper', 'KAY/O', 'Cypher'],
  },
  Pearl: {
    mapName: 'Pearl',
    specialMechanics: [
      'Dense Mid connector network (Mid Plaza, Art, Doors, Shops) leading into A Art or B Link.',
      'Long B Ramp sightline favors Operator/Vandal defense and layered post-plant holds.',
    ],
    attackerRoutes: ['A Main + Art split', 'B Ramp + Mid Connector/Link split'],
    defenderSetups: ['Control Mid Plaza/Art early; anchor B Ramp with Astra/Viper/Killjoy.'],
    siteExecution: {
      A: ['Smoke Flowers & Secret/Dugout', 'Clear Back-Site & Art connector'],
      B: ['Smoke Tower & Hall/Link', 'Clear Screen & Pillar before planting B Long'],
    },
    retakeStrategies: ['Double-swing A from Secret + Flowers; pinch B from Hall + Tower.'],
    postPlantStrategies: ['Fall back to B Ramp with Astra pull / Viper mollies for strong post-plant control.'],
    rotationStrategies: ['Take Mid Art to pivot silently between A and B.'],
    commonMistakes: ['Giving up B Ramp post-plant control without contesting early or smoking Ramp.'],
    recommendedRoles: ['Astra/Harbor', 'Fade/Sova', 'Killjoy/Vyse', 'Jett/Neon'],
    recommendedAgents: ['Jett', 'Fade', 'Astra', 'Killjoy', 'KAY/O'],
  },
  Sunset: {
    mapName: 'Sunset',
    specialMechanics: [
      'Classic 2-lane + central Mid Courtyard with a breakable mechanical door in Mid Market.',
    ],
    attackerRoutes: ['Mid Top -> Market -> B split', 'A Elbow + A Main crunch'],
    defenderSetups: ['Fight Mid Tiles early with Breach/Omen/Raze utility; Cypher locks B Main/Market.'],
    siteExecution: {
      A: ['Smoke Alley & Top Site', 'Clear Elbow & Back-Site with Fade/Raze util'],
      B: ['Smoke Market & Boba', 'Clear Pillar & Stairs with flashes/drone'],
    },
    retakeStrategies: ['Break Market door if closed and coordinate B Boba + Market swings.'],
    postPlantStrategies: ['Hold B Main + Market crossfires or A Elbow + Main pinch.'],
    rotationStrategies: ['Mid Courtyard control enables instant 5-second pivots to either site.'],
    commonMistakes: ['Letting defenders walk up Mid Tiles uncontested.'],
    recommendedRoles: ['Raze/Neon', 'Omen/Clove', 'Fade/Breach', 'Cypher'],
    recommendedAgents: ['Raze', 'Omen', 'Fade', 'Breach', 'Cypher'],
  },
  Abyss: {
    mapName: 'Abyss',
    specialMechanics: [
      'No outer boundary walls — players can fall off the map at A Danger, B Edge, and Mid Bridge!',
      'Knockback/displacement abilities (Hush, Breach, Raze, Astra) gain lethal environmental kill potential.',
    ],
    attackerRoutes: ['A Main + Mid Bridge -> Vent split', 'B Main + Mid Catwalk split'],
    defenderSetups: ['Hold Mid Bridge jumps carefully; anchor sites with Sentinel trips across narrow lanes.'],
    siteExecution: {
      A: ['Smoke Tower & Security/CT', 'Clear Back-Site Bridge & Danger ledge'],
      B: ['Smoke Heaven & CT', 'Clear Danger & Pillar before crossing bridge'],
    },
    retakeStrategies: ['Use Tejo/Sova/Fade recon over tall walls before crossing narrow bridges.'],
    postPlantStrategies: ['Play safe off-site angles where knockback abilities cannot push you off the cliff.'],
    rotationStrategies: ['Use Mid Vent drop carefully—audio cues are loud near center.'],
    commonMistakes: ['Over-peeking ledges against Hush Displacement, Raze Satchel, or Astra Pull.'],
    recommendedRoles: ['Jett/Waylay/Hush', 'Omen/Astra', 'Sova/Tejo', 'Cypher'],
    recommendedAgents: ['Jett', 'Hush', 'Omen', 'Sova', 'Cypher'],
  },
  Fracture: {
    mapName: 'Fracture',
    specialMechanics: [
      'H-shaped map where Attackers can zip under Mid to pinch both A (Main + Dish) and B (Main + Arcade) from opposite sides.',
    ],
    attackerRoutes: ['A Main + A Dish pinch', 'B Main + B Arcade pinch'],
    defenderSetups: ['Aggressive early pushes into Dish or Arcade to deny two-sided pinches.'],
    siteExecution: {
      A: ['Smoke Rope & CT Spawn', 'Sync Dish drop with A Main walk-out'],
      B: ['Smoke Generator & Tower/CT', 'Sync Arcade push with B Main breach'],
    },
    retakeStrategies: ['Take back Spawn/Tower together rather than fighting Dish + Main alone.'],
    postPlantStrategies: ['Hold from Dish/Sand or Arcade/Tower with Breach/Brimstone post-plant util.'],
    rotationStrategies: ['Underground zipline rotates Attackers in seconds without crossing Defender Spawn.'],
    commonMistakes: ['Playing passive inside site on Defense and letting Attackers surround you from 2 directions.'],
    recommendedRoles: ['Raze/Neon', 'Brimstone', 'Breach', 'Cypher/Killjoy'],
    recommendedAgents: ['Raze', 'Brimstone', 'Breach', 'Fade', 'Cypher'],
  },
  Corrode: {
    mapName: 'Corrode',
    specialMechanics: [
      'Industrial French fortress layout featuring layered Mid stonework, tight elevation steps, and contested A/B site pockets.',
    ],
    attackerRoutes: ['Mid Split into Site Link', 'Fast Main + Utility Crunch executes'],
    defenderSetups: ['Hold initial choke with Sentinel delay + Controller smokes while contesting Mid info.'],
    siteExecution: {
      A: ['Smoke Link & Defender Spawn', 'Clear elevated back-site corners with Initiator scan/flash'],
      B: ['Smoke Upper & CT Connector', 'Isolate close anchor cubbies with molly/nade'],
    },
    retakeStrategies: ['Group outside site chokes, clear close pockets with Initiator utility, and trade cleanly.'],
    postPlantStrategies: ['Establish crossfires between Main and Link rather than stacking inside one corner.'],
    rotationStrategies: ['Condition one Main with early utility before pivoting through Mid.'],
    commonMistakes: ['Dry-peeking layered elevation angles without flashes or smokes.'],
    recommendedRoles: ['Duelist (Waylay/Hush/Raze)', 'Controller (Omen/Miks)', 'Initiator (Tejo/Fade)', 'Sentinel (Veto/Cypher)'],
    recommendedAgents: ['Hush', 'Omen', 'Tejo', 'Fade', 'Veto'],
  },
  Summit: {
    mapName: 'Summit',
    specialMechanics: [
      'High-altitude tactical facility with strong Mid control sightlines and multi-entry A/B approaches.',
    ],
    attackerRoutes: ['Mid Control -> Site Link split', 'Coordinated Main execute with smokes & recon'],
    defenderSetups: ['Anchor Main chokes with Sentinel traps while rotating through central Mid links.'],
    siteExecution: {
      A: ['Smoke Spawn & Link', 'Clear deep anchor angles before committing plant'],
      B: ['Smoke Heaven/Upper & CT', 'Use Initiator info to clear site corners'],
    },
    retakeStrategies: ['Coordinate two-lane retakes with flashes and smokes blocking Main post-plant angles.'],
    postPlantStrategies: ['Hold Main + Link crossfires and play Spike timer discipline.'],
    rotationStrategies: ['Leverage Mid connections to fake Main presence and hit the weak site.'],
    commonMistakes: ['Leaving Mid unguarded on Defense, allowing split pinches on either site.'],
    recommendedRoles: ['Duelist', 'Controller', 'Initiator', 'Sentinel'],
    recommendedAgents: ['Jett', 'Omen', 'Sova', 'Tejo', 'Killjoy'],
  },
}

export function getMapStrategy(map: GameMap): MapStrategyGuide {
  if (MAP_STRATEGIES[map.displayName]) {
    return MAP_STRATEGIES[map.displayName]
  }
  const siteExec: Record<string, string[]> = {}
  map.validSites.forEach((s) => {
    siteExec[s] = [
      `Smoke ${s} Defender Spawn and Link chokes before entry.`,
      `Clear ${s} Site close corners using Initiator recon or flash utility.`,
    ]
  })
  return {
    mapName: map.displayName,
    specialMechanics: [`Standard ${map.validSites.join('/')} Site competitive layout (${map.coordinates}).`],
    attackerRoutes: map.validSites.map((s) => `${s} Main + Mid Connector split execute.`),
    defenderSetups: [`Anchor ${map.validSites.join(' & ')} Sites with Sentinel utility and flexible Mid rotation.`],
    siteExecution: siteExec,
    retakeStrategies: ['Wait for teammates, smoke Main, and flood site with Initiator flashes.'],
    postPlantStrategies: ['Hold crossfires around the Spike rather than taking isolated 1v1 duels.'],
    rotationStrategies: ['Use Mid presence to condition Defender rotations before committing.'],
    commonMistakes: ['Executing onto site before Controller smokes and Initiator scans land.'],
    recommendedRoles: ['Duelist', 'Controller', 'Initiator', 'Sentinel'],
    recommendedAgents: ['Jett', 'Omen', 'Sova', 'Killjoy', 'Fade'],
  }
}
