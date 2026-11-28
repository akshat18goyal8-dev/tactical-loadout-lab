import type { Agent, AgentAbility } from '../types/game'
import type { AgentTutorialContent } from '../types/lab'

export interface AbilityEconomySpec {
  cost: number
  charges: number
  isSignature?: boolean
  ultPoints?: number
}

export interface AgentMetaEntry {
  ultPoints: number
  isNew?: boolean
  releaseNote?: string
  abilities: Record<string, AbilityEconomySpec>
  signatureSlot?: string
  archetypeTag: string
  keyCombo: string
  entryOrAnchorTip: string
  postPlantTip: string
  retakeTip: string
  commonMistake: string
}

export const AGENT_META: Record<string, AgentMetaEntry> = {
  Hush: {
    ultPoints: 8,
    isNew: true,
    releaseNote: 'Patch 13.09 Duelist — Telekinetic displacement, vertical Flow levitation, and mid-air Suspension.',
    archetypeTag: 'Telekinetic Disruptor / Space Taker',
    keyCombo: 'Flow (levitate) -> Flashbulb around choke -> Displacement into anchor corner',
    entryOrAnchorTip: 'Use Telekinesis passive to safely yoink dropped weapons or the Spike from exposed angles without peeking.',
    postPlantTip: 'Hold vertical off-angles using Flow and save Displacement to pull defusers off the Spike.',
    retakeTip: 'Bounce Flashbulb off site walls before using Displacement to force defenders out of back-site cubbies.',
    commonMistake: 'Over-peeking while levitating with Flow without teammates trading or smoking crossfires.',
    abilities: {
      Flashbulb: { cost: 250, charges: 2 },
      Displacement: { cost: 0, charges: 1, isSignature: true },
      Flow: { cost: 200, charges: 2 },
      Suspension: { cost: 0, charges: 1, ultPoints: 8 },
      Telekinesis: { cost: 0, charges: 0 },
    },
  },
  Miks: {
    ultPoints: 8,
    isNew: true,
    releaseNote: 'Recent Controller — Acoustic zoning controller combining Waveform walls, Harmonize smokes, and Bassquake.',
    archetypeTag: 'Acoustic Zoning Controller',
    keyCombo: 'Waveform sightline split -> Harmonize back-site -> M-pulse choke denial',
    entryOrAnchorTip: 'Layer Harmonize domes just ahead of your Duelist entry path so they have isolated 1v1 pockets.',
    postPlantTip: 'Delay defuse taps with M-pulse resonance before swinging with Harmonize cover.',
    retakeTip: 'Use Bassquake across main chokes to disrupt post-plant crossfires while splitting site with Waveform.',
    commonMistake: 'Placing Waveform too shallow so defenders slip through gaps into site.',
    abilities: {
      Harmonize: { cost: 150, charges: 2 },
      Waveform: { cost: 0, charges: 1, isSignature: true },
      'M-pulse': { cost: 250, charges: 1 },
      Bassquake: { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Veto: {
    ultPoints: 7,
    isNew: true,
    releaseNote: 'Recent Sentinel — Chokehold crowd-control, Crosscut teleport reposition, and Interceptor anti-utility.',
    archetypeTag: 'Anti-Utility Anchor Sentinel',
    keyCombo: 'Interceptor behind cover -> Chokehold main choke -> Crosscut off-angle escape',
    entryOrAnchorTip: 'Place Interceptor slightly off the main doorway so attackers cannot shoot it before utility flies.',
    postPlantTip: 'Drop Chokehold on the Spike choke and anchor an off-angle with Crosscut ready.',
    retakeTip: 'Pop Interceptor before team flashes/recons or to neutralize enemy molly/recon lineups.',
    commonMistake: 'Using Crosscut aggressively without confirming an escape anchor behind hard cover.',
    abilities: {
      Chokehold: { cost: 200, charges: 2 },
      Interceptor: { cost: 0, charges: 1, isSignature: true },
      Crosscut: { cost: 250, charges: 1 },
      Evolution: { cost: 0, charges: 1, ultPoints: 7 },
    },
  },
  Waylay: {
    ultPoints: 8,
    isNew: true,
    releaseNote: 'Prismatic Duelist — Lightspeed dash entry, Saturate hinder, and Refract tether recall.',
    archetypeTag: 'Prismatic Dive Duelist',
    keyCombo: 'Saturate back-site -> Lightspeed dash onto site -> Refract back to safety on contact',
    entryOrAnchorTip: 'Always drop your Refract beacon behind team cover before Lightspeed dashing deep into site.',
    postPlantTip: 'Play aggressive first-contact angles with Refract active to get a pick and instant-recall.',
    retakeTip: 'Throw Saturate into default plant corners to slow defenders trying to swing on tap.',
    commonMistake: 'Recalling with Refract too late after taking multi-angle damage.',
    abilities: {
      Lightspeed: { cost: 300, charges: 1 },
      Refract: { cost: 0, charges: 1, isSignature: true },
      Saturate: { cost: 200, charges: 2 },
      'Convergent Paths': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Tejo: {
    ultPoints: 8,
    isNew: true,
    releaseNote: 'Ballistic Initiator — Guided Salvo map-targeted missiles, Stealth Drone info, and Armageddon.',
    archetypeTag: 'Ballistic Area-Denial Initiator',
    keyCombo: 'Stealth Drone clear close -> Guided Salvo on anchor pocket -> Special Delivery stun',
    entryOrAnchorTip: 'Target Guided Salvo onto common Sentinel anchor spots right as your Duelist crosses the choke.',
    postPlantTip: 'Save one Guided Salvo charge for the Spike to force defusers off without exposing yourself.',
    retakeTip: 'Use Armageddon along narrow site lanes to clear defenders and break post-plant setups.',
    commonMistake: 'Spending both Guided Salvo charges early in default without saving one for site hit or post-plant.',
    abilities: {
      'Special Delivery': { cost: 200, charges: 1 },
      'Guided Salvo': { cost: 0, charges: 2, isSignature: true },
      'Stealth Drone': { cost: 300, charges: 1 },
      Armageddon: { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Jett: {
    ultPoints: 8,
    archetypeTag: 'Hyper-Mobile Entry Duelist',
    keyCombo: 'Cloudburst onto site -> Tailwind dash inside smoke -> Updraft off-angle',
    entryOrAnchorTip: 'Dash into your own Cloudburst to break defender crosshair placement and create immediate space.',
    postPlantTip: 'Use Updraft on eco/save rounds with Blade Storm or shotgun to hold unexpected vertical angles.',
    retakeTip: 'Smoke off main choke, dash deep to draw crosshairs away from your teammates swinging behind.',
    commonMistake: 'Dashing onto site before smokes and Initiator recon/flashes land.',
    abilities: {
      Updraft: { cost: 150, charges: 1 },
      Tailwind: { cost: 0, charges: 1, isSignature: true },
      Cloudburst: { cost: 200, charges: 2 },
      'Blade Storm': { cost: 0, charges: 1, ultPoints: 8 },
      Drift: { cost: 0, charges: 0 },
    },
  },
  Raze: {
    ultPoints: 8,
    archetypeTag: 'Explosive Space-Clearing Duelist',
    keyCombo: 'Boom Bot close corner -> Paint Shells back-site -> Double Blast Pack entry',
    entryOrAnchorTip: 'Throw Paint Shells to clear deep corners before committing your second Blast Pack onto site.',
    postPlantTip: 'Use Boom Bot for late-round info and Paint Shells to stall defuse attempts.',
    retakeTip: 'Nade deep post-plant cubbies and satchel across smoke choke with Showstopper ready.',
    commonMistake: 'Double satcheling into a site without clearing close corners with Boom Bot or ally utility.',
    abilities: {
      'Blast Pack': { cost: 200, charges: 2 },
      'Paint Shells': { cost: 0, charges: 1, isSignature: true },
      'Boom Bot': { cost: 300, charges: 1 },
      Showstopper: { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Reyna: {
    ultPoints: 6,
    archetypeTag: 'Self-Sustaining Duelist',
    keyCombo: 'High-placed Leer -> Swing first contact -> Dismiss out of trade line',
    entryOrAnchorTip: 'Place Leer high or low — never at head level — so defenders must yank their crosshair away from you.',
    postPlantTip: 'Take isolated 1v1 fights and Dismiss immediately to reposition rather than greed-peeking.',
    retakeTip: 'Double Leer with teammates swinging simultaneously to force defenders to shoot orbs.',
    commonMistake: 'Using Devour instead of Dismiss when multiple defenders are ready to trade you.',
    abilities: {
      Devour: { cost: 200, charges: 2 },
      Dismiss: { cost: 0, charges: 2, isSignature: true },
      Leer: { cost: 250, charges: 2 },
      Empress: { cost: 0, charges: 1, ultPoints: 6 },
      Vitality: { cost: 0, charges: 0 },
    },
  },
  Phoenix: {
    ultPoints: 6,
    archetypeTag: 'Self-Sufficient Flash Duelist',
    keyCombo: 'Blaze wall cut sightline -> Curveball through wall -> Run it Back entry',
    entryOrAnchorTip: 'Use Run it Back from a safe covered corner to scout, break sentinel traps, and take free duels.',
    postPlantTip: 'Save Hot Hands to stall defuses or heal yourself after taking early post-plant chip damage.',
    retakeTip: 'Flash off smoke edges with Curveball and split site with Blaze to isolate 1v1s.',
    commonMistake: 'Throwing Curveball without calling it, accidentally blinding entry teammates.',
    abilities: {
      'Hot Hands': { cost: 0, charges: 1, isSignature: true },
      Curveball: { cost: 250, charges: 2 },
      Blaze: { cost: 150, charges: 1 },
      'Run it Back': { cost: 0, charges: 1, ultPoints: 6 },
      'Inner Fire': { cost: 0, charges: 0 },
    },
  },
  Neon: {
    ultPoints: 8,
    archetypeTag: 'Velocity Disruptor Duelist',
    keyCombo: 'Fast Lane corridor -> Relay Bolt bounce back-site -> High Gear slide peek',
    entryOrAnchorTip: 'Slide laterally out of Fast Lane only when your Relay Bolt stun lands on the anchor.',
    postPlantTip: 'Use High Gear speed to flank rotating defenders or rapidly reposition across site.',
    retakeTip: 'Bounce Relay Bolt off site back walls and use Overdrive movement to punish static rifles.',
    commonMistake: 'Sprinting straight into an Operator angle before throwing Fast Lane or Relay Bolt.',
    abilities: {
      'Relay Bolt': { cost: 200, charges: 1 },
      'High Gear': { cost: 0, charges: 1, isSignature: true },
      'Fast Lane': { cost: 300, charges: 1 },
      Overdrive: { cost: 0, charges: 1, ultPoints: 8 },
      Battery: { cost: 0, charges: 0 },
    },
  },
  Yoru: {
    ultPoints: 7,
    archetypeTag: 'Deception & Lurk Duelist',
    keyCombo: 'Gatecrash behind site -> Bounce Blindside -> Fakeout clone + TP',
    entryOrAnchorTip: 'Send Gatecrash deep behind defenders, pop Blindside high off a wall, and TP as your team explodes.',
    postPlantTip: 'Leave a Gatecrash anchor across map to rotate or fake pressure while clutching.',
    retakeTip: 'Use Dimensional Drift to pinpoint every post-plant corner and set up Blindside + exit kill.',
    commonMistake: 'Telegraphing Gatecrash destination in open sight where defenders camp the orb.',
    abilities: {
      BLINDSIDE: { cost: 250, charges: 2 },
      GATECRASH: { cost: 0, charges: 2, isSignature: true },
      FAKEOUT: { cost: 150, charges: 1 },
      'DIMENSIONAL DRIFT': { cost: 0, charges: 1, ultPoints: 7 },
    },
  },
  Iso: {
    ultPoints: 7,
    archetypeTag: 'Duel-Forcing Shield Duelist',
    keyCombo: 'Double Tap shield -> Contingency push -> Undercut choke -> Kill Contract',
    entryOrAnchorTip: 'Activate Double Tap before taking first contact so winning the duel spawns an orb for refresh.',
    postPlantTip: 'Use Kill Contract to isolate the last defuser or pull a key utility agent off the site.',
    retakeTip: 'Send Contingency down main sightlines while throwing Undercut through walls to make anchors fragile.',
    commonMistake: 'Casting Kill Contract when you cannot safely survive returning to your anchor spot.',
    abilities: {
      Undercut: { cost: 200, charges: 1 },
      'Double Tap': { cost: 0, charges: 1, isSignature: true },
      Contingency: { cost: 250, charges: 1 },
      'Kill Contract': { cost: 0, charges: 1, ultPoints: 7 },
      Focus: { cost: 0, charges: 0 },
    },
  },
  Sova: {
    ultPoints: 8,
    archetypeTag: 'Long-Range Recon Initiator',
    keyCombo: 'Owl Drone clear close -> High Recon Bolt back-site -> Shock Bolt utility break',
    entryOrAnchorTip: 'Never dry-peek when Owl Drone or a bounce Recon Bolt can tag or force defenders to turn.',
    postPlantTip: 'Play off-site with Shock Bolt double-bounce lineups and Hunter’s Fury to deny defuses.',
    retakeTip: 'Fire Recon Bolt high onto site walls right as teammates swing so defenders must choose between dart or gunfight.',
    commonMistake: 'Throwing predictable ground-level Recon Bolts that get shot before scanning a single tick.',
    abilities: {
      'Shock Bolt': { cost: 150, charges: 2 },
      'Recon Bolt': { cost: 0, charges: 1, isSignature: true },
      'Owl Drone': { cost: 400, charges: 1 },
      "Hunter's Fury": { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Fade: {
    ultPoints: 8,
    archetypeTag: 'Close-Quarters Info & Trap Initiator',
    keyCombo: 'High Haunt roof -> Prowler tracks trail -> Seize tether + teammate nade',
    entryOrAnchorTip: 'Throw Haunt onto high rooftops or skyboxes so defenders struggle to spot and shoot it quickly.',
    postPlantTip: 'Use Seize on the Spike choke or combine Nightfall deafen to mask defuse/reposition plays.',
    retakeTip: 'Haunt first, then send Prowlers along the Terror Trails to force anchors off angles.',
    commonMistake: 'Throwing Haunt at eye-level where it gets instant-broken before revealing anyone.',
    abilities: {
      Seize: { cost: 200, charges: 1 },
      Haunt: { cost: 0, charges: 1, isSignature: true },
      Prowler: { cost: 250, charges: 2 },
      Nightfall: { cost: 0, charges: 1, ultPoints: 8 },
      'Terror Trails': { cost: 0, charges: 0 },
    },
  },
  Gekko: {
    ultPoints: 8,
    archetypeTag: 'Reclaimable Utility Initiator',
    keyCombo: 'Dizzy sky-flash -> Wingman plant/clear -> Mosh Pit corner -> Reclaim Globules',
    entryOrAnchorTip: 'Throw Dizzy high into the skybox so it tags and blinds multiple angles, then safely reclaim the Globule.',
    postPlantTip: 'Have Wingman plant safely while your team takes forward space, keeping Mosh Pit for defuse denial.',
    retakeTip: 'Use Thrash to clear deep site spots and Wingman to stick a half-defuse while you hold the angle.',
    commonMistake: 'Sending Wingman to plant before site is cleared, giving defenders a free kill on the Spike.',
    abilities: {
      Wingman: { cost: 300, charges: 1 },
      Dizzy: { cost: 0, charges: 1, isSignature: true },
      'Mosh Pit': { cost: 250, charges: 1 },
      Thrash: { cost: 0, charges: 1, ultPoints: 8 },
      Globule: { cost: 0, charges: 0 },
    },
  },
  Skye: {
    ultPoints: 8,
    archetypeTag: 'Flash-Info & Sustain Initiator',
    keyCombo: 'Trailblazer dog clear -> Guiding Light pop-flash -> Seekers pressure',
    entryOrAnchorTip: 'Pop Guiding Light quickly around corners for teammates rather than holding it until it expires.',
    postPlantTip: 'Use Seekers to locate flanking rotators and Regrowth to keep low-HP allies in the round.',
    retakeTip: 'Clear close cubbies with Trailblazer first, then pop Guiding Light to swing with info.',
    commonMistake: 'Controlling Trailblazer from an unguarded angle where a flanker can catch you.',
    abilities: {
      Trailblazer: { cost: 300, charges: 1 },
      'Guiding Light': { cost: 0, charges: 2, isSignature: true },
      Regrowth: { cost: 150, charges: 1 },
      Seekers: { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Breach: {
    ultPoints: 9,
    archetypeTag: 'Through-Wall Crowd-Control Initiator',
    keyCombo: 'Fault Line site lane -> Flashpoint through wall -> Aftershock cubby clear',
    entryOrAnchorTip: 'Coordinate Fault Line and Flashpoint countdowns on voice so Duelists swing the instant enemies are concussed.',
    postPlantTip: 'Play behind thick walls where you can stun or Aftershock the Spike without exposing yourself.',
    retakeTip: 'Rolling Thunder across the site forces all post-plant players off angles simultaneously.',
    commonMistake: 'Using Fault Line and Flashpoint solo with no teammate in position to capitalize.',
    abilities: {
      Flashpoint: { cost: 250, charges: 2 },
      'Fault Line': { cost: 0, charges: 1, isSignature: true },
      Aftershock: { cost: 200, charges: 1 },
      'Rolling Thunder': { cost: 0, charges: 1, ultPoints: 9 },
    },
  },
  'KAY/O': {
    ultPoints: 8,
    archetypeTag: 'Suppression & CS-Style Flash Initiator',
    keyCombo: 'ZERO/point info knife -> Right-click FLASH/drive -> FRAG/ment sentinel clear',
    entryOrAnchorTip: 'Throw ZERO/point onto site walls right before execute to shut down Sentinel traps and reveal headcount.',
    postPlantTip: 'Throw FRAG/ment onto the Spike on audio cues; it deals lethal burst damage in the center.',
    retakeTip: 'Pop NULL/cmd before entering site so defenders lose defensive utility and allies can revive you.',
    commonMistake: 'Throwing left-click FLASH/drive directly in front of teammates instead of right-click pop flashes behind them.',
    abilities: {
      'FLASH/drive': { cost: 250, charges: 2 },
      'ZERO/point': { cost: 0, charges: 1, isSignature: true },
      'FRAG/ment': { cost: 200, charges: 1 },
      'NULL/cmd': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Omen: {
    ultPoints: 7,
    archetypeTag: 'Flexible Lurk & Flash Controller',
    keyCombo: 'Double Dark Cover chokes -> Paranoia lane blind -> Shrouded Step off-angle',
    entryOrAnchorTip: 'Place Dark Cover flush with choke walls so defenders cannot lurk inside the smoke edge.',
    postPlantTip: 'Use Shrouded Step to climb vertical boxes for unexpected off-angles and save one Dark Cover for cooldown.',
    retakeTip: 'Throw Paranoia through walls covering the primary post-plant hold, then TP onto site during the blind.',
    commonMistake: 'Smoking too deep into site, giving defenders pockets to hide inside.',
    abilities: {
      Paranoia: { cost: 250, charges: 1 },
      'Dark Cover': { cost: 0, charges: 2, isSignature: true },
      'Shrouded Step': { cost: 100, charges: 2 },
      'From the Shadows': { cost: 0, charges: 1, ultPoints: 7 },
    },
  },
  Brimstone: {
    ultPoints: 8,
    archetypeTag: 'Execute & Post-Plant Controller',
    keyCombo: 'Triple Sky Smoke + Stim Beacon -> Incendiary post-plant lineup -> Orbital Strike',
    entryOrAnchorTip: 'Drop all necessary Sky Smokes and Stim Beacon simultaneously so your team hits site at full speed.',
    postPlantTip: 'Play safely off-site when Incendiary and Orbital Strike are up — together they guarantee 12+ seconds of defuse denial.',
    retakeTip: 'Smoke off main choke and use Stim Beacon to boost retake swing speed.',
    commonMistake: 'Wasting Sky Smokes early in a slow default and having zero smokes left for the actual site hit.',
    abilities: {
      Incendiary: { cost: 250, charges: 1 },
      'Sky Smoke': { cost: 0, charges: 3, isSignature: true },
      'Stim Beacon': { cost: 200, charges: 1 },
      'Orbital Strike': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Viper: {
    ultPoints: 9,
    archetypeTag: 'Dual-Controller Wall & Lineup Anchor',
    keyCombo: 'Toxic Screen site split -> Poison Cloud orb -> Snake Bite defuse denial',
    entryOrAnchorTip: 'Use Toxic Screen diagonally across site to cut off multiple defender lines of sight at once.',
    postPlantTip: 'Activate Poison Cloud on the Spike and combine decay + Snake Bite from a safe lineup spot.',
    retakeTip: 'Drop Toxic Screen to isolate one half of site at a time while clearing corners methodically.',
    commonMistake: 'Leaving Poison Cloud or Toxic Screen active with zero fuel left when defenders hit.',
    abilities: {
      'Poison Cloud': { cost: 200, charges: 1 },
      'Toxic Screen': { cost: 0, charges: 1, isSignature: true },
      'Snake Bite': { cost: 200, charges: 1 },
      "Viper's Pit": { cost: 0, charges: 1, ultPoints: 9 },
      Toxin: { cost: 0, charges: 0 },
    },
  },
  Astra: {
    ultPoints: 7,
    archetypeTag: 'Global Map-Presence Controller',
    keyCombo: 'Pre-place Stars -> Gravity Well pull + Nova Pulse stun -> Cosmic Divide',
    entryOrAnchorTip: 'Recall Stars for fake smokes to force defender utility or block sightlines briefly.',
    postPlantTip: 'Place a Gravity Well Star directly on the Spike so you can yank defusers off from anywhere.',
    retakeTip: 'Use Cosmic Divide diagonally across site to block post-plant long angles and isolate close fights.',
    commonMistake: 'Entering Astral Form in exposed spots without checking flank timing.',
    abilities: {
      'Nova Pulse': { cost: 0, charges: 1 },
      Nebula: { cost: 150, charges: 4, isSignature: true },
      'Gravity Well': { cost: 0, charges: 1 },
      'Cosmic Divide': { cost: 0, charges: 1, ultPoints: 7 },
      'Astral Form': { cost: 0, charges: 0 },
    },
  },
  Harbor: {
    ultPoints: 7,
    archetypeTag: 'Wave & Sightline-Blocking Controller',
    keyCombo: 'High Tide wall sweep -> Storm Surge choke slow/nearsight -> Cove smoke deploy -> Reckoning surge',
    entryOrAnchorTip: 'Curve High Tide to cover both spawn and elevated defender perches while tossing Storm Surge into anchored pockets.',
    postPlantTip: 'Enter The Deep with Cove to smoke open plant spots safely or throw Storm Surge onto Spike chokes.',
    retakeTip: 'Cast Reckoning to push a slowing, nearsighting wave through post-plant holds before swinging behind High Tide.',
    commonMistake: 'Exposing yourself while entering Cove or wasting High Tide before teammates reach choke.',
    abilities: {
      'High Tide': { cost: 200, charges: 1 },
      Cove: { cost: 0, charges: 1, isSignature: true },
      'Storm Surge': { cost: 250, charges: 1 },
      Reckoning: { cost: 0, charges: 1, ultPoints: 7 },
    },
  },
  Clove: {
    ultPoints: 8,
    archetypeTag: 'Aggressive Ranked-Carry Controller',
    keyCombo: 'Ruse smokes -> Meddle decay choke -> Pick-me-up after kill -> Not Dead Yet',
    entryOrAnchorTip: 'Even if you die trading first on site, keep dropping Ruse smokes around the Spike for your squad.',
    postPlantTip: 'Use Not Dead Yet aggressively to bait a trade, get a kill/assist within 12s, and stay alive.',
    retakeTip: 'Combine Meddle decay with teammate grenades or wallbangs to delete anchored defenders.',
    commonMistake: 'Popping Not Dead Yet in an area with zero enemies nearby to get a kill or damaging assist.',
    abilities: {
      Meddle: { cost: 250, charges: 1 },
      Ruse: { cost: 0, charges: 2, isSignature: true },
      'Pick-me-up': { cost: 100, charges: 1 },
      'Not Dead Yet': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Killjoy: {
    ultPoints: 9,
    archetypeTag: 'Lockdown & Setup Sentinel',
    keyCombo: 'Turret crossfire -> Alarmbot + double Nanoswarm trap -> Lockdown site take',
    entryOrAnchorTip: 'Keep Turret watching flank within its activation radius on attack, and vary defensive setups every 2 rounds.',
    postPlantTip: 'Hide Nanoswarms inside Spike models or corners and trigger them sequentially, not both at once.',
    retakeTip: 'Use Lockdown behind thick cover outside site to force post-plant players off the Spike completely.',
    commonMistake: 'Detonating both Nanoswarms at the exact same time instead of chaining 4s + 4s denial.',
    abilities: {
      ALARMBOT: { cost: 200, charges: 1 },
      TURRET: { cost: 0, charges: 1, isSignature: true },
      Nanoswarm: { cost: 200, charges: 2 },
      Lockdown: { cost: 0, charges: 1, ultPoints: 9 },
    },
  },
  Cypher: {
    ultPoints: 6,
    archetypeTag: 'Global Information & One-Way Sentinel',
    keyCombo: 'Unbreakable Trapwire -> Cyber Cage one-way -> Spycam peek -> Neural Theft',
    entryOrAnchorTip: 'Place Trapwires at varying heights (ankle and crouch-head) across flank routes so Jett/Raze cannot easily jump them.',
    postPlantTip: 'Save one Cyber Cage for the Spike so you can safely tap or spray inside the cage audio.',
    retakeTip: 'Use Neural Theft on a fallen enemy early to pinpoint all remaining post-plant positions.',
    commonMistake: 'Putting Spycam in an obvious ceiling corner where it gets shot on first swing.',
    abilities: {
      'Cyber Cage': { cost: 100, charges: 2 },
      Spycam: { cost: 0, charges: 1, isSignature: true },
      Trapwire: { cost: 200, charges: 2 },
      'Neural Theft': { cost: 0, charges: 1, ultPoints: 6 },
    },
  },
  Sage: {
    ultPoints: 8,
    archetypeTag: 'Stall & Resurrection Sentinel',
    keyCombo: 'Barrier Orb wall -> Slow Orb choke delay -> Healing Orb sustain -> Resurrection',
    entryOrAnchorTip: 'Use Barrier Orb diagonally to block off dangerous crossfires and guarantee a safe Spike plant.',
    postPlantTip: 'Save Slow Orbs to stall retakes by 7+ seconds per orb when defenders try to flood site.',
    retakeTip: 'Wall off flank or create an off-angle boost with Barrier Orb to catch post-plant holders off guard.',
    commonMistake: 'Resurrecting a teammate in an unsmoked/unprotected angle where they get traded instantly.',
    abilities: {
      'Slow Orb': { cost: 200, charges: 2 },
      'Healing Orb': { cost: 0, charges: 1, isSignature: true },
      'Barrier Orb': { cost: 400, charges: 1 },
      Resurrection: { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Chamber: {
    ultPoints: 8,
    archetypeTag: 'Pick-Based Anchor Sentinel',
    keyCombo: 'Trademark flank -> Off-angle Headhunter/Op -> Rendezvous instant TP',
    entryOrAnchorTip: 'Take aggressive one-and-done early peeks with Rendezvous placed safely behind cover.',
    postPlantTip: 'Anchor a long sightline with Headhunter or Tour De Force so rotators cannot walk into site.',
    retakeTip: 'Use Headhunter on eco/half-buy rounds for Sheriff+ performance at long range.',
    commonMistake: 'Holding a second shot after missing instead of snapping Rendezvous immediately.',
    abilities: {
      Headhunter: { cost: 100, charges: 8 },
      Rendezvous: { cost: 0, charges: 1, isSignature: true },
      Trademark: { cost: 200, charges: 1 },
      'Tour De Force': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
  Deadlock: {
    ultPoints: 7,
    archetypeTag: 'Reactive Stall & Isolation Sentinel',
    keyCombo: 'Sonic Sensor sound trap -> Barrier Mesh choke seal -> GravNet + Annihilation',
    entryOrAnchorTip: 'Place Sonic Sensors near drop points, ropes, or common plant spots — they trigger on noise, not silent walks.',
    postPlantTip: 'Throw Barrier Mesh over the Spike or main retake door to force defenders to burn ammo breaking orbs.',
    retakeTip: 'Use GravNet into post-plant corners to force defenders to crouch-walk and make easy targets.',
    commonMistake: 'Expecting Sonic Sensor to catch silent flankers like a Cypher Trapwire.',
    abilities: {
      'Sonic Sensor': { cost: 200, charges: 2 },
      GravNet: { cost: 0, charges: 1, isSignature: true },
      'Barrier Mesh': { cost: 400, charges: 1 },
      Annihilation: { cost: 0, charges: 1, ultPoints: 7 },
    },
  },
  Vyse: {
    ultPoints: 8,
    archetypeTag: 'Trap-Wall & Disarm Sentinel',
    keyCombo: 'Shear wall split -> Arc Rose wall-flash -> Razorvine slow/damage -> Steel Garden',
    entryOrAnchorTip: 'Hide Shear just inside site choke so the entry Duelist gets trapped alone while teammates are cut off.',
    postPlantTip: 'Place Razorvine on the Spike and hold Arc Rose ready to flash the instant you hear a defuse tap.',
    retakeTip: 'Cast Steel Garden to disarm defenders’ primary weapons for 8 seconds before flooding site.',
    commonMistake: 'Activating Arc Rose too early before enemies actually commit past the choke.',
    abilities: {
      Shear: { cost: 200, charges: 1 },
      'Arc Rose': { cost: 0, charges: 1, isSignature: true },
      Razorvine: { cost: 150, charges: 2 },
      'Steel Garden': { cost: 0, charges: 1, ultPoints: 8 },
    },
  },
}

const SLOT_KEYBIND_MAP: Record<string, string> = {
  Grenade: 'C',
  Ability1: 'Q',
  Ability2: 'E',
  Ultimate: 'X',
  Passive: 'PASSIVE',
}

export function stripValorantRichText(text: string): string {
  if (!text) return ''
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function enrichAgentAbility(agentName: string, raw: {
  slot: string
  displayName: string
  description: string
  displayIcon: string | null
}): AgentAbility {
  const meta = AGENT_META[agentName]
  const abilitySpec = meta?.abilities[raw.displayName]

  const isPassive = raw.slot === 'Passive'
  const isUltimate = raw.slot === 'Ultimate'
  const isSignature = abilitySpec?.isSignature ?? raw.slot === 'Ability2'

  const defaultCost = isPassive || isUltimate || isSignature ? 0 : 200
  const defaultCharges = isPassive ? 0 : isUltimate ? 1 : 1

  return {
    slot: raw.slot,
    displayName: raw.displayName,
    description: stripValorantRichText(raw.description),
    displayIcon: raw.displayIcon,
    cost: abilitySpec?.cost ?? defaultCost,
    charges: abilitySpec?.charges ?? defaultCharges,
    isSignature,
    ultPoints: isUltimate ? (abilitySpec?.ultPoints ?? meta?.ultPoints ?? 8) : undefined,
    keybind: SLOT_KEYBIND_MAP[raw.slot] ?? 'UTIL',
  }
}

export function getAgentTutorial(agent: Agent): AgentTutorialContent {
  const meta = AGENT_META[agent.displayName]
  const roleName = agent.role?.displayName || 'Flex'
  const sigAbility = agent.abilities.find((a) => a.isSignature)?.displayName ?? 'Signature Utility'
  const ultAbility = agent.abilities.find((a) => a.slot === 'Ultimate')?.displayName ?? 'Ultimate'
  const basicAbilities = agent.abilities
    .filter((a) => a.slot !== 'Ultimate' && a.slot !== 'Passive')
    .map((a) => `${a.displayName} (${a.keybind}, ${a.cost === 0 ? 'Free' : `${a.cost} CR`})`)

  const roleAttack =
    roleName === 'Duelist'
      ? `Coordinate with your Initiator before taking first space onto site, using ${sigAbility} to break defender crosshairs.`
      : roleName === 'Controller'
      ? 'Drop vision-blocking utility flush with defender chokes just 1-2 seconds before your Duelist entry.'
      : roleName === 'Initiator'
      ? 'Clear close cubbies and gather defender count before committing your Duelist through the main choke.'
      : 'Lock down flank routes during site hits and position utility around the Spike once planted.'

  const roleDefense =
    roleName === 'Duelist'
      ? 'Contest early map space or hold aggressive off-angles with teammates ready to trade or rotate.'
      : roleName === 'Controller'
      ? 'Use one-ways or layered smokes at main entrances to stall executes until team rotations arrive.'
      : roleName === 'Initiator'
      ? 'Use early-round recon or flash combos to deny attacker info and anchor contested lanes.'
      : 'Anchor your site with layered traps and delay utility to buy maximum rotation time.'

  return {
    agentName: agent.displayName,
    beginner: {
      summary: `${agent.displayName} is a ${meta?.archetypeTag ?? roleName} whose kit centers around ${sigAbility} and ${ultAbility}.`,
      abilityUsage: [
        `Core kit loadout: ${basicAbilities.join(' • ')}.`,
        ...agent.abilities
          .filter((a) => a.slot !== 'Passive')
          .slice(0, 3)
          .map((a) => `${a.displayName} (${a.keybind}): ${a.description.split('.')[0]}.`),
      ],
      commonMistakes: [
        meta?.commonMistake ?? `Spending ${sigAbility} prematurely before teammates are ready to follow up.`,
        'Forgetting to communicate utility timing before peeking or executing onto a site.',
        'Buying full abilities on low-credit eco rounds when saving for a Rifle + Heavy Armor next round is optimal.',
      ],
    },
    intermediate: {
      summary: `Master ${agent.displayName}'s pacing across Attack executes, Defense anchoring, and economy timing.`,
      attackStrategies: [
        roleAttack,
        meta?.entryOrAnchorTip ?? `Pair ${sigAbility} with teammate flashes to take clean site control.`,
        'Track enemy Sentinel setups and swap hit timing between fast executes and mid-round lurks.',
      ],
      defenseStrategies: [
        roleDefense,
        'Vary your starting positions every 2 rounds so attackers cannot pre-clear you with recon.',
        `Preserve ${ultAbility} for high-impact swing rounds or crucial 4v4 site holds.`,
      ],
      entryOrAnchor: [
        meta?.entryOrAnchorTip ?? `Use ${sigAbility} to create safe spacing on entry or anchor holds.`,
        `Standard combo: ${meta?.keyCombo ?? `${sigAbility} -> Follow-up utility -> Swing with trade support`}.`,
      ],
    },
    advanced: {
      summary: `High-ELO optimization for ${agent.displayName}: combo layering, post-plant win conditions, and retake protocols.`,
      retakeTechniques: [
        meta?.retakeTip ?? `Combine ${sigAbility} with allied Initiator info to clear post-plant angles simultaneously.`,
        'Always sync retake timing with teammates—never dry-peek 1-by-1 into post-plant crossfires.',
      ],
      postPlantTechniques: [
        meta?.postPlantTip ?? `Position around safe cover and play off-angle crossfires around the Spike.`,
        'Play the clock: force defenders to stick a half-defuse before committing exposed duels.',
      ],
      abilityCombinations: [
        meta?.keyCombo ?? `${sigAbility} paired with Controller smokes and Initiator recon.`,
        `Combine ${ultAbility} with allied crowd control or vulnerability debuffs to guarantee round swings.`,
      ],
      competitiveTips: [
        'Track enemy ultimate orbs and economy before deciding whether to play aggressive or passive.',
        'Call exact utility cooldowns and remaining charges to your IGL mid-round.',
        ...(meta?.isNew ? [`New Agent Advantage: ${meta.releaseNote}`] : []),
      ],
    },
  }
}
