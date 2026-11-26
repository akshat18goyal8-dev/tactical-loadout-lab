import { useMemo, useState } from 'react'
import {
  BookmarkPlus,
  Cpu,
  Dices,
  EyeOff,
  Heart,
  History,
  Lock,
  RefreshCw,
  Share2,
  Shield,
  Sparkles,
  Trash2,
  Unlock,
  Zap,
} from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import {
  generateAbilityChallenge,
  generateAiLoadout,
  getValidSitesForMap,
  pickRandom,
  SPECIAL_RESTRICTIONS,
  TACTICAL_OBJECTIVES,
  validateSiteForMap,
} from '../../services/loadoutEngine'
import type { Agent, GameMap, Weapon } from '../../types/game'
import type { AbilityRestrictionResult, BuyStrategy, ChallengeRecord, RoundType, Side } from '../../types/roulette'
import { RoleBadge, TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'
import { ShareModal } from '../shared/ShareModal'
import { LoadoutBreakdownCard } from './LoadoutBreakdownCard'

/* ===================== E. AI LOADOUT GENERATOR ===================== */
export function AiLoadoutPanel() {
  const { db, saveChallenge } = useGameData()
  const [credits, setCredits] = useState(4200)
  const [agentName, setAgentName] = useState(db.agents[0]?.displayName || 'Jett')
  const [strategy, setStrategy] = useState<BuyStrategy>('BALANCED')
  const [roundType, setRoundType] = useState<RoundType>('Full Buy')
  const [existingWeapon, setExistingWeapon] = useState('None')
  const [ultReady, setUltReady] = useState(false)

  const selectedAgent = useMemo(
    () => db.agents.find((a) => a.displayName === agentName) ?? db.agents[0],
    [db.agents, agentName],
  )

  const loadout = useMemo(
    () =>
      generateAiLoadout({
        db,
        agent: selectedAgent,
        availableCredits: credits,
        strategy,
        roundType,
        existingWeaponName: existingWeapon,
        ultReady,
      }),
    [db, selectedAgent, credits, strategy, roundType, existingWeapon, ultReady],
  )

  const handleSave = () => {
    saveChallenge({
      id: `ai-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode: 'ai-loadout',
      title: `AI ${strategy} Buy — ${selectedAgent.displayName} (${credits} CR)`,
      summary: `${loadout.primaryWeapon?.displayName || loadout.sidearm.displayName} + ${loadout.shield.displayName} • Spent ${loadout.totalSpent}/${credits} CR`,
      strategy,
      players: [
        {
          playerName: 'Loadout Plan',
          agentName: selectedAgent.displayName,
          agentRole: selectedAgent.role.displayName,
          agentIcon: selectedAgent.displayIcon,
          weaponName: loadout.primaryWeapon?.displayName || loadout.sidearm.displayName,
          weaponIcon: loadout.primaryWeapon?.displayIcon || loadout.sidearm.displayIcon,
          credits: loadout.totalSpent,
        },
      ],
    })
  }

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              AI Tactical Loadout Engine
            </h3>
            <p className="text-xs text-slate-400">
              Computes optimal weapon, shield, and ability charges strictly within your available credit cap.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4 text-emerald-400" />
            Save Loadout Plan
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Available Virtual Credits</span>
            <input
              type="number"
              min={0}
              max={16000}
              step={50}
              value={credits}
              onChange={(e) => setCredits(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white font-mono-tactical"
            />
          </label>

          <label className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Agent</span>
            <select
              value={selectedAgent.displayName}
              onChange={(e) => setAgentName(e.target.value)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              {db.agents.map((a) => (
                <option key={a.uuid} value={a.displayName}>
                  {a.displayName} ({a.role.displayName})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Existing Carried Weapon</span>
            <select
              value={existingWeapon}
              onChange={(e) => setExistingWeapon(e.target.value)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              <option value="None">None (Fresh Buy)</option>
              {db.weapons
                .filter((w) => !w.isMelee && w.displayName !== 'Classic')
                .map((w) => (
                  <option key={w.uuid} value={w.displayName}>
                    {w.displayName} (Saved from prev round)
                  </option>
                ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Round Type</span>
            <select
              value={roundType}
              onChange={(e) => setRoundType(e.target.value as RoundType)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              {(['Pistol', 'Eco / Save', 'Half-Buy / Force', 'Full Buy', 'Bonus'] as RoundType[]).map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Purchase Strategy</span>
            <div className="grid grid-cols-3 gap-2">
              {(['ECO', 'BALANCED', 'FULL'] as BuyStrategy[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStrategy(st)}
                  className={`py-2.5 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
                    strategy === st ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#090b10] border border-white/15 cursor-pointer">
              <span className="text-xs text-slate-200 font-medium">Ultimate Available</span>
              <input
                type="checkbox"
                checked={ultReady}
                onChange={(e) => setUltReady(e.target.checked)}
                className="accent-[#ff4655] w-4 h-4"
              />
            </label>
          </div>
        </div>
      </TacticalCard>

      <LoadoutBreakdownCard loadout={loadout} agentName={selectedAgent.displayName} />
    </div>
  )
}

/* ===================== F. BLIND CHALLENGE ===================== */
export function BlindChallengePanel() {
  const { db, saveChallenge } = useGameData()
  const [credits, setCredits] = useState(2900)
  const [blindResult, setBlindResult] = useState<{
    agent: Agent
    strategy: BuyStrategy
    loadout: ReturnType<typeof generateAiLoadout>
  } | null>(null)

  const rollBlind = () => {
    const agent = pickRandom(db.agents)
    const strategy = pickRandom<BuyStrategy>(['ECO', 'BALANCED', 'FULL'])
    const roundType: RoundType = credits <= 900 ? 'Pistol' : credits < 2400 ? 'Half-Buy / Force' : 'Full Buy'
    const loadout = generateAiLoadout({
      db,
      agent,
      availableCredits: credits,
      strategy,
      roundType,
      ultReady: Math.random() > 0.65,
    })
    setBlindResult({ agent, strategy, loadout })
  }

  return (
    <div className="space-y-5">
      <TacticalCard accent="amber" className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-amber-400" />
              Blind Challenge Mode
            </h3>
            <p className="text-xs text-slate-400">
              Enter ONLY your available virtual credits. The engine randomly locks your Agent, Strategy, Weapon, Shield & Abilities.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <label className="flex-1 space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Your Virtual Credits</span>
            <input
              type="number"
              min={0}
              max={16000}
              step={50}
              value={credits}
              onChange={(e) => setCredits(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-4 py-3 text-base text-white font-mono-tactical"
            />
          </label>
          <button
            type="button"
            onClick={rollBlind}
            className="px-6 py-3 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            Generate Blind Challenge
          </button>
          {blindResult && (
            <button
              type="button"
              onClick={() =>
                saveChallenge({
                  id: `blind-${Date.now()}`,
                  createdAt: new Date().toISOString(),
                  mode: 'blind',
                  title: `Blind Challenge — ${blindResult.agent.displayName} (${credits} CR)`,
                  summary: `${blindResult.strategy} • ${blindResult.loadout.primaryWeapon?.displayName || blindResult.loadout.sidearm.displayName} + ${blindResult.loadout.shield.displayName}`,
                  strategy: blindResult.strategy,
                  players: [
                    {
                      playerName: 'Blind Roll',
                      agentName: blindResult.agent.displayName,
                      agentRole: blindResult.agent.role.displayName,
                      agentIcon: blindResult.agent.displayIcon,
                      weaponName: blindResult.loadout.primaryWeapon?.displayName || blindResult.loadout.sidearm.displayName,
                      credits: blindResult.loadout.totalSpent,
                    },
                  ],
                })
              }
              className="px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4 text-emerald-400" />
              Save
            </button>
          )}
        </div>
      </TacticalCard>

      {blindResult && (
        <div className="space-y-4">
          <TacticalCard className="p-4 flex items-center gap-4">
            <SafeImage
              src={blindResult.agent.fullPortrait || blindResult.agent.displayIcon}
              alt={blindResult.agent.displayName}
              className="w-20 h-20 rounded-xl bg-black/50 object-cover border border-white/10"
            />
            <div>
              <RoleBadge role={blindResult.agent.role.displayName} />
              <div className="font-display text-2xl font-bold uppercase text-white mt-1">
                {blindResult.agent.displayName}
              </div>
              <div className="text-xs text-slate-400">Assigned Strategy: {blindResult.strategy}</div>
            </div>
          </TacticalCard>
          <LoadoutBreakdownCard loadout={blindResult.loadout} agentName={blindResult.agent.displayName} />
        </div>
      )}
    </div>
  )
}

/* ===================== G. RANDOM ROUND ROULETTE ===================== */
interface RoundState {
  map: GameMap
  site: string
  side: Side
  agent: Agent
  weapon: Weapon
  economy: BuyStrategy
  abilityRestriction: string
  spikeCarrier: string
  objective: string
  specialRestriction: string
}

type RoundLockKey = keyof RoundState

export function RandomRoundRoulettePanel() {
  const { db, saveChallenge } = useGameData()
  const [mode, setMode] = useState<'full' | 'custom'>('full')
  const [customAllowedSides, setCustomAllowedSides] = useState<Side[]>(['Attacker', 'Defender'])
  const [customMaxCost, setCustomMaxCost] = useState<number>(4700)
  const [shareOpen, setShareOpen] = useState(false)

  const [locks, setLocks] = useState<Partial<Record<RoundLockKey, boolean>>>({})
  const [roundState, setRoundState] = useState<RoundState>(() => {
    const map = db.maps[0]
    const validSites = getValidSitesForMap(map)
    const side: Side = 'Attacker'
    return {
      map,
      site: validSites[0],
      side,
      agent: db.agents[0],
      weapon: db.weapons.find((w) => w.displayName === 'Vandal') ?? db.weapons[0],
      economy: 'FULL',
      abilityRestriction: 'Signature Ability Only',
      spikeCarrier: 'Assigned to Entry Duelist',
      objective: TACTICAL_OBJECTIVES[0],
      specialRestriction: SPECIAL_RESTRICTIONS[0],
    }
  })

  const toggleLock = (k: RoundLockKey) => setLocks((prev) => ({ ...prev, [k]: !prev[k] }))

  const rollRound = () => {
    const nextMap = locks.map ? roundState.map : pickRandom(db.maps)
    // Mandatory map-specific site validation
    const validSites = getValidSitesForMap(nextMap)
    const nextSite = locks.site && validSites.includes(roundState.site) ? roundState.site : pickRandom(validSites)

    const sidePool = mode === 'custom' && customAllowedSides.length > 0 ? customAllowedSides : (['Attacker', 'Defender'] as Side[])
    const nextSide = locks.side ? roundState.side : pickRandom(sidePool)

    const nextAgent = locks.agent ? roundState.agent : pickRandom(db.agents)
    const firearms = db.weapons.filter((w) => !w.isMelee && (mode === 'full' || w.cost <= customMaxCost))
    const nextWeapon = locks.weapon ? roundState.weapon : pickRandom(firearms.length > 0 ? firearms : db.weapons.filter((w) => !w.isMelee))
    const nextEconomy = locks.economy ? roundState.economy : pickRandom<BuyStrategy>(['ECO', 'BALANCED', 'FULL'])

    const abilityPool = [
      'No Ultimate Allowed',
      'Signature Ability Only',
      '1 Basic Ability Max',
      'Full Utility Allowed',
      'No Flashes / Blinds Allowed',
    ]
    const nextAb = locks.abilityRestriction ? roundState.abilityRestriction : pickRandom(abilityPool)

    const carrierOptions =
      nextSide === 'Attacker'
        ? [`${nextAgent.displayName} (Self)`, 'Highest Economy Player', 'Initiator / Controller Support', 'Random Squadmate']
        : ['N/A (Defender — Guard Dropped Spike)']
    const nextCarrier = locks.spikeCarrier
      ? nextSide === 'Attacker'
        ? roundState.spikeCarrier
        : carrierOptions[0]
      : pickRandom(carrierOptions)

    const nextObj = locks.objective ? roundState.objective : pickRandom(TACTICAL_OBJECTIVES)
    const nextSpec = locks.specialRestriction ? roundState.specialRestriction : pickRandom(SPECIAL_RESTRICTIONS)

    setRoundState({
      map: nextMap,
      site: validateSiteForMap(nextMap, nextSite),
      side: nextSide,
      agent: nextAgent,
      weapon: nextWeapon,
      economy: nextEconomy,
      abilityRestriction: nextAb,
      spikeCarrier: nextCarrier,
      objective: nextObj,
      specialRestriction: nextSpec,
    })
  }

  const rows: { key: RoundLockKey; label: string; value: string; sub?: string }[] = [
    { key: 'map', label: 'Map', value: roundState.map.displayName, sub: `Valid sites: ${roundState.map.validSites.join('/')}` },
    { key: 'site', label: 'Site (Validated)', value: `Site ${roundState.site}`, sub: `Verified on ${roundState.map.displayName}` },
    { key: 'side', label: 'Side', value: roundState.side },
    { key: 'agent', label: 'Agent', value: roundState.agent.displayName, sub: roundState.agent.role.displayName },
    { key: 'weapon', label: 'Weapon', value: roundState.weapon.displayName, sub: `${roundState.weapon.cost} CR` },
    { key: 'economy', label: 'Economy', value: `${roundState.economy} BUY` },
    { key: 'abilityRestriction', label: 'Ability Restriction', value: roundState.abilityRestriction },
    { key: 'spikeCarrier', label: 'Spike Carrier', value: roundState.spikeCarrier },
    { key: 'objective', label: 'Tactical Objective', value: roundState.objective },
    { key: 'specialRestriction', label: 'Special Restriction', value: roundState.specialRestriction },
  ]

  const shareText = rows.map((r) => `${r.label}: ${r.value}`).join('\n')

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white">Random Round Roulette</h3>
            <p className="text-xs text-slate-400">
              Lock any parameter below and reroll the rest. Sites are strictly validated against the selected map.
            </p>
          </div>
          <div className="flex gap-2">
            {(['full', 'custom'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
                  mode === m ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                {m === 'full' ? 'Full Random Roulette' : 'Custom Roulette'}
              </button>
            ))}
          </div>
        </div>

        {mode === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-black/40 border border-white/10 p-4 text-xs">
            <div className="space-y-1.5">
              <span className="font-mono-tactical uppercase text-slate-400">Allowed Sides</span>
              <div className="flex gap-2">
                {(['Attacker', 'Defender'] as Side[]).map((s) => {
                  const active = customAllowedSides.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setCustomAllowedSides((prev) =>
                          prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s],
                        )
                      }
                      className={`px-3 py-1.5 rounded border cursor-pointer ${
                        active ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {s}
                    </button>
                  )
                })}
              </div>
            </div>
            <label className="space-y-1.5">
              <span className="font-mono-tactical uppercase text-slate-400">Max Weapon Cost ({customMaxCost} CR)</span>
              <input
                type="range"
                min={500}
                max={4700}
                step={100}
                value={customMaxCost}
                onChange={(e) => setCustomMaxCost(Number(e.target.value))}
                className="w-full accent-[#ff4655]"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={rollRound}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reroll Unlocked Parameters
          </button>
          <button
            type="button"
            onClick={() => setLocks({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300 cursor-pointer"
          >
            Unlock All
          </button>
          <button
            type="button"
            onClick={() =>
              saveChallenge({
                id: `round-${Date.now()}`,
                createdAt: new Date().toISOString(),
                mode: 'random-round',
                title: `Round Roulette — ${roundState.map.displayName} (${roundState.side} ${roundState.site})`,
                summary: `${roundState.agent.displayName} • ${roundState.weapon.displayName} • ${roundState.objective}`,
                mapName: roundState.map.displayName,
                site: roundState.site,
                side: roundState.side,
                strategy: roundState.economy,
                players: [
                  {
                    playerName: 'Round Roll',
                    agentName: roundState.agent.displayName,
                    agentRole: roundState.agent.role.displayName,
                    agentIcon: roundState.agent.displayIcon,
                    weaponName: roundState.weapon.displayName,
                    restriction: roundState.specialRestriction,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4 text-emerald-400" />
            Save
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-cyan-400" />
            Share
          </button>
        </div>
      </TacticalCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map((row) => {
          const isLocked = !!locks[row.key]
          return (
            <TacticalCard key={row.key} accent={isLocked ? 'crimson' : 'none'} className="p-4 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-[10px] font-mono-tactical uppercase tracking-wider text-slate-400">{row.label}</div>
                <div className="font-display text-lg font-bold text-white leading-snug">{row.value}</div>
                {row.sub && <div className="text-[11px] text-slate-400">{row.sub}</div>}
              </div>
              <button
                type="button"
                onClick={() => toggleLock(row.key)}
                className={`p-2 rounded-lg border shrink-0 cursor-pointer ${
                  isLocked ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
                aria-label={`Lock ${row.label}`}
              >
                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </TacticalCard>
          )
        })}
      </div>

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} title="Share Random Round" shareText={shareText} />
    </div>
  )
}

/* ===================== H. ABILITY CHALLENGE ===================== */
export function AbilityChallengePanel() {
  const { db, saveChallenge } = useGameData()
  const [agentName, setAgentName] = useState(db.agents[0]?.displayName || 'Sova')
  const [difficulty, setDifficulty] = useState<'Mild' | 'Strict' | 'Chaos'>('Strict')
  const selectedAgent = useMemo(
    () => db.agents.find((a) => a.displayName === agentName) ?? db.agents[0],
    [db.agents, agentName],
  )
  const [challenge, setChallenge] = useState<AbilityRestrictionResult>(() =>
    generateAbilityChallenge(selectedAgent, difficulty),
  )

  const roll = (ag = selectedAgent, diff = difficulty) => {
    setChallenge(generateAbilityChallenge(ag, diff))
  }

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#ff4655]" />
              Agent-Specific Ability Challenge
            </h3>
            <p className="text-xs text-slate-400">
              Generates ability lockouts respecting real charges, credit costs, and ultimate point requirements.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              saveChallenge({
                id: `ab-${Date.now()}`,
                createdAt: new Date().toISOString(),
                mode: 'ability',
                title: `Ability Challenge — ${selectedAgent.displayName} (${difficulty})`,
                summary: `Allowed: ${challenge.selectedAbilities.map((a) => a.displayName).join(', ')} | Restricted: ${challenge.restrictedAbilities.map((a) => a.displayName).join(', ')}`,
                players: [
                  {
                    playerName: 'Ability Lockout',
                    agentName: selectedAgent.displayName,
                    agentRole: selectedAgent.role.displayName,
                    agentIcon: selectedAgent.displayIcon,
                    restriction: challenge.restrictedAbilities.map((a) => a.displayName).join(', '),
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-white cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4 text-emerald-400" />
            Save
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Agent</span>
            <select
              value={selectedAgent.displayName}
              onChange={(e) => {
                const nextAg = db.agents.find((a) => a.displayName === e.target.value) ?? selectedAgent
                setAgentName(e.target.value)
                roll(nextAg, difficulty)
              }}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              {db.agents.map((a) => (
                <option key={a.uuid} value={a.displayName}>
                  {a.displayName}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="font-mono-tactical uppercase text-slate-400">Restriction Intensity</span>
            <div className="grid grid-cols-3 gap-2">
              {(['Mild', 'Strict', 'Chaos'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDifficulty(d)
                    roll(selectedAgent, d)
                  }}
                  className={`py-2.5 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
                    difficulty === d ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => roll(selectedAgent, difficulty)}
              className="w-full py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Dices className="w-4 h-4" />
              Reroll Ability Lockout
            </button>
          </div>
        </div>
      </TacticalCard>

      <TacticalCard accent="crimson" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <div className="text-sm font-semibold text-white">{challenge.ruleLabel}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Ultimate Cost: <span className="text-amber-300 font-mono-tactical">{challenge.ultPointsRequired} Ult Orbs</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-mono-tactical uppercase text-emerald-400">Selected / Permitted Abilities</div>
            {challenge.selectedAbilities.map((ab) => (
              <div key={ab.slot} className="flex items-center gap-3 p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
                {ab.displayIcon && <img src={ab.displayIcon} alt={ab.displayName} className="w-9 h-9 object-contain" />}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-white">{ab.displayName}</div>
                  <div className="text-[11px] font-mono-tactical text-slate-300">
                    [{ab.keybind}] • {ab.isUltimate ? `${challenge.ultPointsRequired} Ult Pts` : `${ab.maxCharges} charges • ${ab.unitCost} CR/ea`}
                  </div>
                </div>
                <Sparkles className="w-4 h-4 text-emerald-400" />
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-mono-tactical uppercase text-red-400">Restricted Abilities (Banned)</div>
            {challenge.restrictedAbilities.map((ab) => (
              <div key={ab.slot} className="flex items-center gap-3 p-3 rounded-lg bg-red-950/25 border border-red-500/35 opacity-80">
                {ab.displayIcon && <img src={ab.displayIcon} alt={ab.displayName} className="w-9 h-9 object-contain grayscale" />}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-red-200 line-through">{ab.displayName}</div>
                  <div className="text-[11px] font-mono-tactical text-red-300">
                    [{ab.keybind}] • {ab.isUltimate ? `${challenge.ultPointsRequired} Ult Pts` : `${ab.maxCharges} charges • ${ab.unitCost} CR/ea`}
                  </div>
                </div>
                <Lock className="w-4 h-4 text-red-400" />
              </div>
            ))}
          </div>
        </div>
      </TacticalCard>
    </div>
  )
}

/* ===================== I. CHALLENGE HISTORY & FAVOURITES ===================== */
export function ChallengeHistoryPanel() {
  const { db, history, deleteChallenge, clearHistory, favouriteAgents, toggleFavAgent, favouriteWeapons, toggleFavWeapon } =
    useGameData()
  const [shareItem, setShareItem] = useState<ChallengeRecord | null>(null)

  const favAgentObjs = useMemo(
    () => db.agents.filter((a) => favouriteAgents.includes(a.displayName)),
    [db.agents, favouriteAgents],
  )
  const favWeaponObjs = useMemo(
    () => db.weapons.filter((w) => favouriteWeapons.includes(w.displayName)),
    [db.weapons, favouriteWeapons],
  )

  return (
    <div className="space-y-6">
      {/* Favourites Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TacticalCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#ff4655] fill-[#ff4655]" />
              Favourite Agents ({favAgentObjs.length})
            </h3>
            <span className="text-[11px] text-slate-400">Stored locally</span>
          </div>
          {favAgentObjs.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              Tap the heart icon on any Agent in Roulette or Agent Academy to pin your mains here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favAgentObjs.map((ag) => (
                <button
                  key={ag.uuid}
                  type="button"
                  onClick={() => toggleFavAgent(ag.displayName)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-950/30 border border-white/10 text-xs text-white cursor-pointer"
                  title="Click to remove from favourites"
                >
                  <img src={ag.displayIcon} alt={ag.displayName} className="w-5 h-5 rounded object-cover" />
                  <span>{ag.displayName}</span>
                </button>
              ))}
            </div>
          )}
        </TacticalCard>

        <TacticalCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              Favourite Weapons ({favWeaponObjs.length})
            </h3>
            <span className="text-[11px] text-slate-400">Stored locally</span>
          </div>
          {favWeaponObjs.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              Favourite any firearm inside Weapon Lab to keep quick access here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favWeaponObjs.map((wp) => (
                <button
                  key={wp.uuid}
                  type="button"
                  onClick={() => toggleFavWeapon(wp.displayName)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-950/30 border border-white/10 text-xs text-white cursor-pointer"
                >
                  <img src={wp.displayIcon} alt={wp.displayName} className="w-10 h-4 object-contain" />
                  <span>{wp.displayName}</span>
                </button>
              ))}
            </div>
          )}
        </TacticalCard>
      </div>

      {/* Saved Challenges */}
      <TacticalCard className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#ff4655]" />
            Saved Challenge History ({history.length})
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/30 hover:bg-red-950/50 border border-red-500/30 text-xs text-red-200 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            No saved challenges yet. Spin a Solo, Duo, Trio, 5-Stack, or Round Roulette and click Save!
          </p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-black/40 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#ff4655]/15 border border-[#ff4655]/30 text-[#ff7380] text-[10px] font-mono-tactical uppercase">
                      {item.mode}
                    </span>
                    <span className="text-[11px] text-slate-500">{new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="font-semibold text-sm text-white">{item.title}</div>
                  <div className="text-xs text-slate-400">{item.summary}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShareItem(item)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-300 cursor-pointer"
                    aria-label="Share challenge"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChallenge(item.id)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-red-950/40 border border-white/10 text-slate-400 hover:text-red-300 cursor-pointer"
                    aria-label="Delete challenge"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TacticalCard>

      <ShareModal
        open={!!shareItem}
        onClose={() => setShareItem(null)}
        title="Share Saved Challenge"
        shareText={shareItem ? `${shareItem.title}\n${shareItem.summary}\nMode: ${shareItem.mode}` : ''}
      />
    </div>
  )
}
