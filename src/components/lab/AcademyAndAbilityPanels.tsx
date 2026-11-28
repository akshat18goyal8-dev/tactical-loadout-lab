import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, Heart, MapPin, Shield, ShieldAlert, Sparkles, Swords, Target, Zap } from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { AGENT_META, getAgentTutorial } from '../../data/agentMeta'
import { VERIFIED_LINEUPS } from '../../data/lineupsData'
import { SENTINEL_SETUPS } from '../../data/sentinelSetupsData'
import type { Agent, AgentRoleName } from '../../types/game'
import type { TutorialLevel } from '../../types/lab'
import { RoleBadge, TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'

const ROLES: ('All' | AgentRoleName)[] = ['All', 'Duelist', 'Controller', 'Initiator', 'Sentinel']

/* ===================== A. AGENT ACADEMY ===================== */
export function AgentAcademyPanel({ initialAgentName }: { initialAgentName?: string | null }) {
  const navigate = useNavigate()
  const { db, favouriteAgents, toggleFavAgent } = useGameData()
  const [roleFilter, setRoleFilter] = useState<'All' | AgentRoleName>('All')
  const [level, setLevel] = useState<TutorialLevel>('Beginner')
  const [selectedName, setSelectedName] = useState<string>(initialAgentName || db.agents[0]?.displayName || 'Jett')

  const groupedAgents = useMemo(() => {
    const filtered = roleFilter === 'All' ? db.agents : db.agents.filter((a) => a.role.displayName === roleFilter)
    return filtered
  }, [db.agents, roleFilter])

  const activeAgent: Agent = useMemo(
    () => db.agents.find((a) => a.displayName === selectedName) ?? groupedAgents[0] ?? db.agents[0],
    [db.agents, groupedAgents, selectedName],
  )

  const tutorial = useMemo(() => getAgentTutorial(activeAgent), [activeAgent])
  const agentLineups = useMemo(
    () => VERIFIED_LINEUPS.filter((l) => l.agentName === activeAgent.displayName),
    [activeAgent.displayName],
  )
  const agentSetups = useMemo(
    () => SENTINEL_SETUPS.filter((s) => s.agentName === activeAgent.displayName),
    [activeAgent.displayName],
  )

  return (
    <div className="space-y-5">
      {/* Role filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold uppercase cursor-pointer transition-colors ${
                roleFilter === r
                  ? 'bg-[#ff4655] border-[#ff4655] text-white'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {r} ({r === 'All' ? db.agents.length : db.agents.filter((a) => a.role.displayName === r).length})
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal / Grid Agent Roster */}
      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-10 gap-2">
        {groupedAgents.map((ag) => {
          const isSelected = ag.uuid === activeAgent.uuid
          return (
            <button
              key={ag.uuid}
              type="button"
              onClick={() => setSelectedName(ag.displayName)}
              className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#ff4655]/20 border-[#ff4655] shadow-lg shadow-[#ff4655]/10'
                  : 'bg-[#10131a] border-white/10 hover:border-white/30'
              }`}
            >
              <SafeImage src={ag.displayIcon} alt={ag.displayName} className="w-11 h-11 mx-auto rounded-lg object-cover" />
              <div className="text-[11px] font-semibold text-white truncate mt-1.5">{ag.displayName}</div>
              <div className="text-[9px] text-slate-400 truncate">{ag.role.displayName}</div>
            </button>
          )
        })}
      </div>

      {/* Selected Agent Deep Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TacticalCard accent="crimson" className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <RoleBadge role={activeAgent.role.displayName} />
                {activeAgent.isNew && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono-tactical uppercase">
                    NEW AGENT
                  </span>
                )}
              </div>
              <h2 className="font-display text-3xl font-bold uppercase text-white">{activeAgent.displayName}</h2>
            </div>
            <button
              type="button"
              onClick={() => toggleFavAgent(activeAgent.displayName)}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
              aria-label="Favourite agent"
            >
              <Heart
                className={`w-4 h-4 ${
                  favouriteAgents.includes(activeAgent.displayName) ? 'fill-[#ff4655] text-[#ff4655]' : 'text-slate-400'
                }`}
              />
            </button>
          </div>

          <div className="relative rounded-xl overflow-hidden bg-gradient-to-b from-[#1a202e] to-black/70 border border-white/10 p-4 flex justify-center">
            <SafeImage
              src={activeAgent.fullPortrait || activeAgent.displayIcon}
              alt={activeAgent.displayName}
              className="h-60 object-contain"
            />
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeAgent.description}</p>

          {/* Complete Ability Kit */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="text-[11px] font-mono-tactical uppercase tracking-wider text-slate-400">
              Complete Ability Kit
            </div>
            {activeAgent.abilities.map((ab) => (
              <div key={ab.slot + ab.displayName} className="rounded-lg bg-black/40 border border-white/10 p-3 flex gap-3">
                {ab.displayIcon ? (
                  <img src={ab.displayIcon} alt={ab.displayName} className="w-9 h-9 object-contain shrink-0 mt-0.5" />
                ) : (
                  <div className="w-9 h-9 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-mono-tactical text-slate-400 shrink-0">
                    {ab.keybind}
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-white">{ab.displayName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono-tactical text-slate-300">
                      {ab.keybind}
                    </span>
                    {ab.isSignature && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[10px] font-mono-tactical">
                        SIGNATURE
                      </span>
                    )}
                    {ab.slot === 'Ultimate' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-mono-tactical">
                        {ab.ultPoints ?? 8} ULT PTS
                      </span>
                    )}
                    {ab.slot !== 'Ultimate' && ab.slot !== 'Passive' && (
                      <span className="text-[10px] font-mono-tactical text-[#ff7380]">
                        {ab.cost === 0 ? 'FREE' : `${ab.cost} CR`} • {ab.charges}x
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{ab.description}</p>
                </div>
              </div>
            ))}
          </div>
        </TacticalCard>

        {/* 3-Tier Tutorial Panel */}
        <TacticalCard className="lg:col-span-7 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="text-[11px] font-mono-tactical uppercase text-cyan-300">Structured Mastery Path</div>
              <h3 className="font-display text-2xl font-bold uppercase text-white">{activeAgent.displayName} Academy</h3>
            </div>
            <div className="flex gap-1.5">
              {(['Beginner', 'Intermediate', 'Advanced'] as TutorialLevel[]).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
                    level === lv ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>

          {level === 'Beginner' && (
            <div className="space-y-4 text-sm">
              <p className="text-slate-200 leading-relaxed">{tutorial.beginner.summary}</p>
              <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
                <div className="text-xs font-mono-tactical uppercase text-emerald-400 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" /> Ability Usage Fundamentals
                </div>
                {tutorial.beginner.abilityUsage.map((line, i) => (
                  <p key={i} className="text-xs text-slate-300 leading-relaxed">• {line}</p>
                ))}
              </div>
              <div className="rounded-xl bg-red-950/20 border border-red-500/30 p-4 space-y-2">
                <div className="text-xs font-mono-tactical uppercase text-red-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Common Mistakes to Avoid
                </div>
                {tutorial.beginner.commonMistakes.map((line, i) => (
                  <p key={i} className="text-xs text-red-100/90 leading-relaxed">• {line}</p>
                ))}
              </div>
            </div>
          )}

          {level === 'Intermediate' && (
            <div className="space-y-4 text-sm">
              <p className="text-slate-200 leading-relaxed">{tutorial.intermediate.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-mono-tactical uppercase text-[#ff7380]">Attack Strategies</div>
                  {tutorial.intermediate.attackStrategies.map((line, i) => (
                    <p key={i} className="text-xs text-slate-300">• {line}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-mono-tactical uppercase text-cyan-300">Defense Strategies</div>
                  {tutorial.intermediate.defenseStrategies.map((line, i) => (
                    <p key={i} className="text-xs text-slate-300">• {line}</p>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <div className="text-xs font-mono-tactical uppercase text-amber-300">Entry & Anchor Techniques</div>
                {tutorial.intermediate.entryOrAnchor.map((line, i) => (
                  <p key={i} className="text-xs text-slate-200">• {line}</p>
                ))}
              </div>
            </div>
          )}

          {level === 'Advanced' && (
            <div className="space-y-4 text-sm">
              <p className="text-slate-200 leading-relaxed">{tutorial.advanced.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-mono-tactical uppercase text-cyan-300">Retake Techniques</div>
                  {tutorial.advanced.retakeTechniques.map((line, i) => (
                    <p key={i} className="text-xs text-slate-300">• {line}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
                  <div className="text-xs font-mono-tactical uppercase text-amber-300">Post-Plant Techniques</div>
                  {tutorial.advanced.postPlantTechniques.map((line, i) => (
                    <p key={i} className="text-xs text-slate-300">• {line}</p>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-[#ff4655]/10 border border-[#ff4655]/30 p-4 space-y-2">
                <div className="text-xs font-mono-tactical uppercase text-[#ff7380]">Ability Combinations</div>
                {tutorial.advanced.abilityCombinations.map((line, i) => (
                  <p key={i} className="text-xs text-slate-200">⚡ {line}</p>
                ))}
              </div>
              <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/30 p-4 space-y-2">
                <div className="text-xs font-mono-tactical uppercase text-emerald-300">Competitive Tips</div>
                {tutorial.advanced.competitiveTips.map((line, i) => (
                  <p key={i} className="text-xs text-emerald-100/90">✓ {line}</p>
                ))}
              </div>
            </div>
          )}

          {/* Available Lineups & Defensive Setups Linked Honestly to Agent Capabilities */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="text-xs font-mono-tactical uppercase text-cyan-300">
              Verified Tactical Applications, Lineups & Setups for {activeAgent.displayName}
            </div>

            {agentLineups.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono-tactical uppercase text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#ff4655]" />
                  Available Visual Lineups ({agentLineups.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {agentLineups.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => navigate(`/lab?tab=lineups&agent=${encodeURIComponent(l.agentName)}&lineup=${encodeURIComponent(l.id)}`)}
                      className="p-2.5 rounded-lg bg-black/40 hover:bg-[#ff4655]/15 border border-white/10 hover:border-[#ff4655]/45 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{l.title}</div>
                        <div className="text-[10px] text-slate-400">
                          {l.abilityName} • {l.mapName} ({l.site}) • {l.type}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#ff4655] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {agentSetups.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono-tactical uppercase text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  Sentinel Setup Academy Blueprints ({agentSetups.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {agentSetups.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigate(`/lab?tab=sentinels&agent=${encodeURIComponent(s.agentName)}&setup=${encodeURIComponent(s.id)}`)}
                      className="p-2.5 rounded-lg bg-black/40 hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/45 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{s.title}</div>
                        <div className="text-[10px] text-slate-400">
                          {s.mapName} ({s.site}) • {s.category}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {agentLineups.length === 0 && agentSetups.length === 0 && (
              <div className="rounded-lg bg-black/35 border border-white/10 p-3 text-xs text-slate-300">
                <strong className="text-white">{activeAgent.displayName}</strong> relies on live movement, timing, and crosshair mechanics ({AGENT_META[activeAgent.displayName]?.archetypeTag ?? activeAgent.role.displayName}) rather than static projectile lineups or stationary trap setups. Focus on the <strong className="text-cyan-300">Key Combo</strong> and <strong className="text-[#ff7380]">Intermediate/Advanced Execution</strong> guides above.
              </div>
            )}
          </div>
        </TacticalCard>
      </div>
    </div>
  )
}

/* ===================== B. ABILITY LAB ===================== */
export function AbilityLabPanel() {
  const { db } = useGameData()
  const [search, setSearch] = useState('')
  const [agentFilter, setAgentFilter] = useState('All')

  const entries = useMemo(() => {
    const list: { agent: Agent; ability: Agent['abilities'][number] }[] = []
    for (const ag of db.agents) {
      if (agentFilter !== 'All' && ag.displayName !== agentFilter) continue
      for (const ab of ag.abilities) {
        if (
          search.trim() &&
          !ab.displayName.toLowerCase().includes(search.toLowerCase()) &&
          !ag.displayName.toLowerCase().includes(search.toLowerCase()) &&
          !ab.description.toLowerCase().includes(search.toLowerCase())
        ) {
          continue
        }
        list.push({ agent: ag, ability: ab })
      }
    }
    return list.slice(0, 36)
  }, [db.agents, search, agentFilter])

  return (
    <div className="space-y-5">
      <TacticalCard className="p-4 flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ability (Recon Bolt, Smoke, Flash, Molly, Trap)..."
          className="flex-1 rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
        />
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white"
        >
          <option value="All">All {db.agents.length} Agents</option>
          {db.agents.map((a) => (
            <option key={a.uuid} value={a.displayName}>
              {a.displayName}
            </option>
          ))}
        </select>
      </TacticalCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map(({ agent, ability }) => {
          const meta = AGENT_META[agent.displayName]
          const isSmokeOrWall = /smoke|wall|screen|orb|dark cover|ruse|waveform|high tide/i.test(
            ability.displayName + ability.description,
          )
          const isRecon = /recon|reveal|drone|haunt|prowler|spycam|seeker/i.test(ability.displayName + ability.description)
          const isStall = /molly|incendiary|bite|swarm|trap|slow|razorvine|gravnet/i.test(
            ability.displayName + ability.description,
          )
          const whenText =
            ability.slot === 'Ultimate'
              ? 'High-impact round swings, clutches, or locking down crucial post-plant/retake timings.'
              : isSmokeOrWall
              ? '1-2 seconds before team entry on Attack, or immediately on choke contact on Defense.'
              : isRecon
              ? 'Before dry-peeking contested angles or mid-round to verify rotations.'
              : isStall
              ? 'To block fast rushes, clear anchor cubbies, or deny Spike defuses.'
              : 'Pair with allied utility right before committing to contested space.'

          const whereText = isSmokeOrWall
            ? 'Flush with doorway/choke edges so enemies cannot lurk inside smoke overhang.'
            : isRecon
            ? 'High walls, rooftops, or off-angles above standard crosshair placement.'
            : 'Common defender pockets, choke entries, and default Spike plant spots.'

          return (
            <TacticalCard key={`${agent.uuid}-${ability.slot}-${ability.displayName}`} className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                {ability.displayIcon ? (
                  <img
                    src={ability.displayIcon}
                    alt={ability.displayName}
                    className="w-11 h-11 rounded-lg bg-black/50 p-1.5 border border-white/10 object-contain shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center text-[10px] font-mono-tactical text-slate-400 shrink-0">
                    {ability.keybind}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold uppercase text-white truncate">{ability.displayName}</h4>
                    <span className="text-[11px] font-mono-tactical text-[#ff7380]">
                      {agent.displayName} [{ability.keybind}]
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {ability.slot === 'Ultimate'
                      ? `${ability.ultPoints ?? 8} Ult Points`
                      : ability.slot === 'Passive'
                      ? 'Passive Trait'
                      : `${ability.cost === 0 ? 'Free' : `${ability.cost} CR`} • ${ability.charges} charge(s)`}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{ability.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-2 border-t border-white/10">
                <div className="rounded bg-black/40 p-2.5">
                  <span className="font-mono-tactical text-cyan-300 uppercase block mb-0.5">When & Where</span>
                  <span className="text-slate-300">{whenText} Place at: {whereText}</span>
                </div>
                <div className="rounded bg-black/40 p-2.5">
                  <span className="font-mono-tactical text-emerald-300 uppercase block mb-0.5">Combo & Side Value</span>
                  <span className="text-slate-300">
                    {meta?.keyCombo ?? `Combine ${ability.displayName} with team smokes or flashes for Attack & Defense control.`}
                  </span>
                </div>
              </div>
            </TacticalCard>
          )
        })}
      </div>
    </div>
  )
}

/* ===================== G. NEW AGENT LEARNING ===================== */
export function NewAgentLearningPanel() {
  const { db } = useGameData()
  const newAgents = useMemo(() => {
    const flagged = db.agents.filter((a) => a.isNew)
    return flagged.length > 0 ? flagged : db.agents.slice(0, 4)
  }, [db.agents])

  const [selected, setSelected] = useState<string>(newAgents[0]?.displayName || 'Hush')
  const active = useMemo(() => newAgents.find((a) => a.displayName === selected) ?? newAgents[0], [newAgents, selected])
  const tutorial = useMemo(() => getAgentTutorial(active), [active])

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-gradient-to-r from-[#ff4655]/20 via-[#121622] to-cyan-500/15 border border-[#ff4655]/35 p-5">
        <div className="flex items-center gap-2 text-xs font-mono-tactical uppercase text-[#ff7380]">
          <Sparkles className="w-4 h-4" />
          New Agent Deployment Center • Synced with {db.version.branch.replace('release-', 'Patch ')}
        </div>
        <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">
          Master Newly Released VALORANT Agents
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Automatically tracks newly added playable agents from the central game database with kit breakdowns, competitive roles, and map recommendations.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {newAgents.map((ag) => (
          <button
            key={ag.uuid}
            type="button"
            onClick={() => setSelected(ag.displayName)}
            className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border cursor-pointer transition-all ${
              active.uuid === ag.uuid
                ? 'bg-[#ff4655] border-[#ff4655] text-white'
                : 'bg-[#10131a] border-white/10 text-slate-200 hover:border-white/30'
            }`}
          >
            <img src={ag.displayIcon} alt={ag.displayName} className="w-7 h-7 rounded object-cover" />
            <div className="text-left">
              <div className="text-xs font-bold uppercase">{ag.displayName}</div>
              <div className="text-[10px] opacity-80">{ag.role.displayName}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TacticalCard accent="crimson" className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-2xl font-bold uppercase text-white">{active.displayName}</h4>
            <RoleBadge role={active.role.displayName} />
          </div>
          {active.releaseNote && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200">
              {active.releaseNote}
            </div>
          )}
          <div className="flex justify-center bg-black/40 rounded-xl border border-white/10 p-3">
            <SafeImage src={active.fullPortrait || active.displayIcon} alt={active.displayName} className="h-56 object-contain" />
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{active.description}</p>
        </TacticalCard>

        <TacticalCard className="lg:col-span-7 p-5 space-y-4">
          <h4 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#ff4655]" />
            Abilities & Competitive Applications
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {active.abilities.map((ab) => (
              <div key={ab.slot + ab.displayName} className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  {ab.displayIcon && <img src={ab.displayIcon} alt={ab.displayName} className="w-7 h-7 object-contain" />}
                  <div>
                    <div className="text-xs font-bold text-white">{ab.displayName}</div>
                    <div className="text-[10px] font-mono-tactical text-[#ff7380]">{ab.keybind}</div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{ab.description}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2 text-xs">
            <div className="font-mono-tactical uppercase text-cyan-300 flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> Competitive Playbook & Map Picks
            </div>
            <p className="text-slate-200">• {tutorial.intermediate.entryOrAnchor[0]}</p>
            <p className="text-slate-200">• {tutorial.advanced.abilityCombinations[0]}</p>
            <p className="text-emerald-300 flex items-center gap-1.5 pt-1">
              <Target className="w-3.5 h-3.5" />
              Best Maps: {active.role.displayName === 'Duelist' ? 'Abyss, Corrode, Sunset, Split' : active.role.displayName === 'Controller' ? 'Lotus, Corrode, Ascent, Bind' : 'Ascent, Haven, Abyss, Corrode'}
            </p>
          </div>
        </TacticalCard>
      </div>
    </div>
  )
}
