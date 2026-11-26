import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookmarkPlus,
  Dices,
  Heart,
  Lock,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Unlock,
  Users,
} from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import {
  analyzeTeamComposition,
  generateAiLoadout,
  getValidSitesForMap,
  pickRandom,
  shuffleArray,
  SPECIAL_RESTRICTIONS,
  validateSiteForMap,
} from '../../services/loadoutEngine'
import type { Agent, Weapon } from '../../types/game'
import type { BuyStrategy, ChallengeRecord, Side } from '../../types/roulette'
import { RoleBadge, TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'
import { ShareModal } from '../shared/ShareModal'
import { LoadoutBreakdownCard } from './LoadoutBreakdownCard'

/* ===================== A. SOLO ROULETTE ===================== */
export function SoloRoulettePanel() {
  const { db, favouriteAgents, toggleFavAgent, saveChallenge, settings } = useGameData()
  const [credits, setCredits] = useState(3900)
  const [agentSelection, setAgentSelection] = useState<string>('RANDOM')
  const [mapName, setMapName] = useState<string>(db.maps[0]?.displayName || 'Ascent')
  const [side, setSide] = useState<Side>('Attacker')
  const [site, setSite] = useState<string>('A')
  const [strategy, setStrategy] = useState<BuyStrategy>('BALANCED')
  const [includeFiveStackFill, setIncludeFiveStackFill] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const selectedMap = useMemo(() => db.maps.find((m) => m.displayName === mapName) ?? db.maps[0], [db.maps, mapName])
  const validSites = useMemo(() => getValidSitesForMap(selectedMap), [selectedMap])

  useEffect(() => {
    setSite((prev) => validateSiteForMap(selectedMap, prev))
  }, [selectedMap])

  const [result, setResult] = useState<{
    agent: Agent
    weapon: Weapon
    restrictedSlots: string[]
    restrictionText: string
    fullFiveTeam: Agent[] | null
  } | null>(null)

  const spinSolo = () => {
    const chosenAgent =
      agentSelection === 'RANDOM'
        ? pickRandom(db.agents)
        : db.agents.find((a) => a.displayName === agentSelection) ?? pickRandom(db.agents)

    const affordableWeapons = db.weapons.filter((w) => !w.isMelee && w.cost <= credits)
    const chosenWeapon = affordableWeapons.length > 0 ? pickRandom(affordableWeapons) : db.weapons[0]

    const nonUlt = chosenAgent.abilities.filter((a) => a.slot !== 'Passive' && a.slot !== 'Ultimate')
    const restricted = Math.random() > 0.25 && nonUlt.length > 0 ? [pickRandom(nonUlt)] : []

    let fiveTeam: Agent[] | null = null
    if (includeFiveStackFill) {
      const others = shuffleArray(db.agents.filter((a) => a.uuid !== chosenAgent.uuid)).slice(0, 4)
      fiveTeam = [chosenAgent, ...others]
    }

    setResult({
      agent: chosenAgent,
      weapon: chosenWeapon,
      restrictedSlots: restricted.map((r) => r.slot),
      restrictionText: restricted.length > 0 ? `Banned Ability: ${restricted[0].displayName} (${restricted[0].keybind})` : 'All Abilities Unlocked',
      fullFiveTeam: fiveTeam,
    })
  }

  useEffect(() => {
    if (!result && db.agents.length > 0) spinSolo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.agents.length])

  const loadout = useMemo(() => {
    if (!result) return null
    return generateAiLoadout({
      db,
      agent: result.agent,
      availableCredits: credits,
      strategy,
      roundType: credits <= 900 ? 'Pistol' : credits < 2600 ? 'Half-Buy / Force' : 'Full Buy',
      restrictedSlots: result.restrictedSlots,
    })
  }, [db, result, credits, strategy])

  const fiveTeamSynergy = useMemo(
    () => (result?.fullFiveTeam ? analyzeTeamComposition(result.fullFiveTeam, db.maps) : null),
    [result?.fullFiveTeam, db.maps],
  )

  const handleSave = () => {
    if (!result || !loadout) return
    const record: ChallengeRecord = {
      id: `solo-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode: 'solo',
      title: `Solo Roulette — ${result.agent.displayName} on ${selectedMap?.displayName}`,
      summary: `${side} ${site} Site • ${strategy} (${credits} CR) • ${result.weapon.displayName} • ${result.restrictionText}`,
      mapName: selectedMap?.displayName,
      site,
      side,
      strategy,
      players: [
        {
          playerName: 'Solo Agent',
          agentName: result.agent.displayName,
          agentRole: result.agent.role.displayName,
          agentIcon: result.agent.displayIcon,
          weaponName: result.weapon.displayName,
          weaponIcon: result.weapon.displayIcon,
          credits,
          restriction: result.restrictionText,
        },
      ],
    }
    saveChallenge(record)
  }

  const shareText = result
    ? `TACTICAL LOADOUT LAB — SOLO ROULETTE\nMap: ${selectedMap?.displayName} (${side} • ${site} Site)\nAgent: ${result.agent.displayName} (${result.agent.role.displayName})\nBudget: ${credits} CR (${strategy})\nRoulette Weapon: ${result.weapon.displayName}\n${result.restrictionText}`
    : ''

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Available Virtual Credits</span>
            <input
              type="number"
              min={0}
              max={16000}
              step={50}
              value={credits}
              onChange={(e) => setCredits(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white font-mono-tactical focus:border-[#ff4655] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Agent Selection</span>
            <select
              value={agentSelection}
              onChange={(e) => setAgentSelection(e.target.value)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
            >
              <option value="RANDOM">Randomize Agent</option>
              {db.agents.map((a) => (
                <option key={a.uuid} value={a.displayName}>
                  {a.displayName} ({a.role.displayName})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Map</span>
            <select
              value={selectedMap?.displayName}
              onChange={(e) => setMapName(e.target.value)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
            >
              {db.maps.map((m) => (
                <option key={m.uuid} value={m.displayName}>
                  {m.displayName} ({m.validSites.join('/')})
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Side</span>
            <div className="grid grid-cols-2 gap-2">
              {(['Attacker', 'Defender'] as Side[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`py-2.5 rounded-lg border text-xs font-semibold uppercase cursor-pointer transition-colors ${
                    side === s ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Target Site (Validated)</span>
            <div className="flex gap-2">
              {validSites.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSite(s)}
                  className={`flex-1 py-2.5 rounded-lg border text-xs font-bold uppercase cursor-pointer transition-colors ${
                    site === s ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  Site {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Purchase Strategy</span>
            <div className="grid grid-cols-3 gap-2">
              {(['ECO', 'BALANCED', 'FULL'] as BuyStrategy[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStrategy(st)}
                  className={`py-2.5 rounded-lg border text-xs font-bold uppercase cursor-pointer transition-colors ${
                    strategy === st ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeFiveStackFill}
              onChange={(e) => setIncludeFiveStackFill(e.target.checked)}
              className="accent-[#ff4655] w-4 h-4"
            />
            Also generate a complete 5-agent team around my Solo pick
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={spinSolo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              Spin Solo Roulette
            </button>
            {result && (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4 text-emerald-400" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-cyan-400" />
                  Share
                </button>
              </>
            )}
          </div>
        </div>
      </TacticalCard>

      {result && (
        <motion.div
          key={result.agent.uuid + result.weapon.uuid}
          initial={settings.reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <TacticalCard className="lg:col-span-5 p-5 flex items-center gap-4">
              <SafeImage
                src={result.agent.fullPortrait || result.agent.displayIcon}
                alt={result.agent.displayName}
                className="w-24 h-28 rounded-xl bg-black/50 object-cover border border-white/10 shrink-0"
              />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <RoleBadge role={result.agent.role.displayName} />
                  <button
                    type="button"
                    onClick={() => toggleFavAgent(result.agent.displayName)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
                    aria-label="Favourite agent"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favouriteAgents.includes(result.agent.displayName) ? 'fill-[#ff4655] text-[#ff4655]' : 'text-slate-400'
                      }`}
                    />
                  </button>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white">{result.agent.displayName}</h3>
                <div className="text-xs text-slate-400">
                  {selectedMap?.displayName} • {side} • Site {site}
                </div>
                <div className="text-xs font-mono-tactical text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded px-2.5 py-1.5">
                  {result.restrictionText}
                </div>
              </div>
            </TacticalCard>

            <TacticalCard className="lg:col-span-7 p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono-tactical uppercase text-slate-400">Roulette Weapon Challenge</span>
                <span className="text-xs font-mono-tactical text-[#ff4655]">{result.weapon.cost} CR</span>
              </div>
              <div className="flex items-center gap-5 my-3">
                <SafeImage
                  src={result.weapon.displayIcon}
                  alt={result.weapon.displayName}
                  className="h-16 w-40 object-contain shrink-0"
                />
                <div>
                  <div className="font-display text-2xl font-bold uppercase text-white">{result.weapon.displayName}</div>
                  <div className="text-xs text-slate-400">{result.weapon.categoryLabel}</div>
                </div>
              </div>
              <div className="text-xs text-slate-400">
                Complete AI-optimized {strategy} buy calculated below within your {credits} CR budget.
              </div>
            </TacticalCard>
          </div>

          {loadout && <LoadoutBreakdownCard loadout={loadout} agentName={result.agent.displayName} />}

          {result.fullFiveTeam && fiveTeamSynergy && (
            <TacticalCard accent="cyan" className="p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  Completed 5-Agent Team Around {result.agent.displayName}
                </h4>
                <span className="text-xs font-mono-tactical text-cyan-300">
                  Synergy: {fiveTeamSynergy.score}/100 ({fiveTeamSynergy.grade})
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {result.fullFiveTeam.map((ag, idx) => (
                  <div key={ag.uuid} className="rounded-lg bg-black/40 border border-white/10 p-2.5 text-center space-y-1.5">
                    <SafeImage src={ag.displayIcon} alt={ag.displayName} className="w-12 h-12 mx-auto rounded-lg object-cover" />
                    <div className="text-xs font-bold text-white">{ag.displayName}</div>
                    <div className="text-[10px] text-slate-400">{idx === 0 ? 'You (Solo)' : ag.role.displayName}</div>
                  </div>
                ))}
              </div>
            </TacticalCard>
          )}
        </motion.div>
      )}

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} title="Share Solo Challenge" shareText={shareText} />
    </div>
  )
}

/* ===================== B. DUO & C. TRIO ROULETTE ===================== */
export function DuoTrioRoulettePanel({ mode }: { mode: 'duo' | 'trio' }) {
  const { db, saveChallenge } = useGameData()
  const count = mode === 'duo' ? 2 : 3
  const [playerNames, setPlayerNames] = useState<string[]>(
    mode === 'duo' ? ['Player 1', 'Player 2'] : ['Player 1', 'Player 2', 'Player 3'],
  )
  const [manualAgents, setManualAgents] = useState<string[]>(Array(count).fill('RANDOM'))
  const [mapName, setMapName] = useState<string>(db.maps[0]?.displayName || 'Ascent')
  const [side, setSide] = useState<Side>('Attacker')
  const [completeFive, setCompleteFive] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const [assignment, setAssignment] = useState<{
    squad: { playerName: string; agent: Agent; weapon: Weapon; restriction: string }[]
    teamChallenge: string
    filledFive: Agent[] | null
  } | null>(null)

  const rollSquad = () => {
    const chosen: Agent[] = []
    const usedIds = new Set<string>()

    // First lock any manual selections
    for (let i = 0; i < count; i++) {
      const pick = manualAgents[i]
      if (pick !== 'RANDOM') {
        const found = db.agents.find((a) => a.displayName === pick && !usedIds.has(a.uuid))
        if (found) {
          chosen[i] = found
          usedIds.add(found.uuid)
        }
      }
    }

    const pool = shuffleArray(db.agents.filter((a) => !usedIds.has(a.uuid)))
    let poolIdx = 0
    for (let i = 0; i < count; i++) {
      if (!chosen[i]) {
        chosen[i] = pool[poolIdx++] ?? db.agents[i]
        usedIds.add(chosen[i].uuid)
      }
    }

    const firearms = db.weapons.filter((w) => !w.isMelee)
    const squad = chosen.map((agent, idx) => ({
      playerName: playerNames[idx]?.trim() || `Player ${idx + 1}`,
      agent,
      weapon: pickRandom(firearms),
      restriction: pickRandom(SPECIAL_RESTRICTIONS),
    }))

    const filledFive = completeFive
      ? [...chosen, ...shuffleArray(db.agents.filter((a) => !usedIds.has(a.uuid))).slice(0, 5 - count)]
      : null

    const teamChallenges = [
      'Combo Kill Protocol: One player must flash/recon before any duel is taken.',
      'Buddy System: Stay within 15m of your squadmates for instant trade refrags.',
      'Site Split Execute: Divide lanes and converge on the Spike simultaneously.',
      'No Ego Peeks: Only swing off teammate utility or audio bait.',
    ]

    setAssignment({
      squad,
      teamChallenge: pickRandom(teamChallenges),
      filledFive,
    })
  }

  useEffect(() => {
    if (!assignment && db.agents.length > 0) rollSquad()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, db.agents.length])

  const squadAnalysis = useMemo(() => {
    if (!assignment) return null
    const list = assignment.filledFive ?? assignment.squad.map((s) => s.agent)
    return analyzeTeamComposition(list, db.maps)
  }, [assignment, db.maps])

  const handleSave = () => {
    if (!assignment) return
    saveChallenge({
      id: `${mode}-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode,
      title: `${mode.toUpperCase()} Roulette on ${mapName} (${side})`,
      summary: `${assignment.squad.map((s) => `${s.playerName}: ${s.agent.displayName}`).join(' • ')}`,
      mapName,
      side,
      players: assignment.squad.map((s) => ({
        playerName: s.playerName,
        agentName: s.agent.displayName,
        agentRole: s.agent.role.displayName,
        agentIcon: s.agent.displayIcon,
        weaponName: s.weapon.displayName,
        restriction: s.restriction,
      })),
    })
  }

  const shareText = assignment
    ? `TACTICAL LOADOUT LAB — ${mode.toUpperCase()} ROULETTE\nMap: ${mapName} (${side})\nTeam Challenge: ${assignment.teamChallenge}\n` +
      assignment.squad
        .map((s) => `• ${s.playerName}: ${s.agent.displayName} (${s.weapon.displayName}) — ${s.restriction}`)
        .join('\n')
    : ''

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Shared Map</span>
            <select
              value={mapName}
              onChange={(e) => setMapName(e.target.value)}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
            >
              {db.maps.map((m) => (
                <option key={m.uuid} value={m.displayName}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1.5 text-xs">
            <span className="font-mono-tactical uppercase text-slate-400">Shared Side</span>
            <div className="grid grid-cols-2 gap-2">
              {(['Attacker', 'Defender'] as Side[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`py-2.5 rounded-lg border text-xs font-semibold uppercase cursor-pointer ${
                    side === s ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-[#090b10] border-white/15 text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${mode === 'duo' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}>
          {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-2">
              <input
                value={playerNames[idx]}
                onChange={(e) => {
                  const next = [...playerNames]
                  next[idx] = e.target.value
                  setPlayerNames(next)
                }}
                placeholder={`Player ${idx + 1} Name`}
                className="w-full rounded bg-[#0a0d13] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
              <select
                value={manualAgents[idx]}
                onChange={(e) => {
                  const next = [...manualAgents]
                  next[idx] = e.target.value
                  setManualAgents(next)
                }}
                className="w-full rounded bg-[#0a0d13] border border-white/10 px-2.5 py-2 text-xs text-slate-200"
              >
                <option value="RANDOM">Random Unique Agent</option>
                {db.agents.map((a) => (
                  <option key={a.uuid} value={a.displayName}>
                    {a.displayName} ({a.role.displayName})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={completeFive}
              onChange={(e) => setCompleteFive(e.target.checked)}
              className="accent-[#ff4655] w-4 h-4"
            />
            Generate complete 5-agent team composition
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={rollSquad}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              Roll {mode === 'duo' ? 'Duo' : 'Trio'} Draft
            </button>
            {assignment && (
              <>
                <button
                  type="button"
                  onClick={handleSave}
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
              </>
            )}
          </div>
        </div>
      </TacticalCard>

      {assignment && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#ff4655]/10 border border-[#ff4655]/30 p-4 flex items-center gap-3 text-xs sm:text-sm text-white">
            <Sparkles className="w-5 h-5 text-[#ff4655] shrink-0" />
            <div>
              <span className="font-bold uppercase tracking-wider text-[#ff7380] mr-2">Team Challenge:</span>
              {assignment.teamChallenge}
            </div>
          </div>

          <div className={`grid grid-cols-1 ${mode === 'duo' ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-4`}>
            {assignment.squad.map((slot, i) => (
              <TacticalCard key={i} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tactical text-xs font-bold text-[#ff4655] uppercase">{slot.playerName}</span>
                  <RoleBadge role={slot.agent.role.displayName} />
                </div>
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={slot.agent.fullPortrait || slot.agent.displayIcon}
                    alt={slot.agent.displayName}
                    className="w-20 h-24 rounded-lg bg-black/50 object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-2xl font-bold uppercase text-white">{slot.agent.displayName}</div>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                      <SafeImage src={slot.weapon.displayIcon} alt={slot.weapon.displayName} className="w-12 h-5 object-contain" />
                      <span>{slot.weapon.displayName}</span>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] rounded bg-black/40 border border-white/10 p-2.5 text-slate-300">
                  <span className="text-amber-300 font-semibold">Restriction: </span>
                  {slot.restriction}
                </div>
              </TacticalCard>
            ))}
          </div>

          {squadAnalysis && (
            <TacticalCard accent="cyan" className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-lg font-bold uppercase text-white">
                  {assignment.filledFive ? 'Complete 5-Agent Team & Composition Info' : 'Squad Composition Info'}
                </h4>
                <span className="text-xs font-mono-tactical text-cyan-300">
                  Score: {squadAnalysis.score}/100 • {squadAnalysis.grade}
                </span>
              </div>
              {assignment.filledFive && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {assignment.filledFive.map((ag, idx) => (
                    <div key={ag.uuid} className="rounded-lg bg-black/40 border border-white/10 p-2 text-center">
                      <SafeImage src={ag.displayIcon} alt={ag.displayName} className="w-10 h-10 mx-auto rounded object-cover" />
                      <div className="text-xs font-bold text-white mt-1">{ag.displayName}</div>
                      <div className="text-[10px] text-slate-400">
                        {idx < count ? assignment.squad[idx].playerName : 'Fill Slot'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1 text-emerald-300">
                  {squadAnalysis.strengths.map((s, idx) => (
                    <div key={idx}>+ {s}</div>
                  ))}
                </div>
                <div className="space-y-1 text-amber-300">
                  {squadAnalysis.weaknesses.map((w, idx) => (
                    <div key={idx}>! {w}</div>
                  ))}
                </div>
              </div>
            </TacticalCard>
          )}
        </div>
      )}

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} title="Share Squad Draft" shareText={shareText} />
    </div>
  )
}

/* ===================== D. FIVE STACK ROULETTE ===================== */
export function FiveStackRoulettePanel() {
  const { db, saveChallenge } = useGameData()
  const [playerNames, setPlayerNames] = useState(['Entry', 'Flex', 'Controller', 'Initiator', 'Sentinel'])
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false])
  const [agents, setAgents] = useState<Agent[]>(() => shuffleArray(db.agents).slice(0, 5))
  const [shareOpen, setShareOpen] = useState(false)

  useEffect(() => {
    if (agents.length < 5 && db.agents.length >= 5) {
      setAgents(shuffleArray(db.agents).slice(0, 5))
    }
  }, [db.agents, agents.length])

  const fullReroll = () => {
    setLocked([false, false, false, false, false])
    setAgents(shuffleArray(db.agents).slice(0, 5))
  }

  const partialReroll = () => {
    const lockedUuids = new Set(agents.filter((_, i) => locked[i]).map((a) => a.uuid))
    const availablePool = shuffleArray(db.agents.filter((a) => !lockedUuids.has(a.uuid)))
    let poolIdx = 0
    const next = agents.map((ag, i) => (locked[i] ? ag : availablePool[poolIdx++] ?? ag))
    setAgents(next)
  }

  const toggleLock = (idx: number) => {
    setLocked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
  }

  const analysis = useMemo(() => analyzeTeamComposition(agents, db.maps), [agents, db.maps])

  const handleSave = () => {
    saveChallenge({
      id: `5stack-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode: 'five-stack',
      title: `Five Stack Draft (${analysis.grade} • ${analysis.score}/100)`,
      summary: agents.map((a, i) => `${playerNames[i] || `P${i + 1}`}: ${a.displayName}`).join(' | '),
      players: agents.map((a, i) => ({
        playerName: playerNames[i] || `Player ${i + 1}`,
        agentName: a.displayName,
        agentRole: a.role.displayName,
        agentIcon: a.displayIcon,
      })),
      teamAnalysis: {
        scoreLabel: `${analysis.score}/100 (${analysis.grade})`,
        roles: analysis.roles,
      },
    })
  }

  const shareText =
    `TACTICAL LOADOUT LAB — 5-STACK COMP (${analysis.score}/100 ${analysis.grade})\n` +
    agents.map((a, i) => `• ${playerNames[i] || `Player ${i + 1}`}: ${a.displayName} [${a.role.displayName}]`).join('\n') +
    `\nRoles: ${Object.entries(analysis.roles).map(([k, v]) => `${k}:${v}`).join(' | ')}`

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white">5-Stack Unique Agent Roulette</h3>
            <p className="text-xs text-slate-400">
              Lock individual players and partial-reroll the rest, or spin a fresh 5-unique-agent team.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={partialReroll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Partial Reroll
            </button>
            <button
              type="button"
              onClick={fullReroll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-bold uppercase cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              Full Reroll
            </button>
            <button
              type="button"
              onClick={handleSave}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {agents.map((ag, idx) => (
            <div
              key={`${ag.uuid}-${idx}`}
              className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between space-y-3 ${
                locked[idx] ? 'bg-[#ff4655]/10 border-[#ff4655]/50' : 'bg-black/40 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={playerNames[idx]}
                  onChange={(e) => {
                    const next = [...playerNames]
                    next[idx] = e.target.value
                    setPlayerNames(next)
                  }}
                  className="w-full bg-transparent border-b border-white/15 pb-1 text-xs font-mono-tactical text-white focus:border-[#ff4655] focus:outline-none"
                  aria-label={`Player ${idx + 1} name`}
                />
                <button
                  type="button"
                  onClick={() => toggleLock(idx)}
                  className={`p-1.5 rounded-lg border shrink-0 cursor-pointer ${
                    locked[idx] ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                  aria-label={locked[idx] ? 'Unlock agent' : 'Lock agent'}
                >
                  {locked[idx] ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="text-center space-y-2">
                <SafeImage
                  src={ag.fullPortrait || ag.displayIcon}
                  alt={ag.displayName}
                  className="w-24 h-28 mx-auto rounded-lg object-cover bg-black/50 border border-white/10"
                />
                <div className="font-display text-xl font-bold uppercase text-white">{ag.displayName}</div>
                <RoleBadge role={ag.role.displayName} />
              </div>
            </div>
          ))}
        </div>
      </TacticalCard>

      {/* Team Composition Analysis */}
      <TacticalCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h4 className="font-display text-lg font-bold uppercase text-white">Team Composition Analysis</h4>
            <p className="text-xs text-slate-400">Role distribution, synergy combos & weaknesses</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-mono-tactical text-xs font-bold">
              {analysis.grade} • {analysis.score}/100
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {Object.entries(analysis.roles).map(([role, cnt]) => (
            <div key={role} className="rounded-lg bg-black/40 border border-white/10 p-3 text-center">
              <div className="text-[11px] font-mono-tactical uppercase text-slate-400">{role}s</div>
              <div className="font-display text-2xl font-bold text-white">{cnt}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <div className="font-mono-tactical uppercase text-emerald-400">Strengths & Synergies</div>
            {analysis.strengths.map((s, i) => (
              <div key={i} className="text-slate-200">• {s}</div>
            ))}
            {analysis.abilityCombos.map((c, i) => (
              <div key={i} className="text-cyan-200">⚡ {c}</div>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="font-mono-tactical uppercase text-amber-400">Gaps & Adjustments</div>
            {analysis.weaknesses.length > 0 ? (
              analysis.weaknesses.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-amber-200">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))
            ) : (
              <div className="text-emerald-300">Balanced competitive composition across all four tactical roles.</div>
            )}
          </div>
        </div>
      </TacticalCard>

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} title="Share 5-Stack Draft" shareText={shareText} />
    </div>
  )
}
